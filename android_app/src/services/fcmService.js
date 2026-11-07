import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import { notificationService } from './notificationService';
import { DeviceApi } from '../api/deviceApi';
import { PreferencesStorage } from '../storage/preferencesStorage';

class FCMService {
  constructor() {
    this.registeredToken = null;
  }

  async init(onNavigateToAlert) {
    try {
      // 1. Initialize notification channels
      await notificationService.initChannels();

      // 2. Request user permissions for push notifications
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (!enabled) {
        console.warn('Push notification permissions denied by user');
        return;
      }

      // 3. Obtain FCM Device Token
      const token = await messaging().getToken();
      if (token) {
        this.registeredToken = token;
        await PreferencesStorage.saveFcmToken(token);
        console.log('Firebase FCM Device Token:', token);
        await this.syncTokenWithBackend(token);
      }

      // 4. Listen for token refreshes
      messaging().onTokenRefresh(async (newToken) => {
        this.registeredToken = newToken;
        await PreferencesStorage.saveFcmToken(newToken);
        await this.syncTokenWithBackend(newToken);
      });

      // 5. Handle foreground messages
      messaging().onMessage(async (remoteMessage) => {
        console.log('FCM Foreground Message received:', remoteMessage);
        await notificationService.displayAlertNotification(remoteMessage);
      });

      // 6. Handle notification tap when app opened from background
      messaging().onNotificationOpenedApp((remoteMessage) => {
        console.log('Notification opened app from background:', remoteMessage);
        const alertId = remoteMessage.data?.alertId;
        if (alertId && onNavigateToAlert) {
          onNavigateToAlert(alertId);
        }
      });

      // 7. Check if app was opened from a closed state by clicking a notification
      const initialMessage = await messaging().getInitialNotification();
      if (initialMessage) {
        console.log('App opened from initial notification:', initialMessage);
        const alertId = initialMessage.data?.alertId;
        if (alertId && onNavigateToAlert) {
          setTimeout(() => onNavigateToAlert(alertId), 1000);
        }
      }

      // 8. Register Notifee notification actions (e.g. Stop Alarm button in notification banner)
      notificationService.setupNotificationActionListeners(onNavigateToAlert);
    } catch (e) {
      console.warn('Error during FCM service initialization:', e);
    }
  }

  async syncTokenWithBackend(token) {
    try {
      const fcmToken = token || this.registeredToken || (await PreferencesStorage.getFcmToken());
      if (!fcmToken) return;

      const serverConfig = await PreferencesStorage.getServerConfig();
      await DeviceApi.registerDevice({
        fcmToken,
        deviceName: `Android Phone (${Platform.OS} ${Platform.Version})`,
        platform: 'android',
        environment: serverConfig.mode,
      });
      console.log('Device token synchronized with SleepGuardian backend');
    } catch (e) {
      console.warn('Could not sync device token with backend:', e);
    }
  }

  getToken() {
    return this.registeredToken;
  }
}

export const fcmService = new FCMService();

