import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  StatusBar,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { PreferencesStorage } from '../storage/preferencesStorage';
import { DeviceApi } from '../api/deviceApi';
import { fcmService } from '../services/fcmService';

export default function ServerConfigScreen({ navigation }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState('LOCAL');
  const [localIp, setLocalIp] = useState('192.168.1.10');
  const [localPort, setLocalPort] = useState('8087');
  const [prodUrl, setProdUrl] = useState('https://api.sleepguardian.com');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const config = await PreferencesStorage.getServerConfig();
    setMode(config.mode);
    setLocalIp(config.localIp || '192.168.1.10');
    setLocalPort(config.localPort || '8087');
    setProdUrl(config.prodUrl || 'https://api.sleepguardian.com');
  };

  const getComputedTargetUrl = () => {
    if (mode === 'LOCAL') {
      const cleanIp = localIp.trim() || '192.168.1.10';
      const cleanPort = localPort.trim() ? `:${localPort.trim()}` : ':8087';
      const protocol = cleanIp.startsWith('http://') || cleanIp.startsWith('https://') ? '' : 'http://';
      return `${protocol}${cleanIp}${cleanPort}`;
    }
    return prodUrl.trim() || 'https://api.sleepguardian.com';
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);

    const targetUrl = getComputedTargetUrl();
    try {
      const result = await DeviceApi.probeHealth(targetUrl);
      setTestResult(result);
    } catch (e) {
      setTestResult({
        success: false,
        message: e?.message || t('serverConfig.connectionFailed'),
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    const newConfig = {
      mode,
      localIp: localIp.trim(),
      localPort: localPort.trim(),
      prodUrl: prodUrl.trim(),
    };

    await PreferencesStorage.saveServerConfig(newConfig);

    // Sync token with the updated server
    await fcmService.syncTokenWithBackend();

    Alert.alert(t('common.success'), 'Server configuration applied successfully!', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Screen Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('serverConfig.title')}</Text>
        <Text style={styles.description}>{t('serverConfig.description')}</Text>
      </View>

      {/* Mode Selector */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>{t('serverConfig.selectMode')}</Text>

        {/* Local Mode Card */}
        <TouchableOpacity
          style={[styles.modeCard, mode === 'LOCAL' && styles.modeCardSelected]}
          onPress={() => {
            setMode('LOCAL');
            setTestResult(null);
          }}
        >
          <View style={styles.radioRow}>
            <View style={[styles.radioButton, mode === 'LOCAL' && styles.radioButtonSelected]} />
            <Text style={styles.modeCardTitle}>{t('serverConfig.localMode')}</Text>
          </View>
          <Text style={styles.modeCardDesc}>{t('serverConfig.localModeDesc')}</Text>
        </TouchableOpacity>

        {/* Prod Mode Card */}
        <TouchableOpacity
          style={[styles.modeCard, mode === 'PROD' && styles.modeCardSelected]}
          onPress={() => {
            setMode('PROD');
            setTestResult(null);
          }}
        >
          <View style={styles.radioRow}>
            <View style={[styles.radioButton, mode === 'PROD' && styles.radioButtonSelected]} />
            <Text style={styles.modeCardTitle}>{t('serverConfig.prodMode')}</Text>
          </View>
          <Text style={styles.modeCardDesc}>{t('serverConfig.prodModeDesc')}</Text>
        </TouchableOpacity>
      </View>

      {/* Input Fields */}
      <View style={styles.card}>
        {mode === 'LOCAL' ? (
          <>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('serverConfig.localIpLabel')}</Text>
              <TextInput
                style={styles.textInput}
                value={localIp}
                onChangeText={setLocalIp}
                placeholder="192.168.1.10"
                keyboardType="numbers-and-punctuation"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={styles.helperText}>
                Your computer's Wi-Fi IPv4 address running Spring Boot.
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('serverConfig.localPortLabel')}</Text>
              <TextInput
                style={styles.textInput}
                value={localPort}
                onChangeText={setLocalPort}
                placeholder="8087"
                keyboardType="number-pad"
              />
              <Text style={styles.helperText}>Spring Boot default port: 8087.</Text>
            </View>
          </>
        ) : (
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('serverConfig.prodUrlLabel')}</Text>
            <TextInput
              style={styles.textInput}
              value={prodUrl}
              onChangeText={setProdUrl}
              placeholder="https://api.sleepguardian.com"
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.helperText}>HTTPS deployed cloud backend address.</Text>
          </View>
        )}

        {/* Computed Preview */}
        <View style={styles.previewBox}>
          <Text style={styles.previewLabel}>Active Target Endpoint:</Text>
          <Text style={styles.previewUrl}>{getComputedTargetUrl()}</Text>
        </View>

        {/* Live Test Connection Button */}
        <TouchableOpacity
          style={[styles.testBtn, testing && styles.btnDisabled]}
          onPress={handleTestConnection}
          disabled={testing}
        >
          {testing ? (
            <ActivityIndicator color="#2563EB" size="small" />
          ) : (
            <Text style={styles.testBtnText}>⚡ {t('serverConfig.testConnectionBtn')}</Text>
          )}
        </TouchableOpacity>

        {/* Live Connection Feedback */}
        {testResult ? (
          <View
            style={[
              styles.feedbackBox,
              testResult.success ? styles.feedbackSuccess : styles.feedbackError,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                testResult.success ? styles.feedbackTextSuccess : styles.feedbackTextError,
              ]}
            >
              {testResult.success ? '✅ ' : '❌ '}
              {testResult.success
                ? t('serverConfig.connectionSuccess')
                : `${t('serverConfig.connectionFailed')} (${testResult.message})`}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Save Button */}
      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>{t('serverConfig.saveAndApply')}</Text>
      </TouchableOpacity>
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
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  description: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 18,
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
  cardLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  modeCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  modeCardSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  radioButton: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#94A3B8',
    marginRight: 10,
  },
  radioButtonSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#2563EB',
  },
  modeCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  modeCardDesc: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 28,
    lineHeight: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
  },
  helperText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  previewBox: {
    backgroundColor: '#F1F5F9',
    padding: 12,
    borderRadius: 10,
    marginVertical: 10,
  },
  previewLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  previewUrl: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  testBtn: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  testBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3730A3',
  },
  feedbackBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  feedbackError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  feedbackText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  feedbackTextSuccess: {
    color: '#166534',
  },
  feedbackTextError: {
    color: '#991B1B',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});

