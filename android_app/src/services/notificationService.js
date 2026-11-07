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
    } catch (err) {
      console.warn('Failed to initialize push notifications:', err);
    }
  },

  async setupChannels() {
    try {
      // 1. Critical Alerts Channel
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

      // 2. Warning Alerts Channel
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

      // 3. General Alerts Channel
      await PushNotifications.createChannel({
        id: 'GENERAL_ALERTS',
        name: 'General Notifications',
        description: 'Standard activity and system updates',
        importance: 3,
        visibility: 0,
        vibration: false,
      });

      // Also register corresponding LocalNotification channels
      await LocalNotifications.createChannel({
        id: 'CRITICAL_ALERTS',
        name: 'Critical Safety Alerts',
        description: 'High-priority critical alerts',
        importance: 5,
        vibration: true,
        sound: 'beep.wav',
      });

      await LocalNotifications.createChannel({
        id: 'WARNING_ALERTS',
        name: 'Warning Alerts',
        description: 'Warning priority notifications',
        importance: 4,
        vibration: true,
      });

      await LocalNotifications.createChannel({
        id: 'GENERAL_ALERTS',
        name: 'General Notifications',
        description: 'Standard notifications',
        importance: 3,
      });
    } catch (e) {
      console.warn('Channel creation error:', e);
    }
  },

  async requestPermissionAndRegister() {
    let permStatus = await PushNotifications.checkPermissions();

    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      console.warn('Push notification permission denied by user');
      return;
    }

    await PushNotifications.register();
  },

  async setupListeners(navigateCallback) {
    // Remove any existing listeners first
    await PushNotifications.removeAllListeners();

    // On registration success: Save token and sync with backend
    PushNotifications.addListener('registration', async (token) => {
      const fcmToken = token.value;
      console.log('FCM Token received:', fcmToken);
      await storageService.setFcmToken(fcmToken);

      // Register device with Spring Boot backend
      try {
        const user = await storageService.getCurrentUser();
        const activeConfig = await environment.getActiveConfig();
        if (user) {
          await alertService.registerDevice({
            fcmToken,
            deviceName: 'Android Phone (Capacitor)',
            platform: 'ANDROID',
            environment: activeConfig.mode || 'LOCAL',
          });
          console.log('Device successfully registered with SleepGuardian backend');
        }
      } catch (err) {
        console.warn('Device registration sync failed:', err);
      }
    });

    // On registration error
    PushNotifications.addListener('registrationError', (error) => {
      console.error('Push registration error:', error);
    });

    // On push received while app is active in foreground
    PushNotifications.addListener('pushNotificationReceived', async (notification) => {
      console.log('Push notification received in foreground:', notification);

      const title = notification.title || 'SleepGuardian Alert';
      const body = notification.body || 'New safety event detected';
      const severity = notification.data?.severity || 'GENERAL';
      const alertId = notification.data?.alertId;
      const channelId =
        severity === 'CRITICAL' ? 'CRITICAL_ALERTS' : severity === 'WARNING' ? 'WARNING_ALERTS' : 'GENERAL_ALERTS';

      // Schedule local notification to pop up on screen
      try {
        await LocalNotifications.schedule({
          notifications: [
            {
              title,
              body,
              id: Date.now() % 100000,
              channelId,
              extra: { alertId, severity },
            },
          ],
        });
      } catch (e) {
        console.warn('Local notification error:', e);
      }

      // If critical, trigger loud in-app alarm
      const settings = await storageService.getNotificationSettings();
      if (severity === 'CRITICAL' && settings.loudAlarm) {
        alarmSound.startAlarm();
      }
    });

    // On notification action tapped (background or foreground)
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('Notification tapped:', action);
      const alertId = action.notification.data?.alertId;
      if (navigateCallback) {
        if (alertId) {
          navigateCallback(`/alerts/${alertId}`);
        } else {
          navigateCallback('/alerts');
        }
      }
    });

    // Also listen for Local Notification taps
    LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      const alertId = action.notification.extra?.alertId;
      if (navigateCallback) {
        if (alertId) {
          navigateCallback(`/alerts/${alertId}`);
        } else {
          navigateCallback('/alerts');
        }
      }
    });
  },
};
