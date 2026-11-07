import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  SERVER_CONFIG: '@sg_server_config',
  APP_SETTINGS: '@sg_app_settings',
  AUTH_TOKEN: '@sg_auth_token',
  AUTH_USER: '@sg_auth_user',
  FCM_TOKEN: '@sg_fcm_token',
};

export const DEFAULT_SERVER_CONFIG = {
  mode: 'LOCAL',
  localIp: '192.168.1.10',
  localPort: '8087',
  prodUrl: 'https://api.sleepguardian.com',
};

export const DEFAULT_APP_SETTINGS = {
  loudAlarmEnabled: true,
  vibrationEnabled: true,
  soundName: 'alarm_critical',
  language: 'en',
};

export const PreferencesStorage = {
  async getServerConfig() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.SERVER_CONFIG);
      if (raw) {
        return { ...DEFAULT_SERVER_CONFIG, ...JSON.parse(raw) };
      }
    } catch (e) {
      console.warn('Error reading server config', e);
    }
    return DEFAULT_SERVER_CONFIG;
  },

  async saveServerConfig(config) {
    await AsyncStorage.setItem(STORAGE_KEYS.SERVER_CONFIG, JSON.stringify(config));
  },

  async getBaseUrl() {
    const config = await this.getServerConfig();
    if (config.mode === 'LOCAL') {
      const host = config.localIp.trim() || '192.168.1.10';
      const port = config.localPort.trim() ? `:${config.localPort.trim()}` : ':8087';
      const protocol = host.startsWith('http://') || host.startsWith('https://') ? '' : 'http://';
      return `${protocol}${host}${port}`;
    }
    return config.prodUrl.trim() || 'https://api.sleepguardian.com';
  },

  async getAppSettings() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
      if (raw) {
        return { ...DEFAULT_APP_SETTINGS, ...JSON.parse(raw) };
      }
    } catch (e) {
      console.warn('Error reading app settings', e);
    }
    return DEFAULT_APP_SETTINGS;
  },

  async saveAppSettings(settings) {
    await AsyncStorage.setItem(STORAGE_KEYS.APP_SETTINGS, JSON.stringify(settings));
  },

  async getAuthToken() {
    return AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  },

  async saveAuthToken(token) {
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  },

  async removeAuthToken() {
    await AsyncStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  },

  async getAuthUser() {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_USER);
    return raw ? JSON.parse(raw) : null;
  },

  async saveAuthUser(user) {
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
  },

  async removeAuthUser() {
    await AsyncStorage.removeItem(STORAGE_KEYS.AUTH_USER);
  },

  async getFcmToken() {
    return AsyncStorage.getItem(STORAGE_KEYS.FCM_TOKEN);
  },

  async saveFcmToken(token) {
    await AsyncStorage.setItem(STORAGE_KEYS.FCM_TOKEN, token);
  },
};

