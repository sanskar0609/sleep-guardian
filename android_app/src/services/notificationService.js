import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { storageService } from './storageService';
import { alertService } from './alertService';
import { alarmSound } from './alarmSound';
import { environment } from '../config/environment';

export const notificationService = {
  async initialize(navigateCallback) {
    if (!Capacitor.isNativePlatform()) {
      console.log('Running in web browser mode. Native push notifications disabled.');
      return;
    }

    try {
      await this.setupChannels();
      await this.setupListeners(navigateCallback);
      await this.requestPermissionAndRegister();
      await this.syncDeviceToken();
    } catch (err) {
      console.warn('Failed to initialize push notifications:', err);
    }
  },

  async setupChannels() {
    // 1. Critical Alerts Push Channel
    try {
      await PushNotifications.createChannel({
        id: 'CRITICAL_ALERTS',
        name: 'Critical Safety Alerts',
        description: 'Loud alarm alerts for emergency safety threats (Weapons, Falls, Violence)',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#DC2626',
      });
    } catch (e) {
      console.warn('Push critical channel creation error:', e);
    }

    // 2. Warning Alerts Push Channel
    try {
      await PushNotifications.createChannel({
        id: 'WARNING_ALERTS',
        name: 'Warning Alerts',
        description: 'Important care & safety notifications requiring attention',
        importance: 4,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#F59E0B',
      });
    } catch (e) {
      console.warn('Push warning channel creation error:', e);
    }

    // 3. General Alerts Push Channel
    try {
      await PushNotifications.createChannel({
        id: 'GENERAL_ALERTS',
        name: 'General Notifications',
        description: 'Standard activity and system updates',
        importance: 3,
        visibility: 0,
        vibration: false,
      });
    } catch (e) {
      console.warn('Push general channel creation error:', e);
    }

    // Register corresponding LocalNotification channels
    try {
      await LocalNotifications.createChannel({
        id: 'CRITICAL_ALERTS',
        name: 'Critical Safety Alerts',
        description: 'High-priority critical alerts',
        importance: 5,
        vibration: true,
        lights: true,
        lightColor: '#DC2626',
      });
    } catch (e) {
      console.warn('Local critical channel error:', e);
    }

    try {
      await LocalNotifications.createChannel({
        id: 'WARNING_ALERTS',
        name: 'Warning Alerts',
        description: 'Warning priority notifications',
        importance: 4,
        vibration: true,
      });
    } catch (e) {
      console.warn('Local warning channel error:', e);
    }

    try {
      await LocalNotifications.createChannel({
        id: 'GENERAL_ALERTS',
        name: 'General Notifications',
        description: 'Standard notifications',
        importance: 3,
      });
    } catch (e) {
      console.warn('Local general channel error:', e);
    }
  },

  async requestPermissionAndRegister() {
    try {
      // Push notifications permission
      let permStatus = await PushNotifications.checkPermissions();
      if (permStatus.receive !== 'granted') {
        permStatus = await PushNotifications.requestPermissions();
      }

      if (permStatus.receive === 'granted') {
        await PushNotifications.register();
      } else {
        console.warn('Push notification permission not granted:', permStatus);
      }

      // Also request local notification permission (required on Android 13+)
      let localPerm = await LocalNotifications.checkPermissions();
      if (localPerm.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
    } catch (err) {
      console.warn('Permission request error:', err);
    }
  },

  async syncDeviceToken() {
    try {
      const fcmToken = await storageService.getFcmToken();
      if (!fcmToken) return false;

      const activeConfig = await environment.getActiveConfig();
      await alertService.registerDevice({
        fcmToken,
        deviceName: 'Android Phone (Capacitor)',
        platform: 'ANDROID',
        environment: activeConfig.mode || 'LOCAL',
      });
      console.log('FCM Device token successfully synced with backend:', fcmToken);
      return true;
    } catch (err) {
      console.warn('Device registration sync failed:', err);
      return false;
    }
  },

  async showLocalNotification({ title, body, severity = 'GENERAL', alertId }) {
    if (!Capacitor.isNativePlatform()) {
      return;
    }
    try {
      // Ensure permission is granted before scheduling
      let localPerm = await LocalNotifications.checkPermissions();
      if (localPerm.display !== 'granted') {
        localPerm = await LocalNotifications.requestPermissions();
      }
      if (localPerm.display !== 'granted') {
        console.warn('Local notification permission display not granted');
        return;
      }

      const channelId =
        severity === 'CRITICAL' ? 'CRITICAL_ALERTS' : severity === 'WARNING' ? 'WARNING_ALERTS' : 'GENERAL_ALERTS';
      await LocalNotifications.schedule({
        notifications: [
          {
            title: title || 'SleepGuardian Alert',
            body: body || 'New safety event detected',
            id: Math.floor(Math.random() * 900000) + 100000,
            channelId,
            extra: { alertId, severity },
          },
        ],
      });
      console.log('Local heads-up notification scheduled successfully:', title);
    } catch (e) {
      console.warn('Local notification error:', e);
    }
  },

  async setupListeners(navigateCallback) {
    // Remove any existing listeners first
    await PushNotifications.removeAllListeners();

    // On registration success: Save token and sync with backend
    PushNotifications.addListener('registration', async (token) => {
      const fcmToken = token.value;
      console.log('FCM Token received:', fcmToken);
      await storageService.setFcmToken(fcmToken);

      // Register device with Spring Boot backend immediately
      await this.syncDeviceToken();
    });

    // On registration error
    PushNotifications.addListener('registrationError', (error) => {
      console.error('Push registration error:', error);
    });

    // On push received while app is active in foreground
    PushNotifications.addListener('pushNotificationReceived', async (notification) => {
      console.log('Push notification received in foreground:', notification);

      const title = notification.title || notification.data?.title || 'SleepGuardian Alert';
      const body = notification.body || notification.data?.body || notification.data?.message || 'New safety event detected';
      const severity = notification.data?.severity || 'GENERAL';
      const alertId = notification.data?.alertId;

      // Schedule local notification so it pops up visually as a heads-up banner
      await this.showLocalNotification({ title, body, severity, alertId });

      // If critical, trigger loud in-app siren buzzer
      const settings = await storageService.getNotificationSettings();
      if ((severity === 'CRITICAL' || notification.data?.channelId === 'CRITICAL_ALERTS') && settings.loudAlarm) {
        alarmSound.startAlarm();
      }
    });

    // On notification action tapped (background or foreground)
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('Push notification tapped:', action);
      const alertId = action.notification?.data?.alertId;
      if (navigateCallback) {
        if (alertId) {
          navigateCallback(`/alerts/${alertId}`);
        } else {
          navigateCallback('/alerts');
        }
      }
    });

    // Also listen for Local Notification taps
    try {
      await LocalNotifications.removeAllListeners();
      LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
        console.log('Local notification tapped:', action);
        const alertId = action.notification?.extra?.alertId;
        if (navigateCallback) {
          if (alertId) {
            navigateCallback(`/alerts/${alertId}`);
          } else {
            navigateCallback('/alerts');
          }
        }
      });
    } catch (e) {
      console.warn('LocalNotifications listener error:', e);
    }
  },
};
