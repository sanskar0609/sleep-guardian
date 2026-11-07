import { storageService } from '../services/storageService';

export const ENV_MODES = {
  LOCAL: 'LOCAL',
  PRODUCTION: 'PRODUCTION',
  CUSTOM: 'CUSTOM',
};

// Fallback defaults
export const DEFAULT_CONFIG = {
  LOCAL: {
    name: 'Local Server (LAN)',
    baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://10.226.179.36:8087',
    aiBaseUrl: import.meta.env.VITE_AI_BASE_URL || 'http://10.226.179.36:8000',
  },
  PRODUCTION: {
    name: 'Cloud / Production Server',
    baseUrl: 'https://api.sleepguardian.ai',
    aiBaseUrl: 'https://ai.sleepguardian.ai',
  },
};

export const environment = {
  async getActiveConfig() {
    const saved = await storageService.getServerConfig();
    if (saved && saved.baseUrl) {
      return saved;
    }
    // Default to local mode for development
    return {
      mode: ENV_MODES.LOCAL,
      baseUrl: DEFAULT_CONFIG.LOCAL.baseUrl,
      aiBaseUrl: DEFAULT_CONFIG.LOCAL.aiBaseUrl,
      lastTested: null,
      isConnected: false,
    };
  },

  async setActiveConfig(config) {
    await storageService.setServerConfig(config);
  },

  async getBaseUrl() {
    const config = await this.getActiveConfig();
    return config.baseUrl.replace(/\/+$/, '');
  },
};

