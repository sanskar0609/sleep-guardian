import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  ActivityIndicator,
  StatusBar,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { PreferencesStorage } from '../storage/preferencesStorage';
import { alarmService } from '../services/alarmService';
import { DeviceApi } from '../api/deviceApi';
import i18n from '../locales/i18n';

export default function SettingsScreen({ navigation, onLogout }) {
  const { t } = useTranslation();
  const [settings, setSettings] = useState({
    loudAlarmEnabled: true,
    vibrationEnabled: true,
    soundName: 'alarm_critical',
    language: 'en',
  });
  const [serverConfig, setServerConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [fcmToken, setFcmToken] = useState(null);
  const [testingPush, setTestingPush] = useState(false);
  const [isBuzzerTesting, setIsBuzzerTesting] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    const s = await PreferencesStorage.getAppSettings();
    const sc = await PreferencesStorage.getServerConfig();
    const u = await PreferencesStorage.getAuthUser();
    const token = await PreferencesStorage.getFcmToken();
    setSettings(s);
    setServerConfig(sc);
    setUser(u);
    setFcmToken(token);
  };

  const handleToggleLoudAlarm = async (val) => {
    const updated = { ...settings, loudAlarmEnabled: val };
    setSettings(updated);
    await PreferencesStorage.saveAppSettings(updated);
  };

  const handleToggleVibration = async (val) => {
    const updated = { ...settings, vibrationEnabled: val };
    setSettings(updated);
    await PreferencesStorage.saveAppSettings(updated);
  };

  const handleLanguageChange = async (lang) => {
    const updated = { ...settings, language: lang };
    setSettings(updated);
    await PreferencesStorage.saveAppSettings(updated);
    await i18n.changeLanguage(lang);
  };

  const handleTestBuzzer = async () => {
    if (isBuzzerTesting) {
      await alarmService.stopAlarm();
      setIsBuzzerTesting(false);
    } else {
      setIsBuzzerTesting(true);
      await alarmService.playAlarmBuzzer(settings.soundName);
      // Auto-stop after 4 seconds
      setTimeout(async () => {
        await alarmService.stopAlarm();
        setIsBuzzerTesting(false);
      }, 4000);
    }
  };

  const handleTestPushNotification = async () => {
    setTestingPush(true);
    try {
      await DeviceApi.sendTestPush('TEST ALARM', 'CRITICAL');
      Alert.alert(t('common.success'), t('settings.testPushSuccess'));
    } catch (e) {
      Alert.alert(t('common.error'), e.message || 'Failed to dispatch test notification');
    } finally {
      setTestingPush(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(t('auth.logout'), t('auth.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('auth.logout'),
        style: 'destructive',
        onPress: async () => {
          await PreferencesStorage.removeAuthToken();
          await PreferencesStorage.removeAuthUser();
          onLogout();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Screen Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('settings.title')}</Text>
      </View>

      {/* 1. Server Configuration Card */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>{t('settings.serverConfigSection')}</Text>
        <View style={styles.serverRow}>
          <View>
            <Text style={styles.serverModeText}>
              {serverConfig?.mode === 'LOCAL'
                ? `🖥️ ${t('settings.modeLocal')}`
                : `☁️ ${t('settings.modeProd')}`}
            </Text>
            <Text style={styles.serverUrlText}>
              {serverConfig?.mode === 'LOCAL'
                ? `http://${serverConfig.localIp}:${serverConfig.localPort}`
                : serverConfig?.prodUrl}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.configBtn}
            onPress={() => navigation.navigate('ServerConfig')}
          >
            <Text style={styles.configBtnText}>⚙️ {t('common.actions')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Alert & Buzzer Settings Card */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>{t('settings.alertNotificationsSection')}</Text>

        <View style={styles.toggleRow}>
          <View style={styles.toggleTexts}>
            <Text style={styles.toggleTitle}>{t('settings.loudAlarmBuzzer')}</Text>
            <Text style={styles.toggleSubtitle}>{t('settings.alarmSubtitle')}</Text>
          </View>
          <Switch
            value={settings.loudAlarmEnabled}
            onValueChange={handleToggleLoudAlarm}
            thumbColor={settings.loudAlarmEnabled ? '#2563EB' : '#CBD5E1'}
            trackColor={{ true: '#BFDBFE', false: '#E2E8F0' }}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.toggleRow}>
          <View style={styles.toggleTexts}>
            <Text style={styles.toggleTitle}>{t('settings.vibrate')}</Text>
          </View>
          <Switch
            value={settings.vibrationEnabled}
            onValueChange={handleToggleVibration}
            thumbColor={settings.vibrationEnabled ? '#2563EB' : '#CBD5E1'}
            trackColor={{ true: '#BFDBFE', false: '#E2E8F0' }}
          />
        </View>

        <View style={styles.divider} />

        {/* Test Buzzer Button */}
        <TouchableOpacity
          style={[styles.testBtn, isBuzzerTesting && styles.testBtnActive]}
          onPress={handleTestBuzzer}
        >
          <Text style={[styles.testBtnText, isBuzzerTesting && styles.testBtnTextActive]}>
            {isBuzzerTesting ? '🛑 Stop Test Buzzer' : `🔊 ${t('settings.testBuzzerBtn')}`}
          </Text>
        </TouchableOpacity>

        {/* Test Push Button */}
        <TouchableOpacity
          style={[styles.testBtn, styles.testPushBtn]}
          onPress={handleTestPushNotification}
          disabled={testingPush}
        >
          {testingPush ? (
            <ActivityIndicator color="#2563EB" size="small" />
          ) : (
            <Text style={styles.testPushBtnText}>📲 {t('settings.testPushBtn')}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* 3. Language Selector Card */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>{t('settings.languageSection')}</Text>
        <View style={styles.languageGrid}>
          <TouchableOpacity
            style={[
              styles.langButton,
              settings.language === 'en' && styles.langButtonActive,
            ]}
            onPress={() => handleLanguageChange('en')}
          >
            <Text
              style={[
                styles.langButtonText,
                settings.language === 'en' && styles.langButtonTextActive,
              ]}
            >
              🇺🇸 English
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.langButton,
              settings.language === 'mr' && styles.langButtonActive,
            ]}
            onPress={() => handleLanguageChange('mr')}
          >
            <Text
              style={[
                styles.langButtonText,
                settings.language === 'mr' && styles.langButtonTextActive,
              ]}
            >
              🇮🇳 मराठी
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.langButton,
              settings.language === 'hi' && styles.langButtonActive,
            ]}
            onPress={() => handleLanguageChange('hi')}
          >
            <Text
              style={[
                styles.langButtonText,
                settings.language === 'hi' && styles.langButtonTextActive,
              ]}
            >
              🇮🇳 हिन्दी
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 4. User Info & Logout */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>{t('settings.deviceInfoSection')}</Text>
        {user ? (
          <View style={styles.userBox}>
            <Text style={styles.userName}>{user.name || user.email}</Text>
            <Text style={styles.userRole}>
              {user.role} • {user.email}
            </Text>
          </View>
        ) : null}

        {fcmToken ? (
          <View style={styles.tokenBox}>
            <Text style={styles.tokenLabel}>{t('settings.fcmToken')}:</Text>
            <Text style={styles.tokenValue} numberOfLines={2} ellipsizeMode="middle">
              {fcmToken}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutBtnText}>🚪 {t('auth.logout')}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.versionText}>{t('settings.appVersion')}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    paddingVertical: 12,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 14,
  },
  serverRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serverModeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  serverUrlText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  configBtn: {
    backgroundColor: '#EEF2FF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  configBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3730A3',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  toggleTexts: {
    flex: 1,
    paddingRight: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  toggleSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  testBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  testBtnActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#F87171',
  },
  testBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  testBtnTextActive: {
    color: '#DC2626',
  },
  testPushBtn: {
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
    marginTop: 10,
  },
  testPushBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  languageGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  langButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  langButtonActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  langButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  langButtonTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  userBox: {
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  userRole: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  tokenBox: {
    backgroundColor: '#F1F5F9',
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
  },
  tokenLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 2,
  },
  tokenValue: {
    fontSize: 10,
    color: '#475569',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  logoutBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 14,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 10,
  },
});

