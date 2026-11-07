import { Preferences } from '@capacitor/preferences';

const KEYS = {
  AUTH_TOKEN: 'sg_auth_token',
  CURRENT_USER: 'sg_current_user',
  SERVER_CONFIG: 'sg_server_config',
  LANGUAGE: 'sg_language',
  NOTIFICATION_SETTINGS: 'sg_notification_settings',
  FCM_TOKEN: 'sg_fcm_token',
};

export const storageService = {
  async get(key) {
    try {
      const { value } = await Preferences.get({ key });
      if (value !== null && value !== undefined) return value;
    } catch {
      // fallback to localStorage
    }
    return typeof window !== 'undefined' ? localStorage.getItem(key) : null;
  },

  async set(key, value) {
    const stringVal = typeof value === 'string' ? value : JSON.stringify(value);
    try {
      await Preferences.set({ key, value: stringVal });
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, stringVal);
    }
  },

  async remove(key) {
    try {
      await Preferences.remove({ key });
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem(key);
    }
  },

  async clear() {
    try {
      await Preferences.clear();
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined') {
      localStorage.clear();
    }
  },

  // Auth token
  async getAuthToken() {
    return this.get(KEYS.AUTH_TOKEN);
  },
  async setAuthToken(token) {
    return this.set(KEYS.AUTH_TOKEN, token);
  },
  async removeAuthToken() {
    return this.remove(KEYS.AUTH_TOKEN);
  },

  // User
  async getCurrentUser() {
    const raw = await this.get(KEYS.CURRENT_USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  async setCurrentUser(user) {
    return this.set(KEYS.CURRENT_USER, user);
  },
  async removeCurrentUser() {
    return this.remove(KEYS.CURRENT_USER);
  },

  // Server Configuration
  async getServerConfig() {
    const raw = await this.get(KEYS.SERVER_CONFIG);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  async setServerConfig(config) {
    return this.set(KEYS.SERVER_CONFIG, config);
  },

  // Language
  async getLanguage() {
    return (await this.get(KEYS.LANGUAGE)) || 'en';
  },
  async setLanguage(lang) {
    return this.set(KEYS.LANGUAGE, lang);
  },

  // Notification settings
  async getNotificationSettings() {
    const raw = await this.get(KEYS.NOTIFICATION_SETTINGS);
    if (!raw) {
      return { pushEnabled: true, loudAlarm: true, vibration: true };
    }
    try {
      return JSON.parse(raw);
    } catch {
      return { pushEnabled: true, loudAlarm: true, vibration: true };
    }
  },
  async setNotificationSettings(settings) {
    return this.set(KEYS.NOTIFICATION_SETTINGS, settings);
  },

  // FCM Token
  async getFcmToken() {
    return this.get(KEYS.FCM_TOKEN);
  },
  async setFcmToken(token) {
    return this.set(KEYS.FCM_TOKEN, token);
  },
};

