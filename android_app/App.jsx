import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './src/locales/i18n';
import RootNavigator, { navigationRef } from './src/navigation/RootNavigator';
import { fcmService } from './src/services/fcmService';
import { PreferencesStorage } from './src/storage/preferencesStorage';
import i18n from './src/locales/i18n';

export default function App() {
  useEffect(() => {
    // 1. Restore saved language
    PreferencesStorage.getAppSettings().then((settings) => {
      if (settings?.language) {
        i18n.changeLanguage(settings.language);
      }
    });

    // 2. Initialize Firebase Push Notification handling
    fcmService.init((alertId) => {
      if (navigationRef.current?.isReady()) {
        navigationRef.current.navigate('AlertDetails', { alertId });
      }
    });
  }, []);

  return (
    <SafeAreaProvider>
      <RootNavigator />
    </SafeAreaProvider>
  );
}

