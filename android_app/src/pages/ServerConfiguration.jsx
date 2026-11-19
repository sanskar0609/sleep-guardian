import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Server, CheckCircle2, XCircle, Loader2, Save, Wifi } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { environment, ENV_MODES, DEFAULT_CONFIG } from '../config/environment';
import { alertService } from '../services/alertService';
import { notificationService } from '../services/notificationService';

export const ServerConfiguration = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [mode, setMode] = useState(ENV_MODES.LOCAL);
  const [baseUrl, setBaseUrl] = useState('');
  const [aiBaseUrl, setAiBaseUrl] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    async function loadConfig() {
      const cfg = await environment.getActiveConfig();
      setMode(cfg.mode || ENV_MODES.LOCAL);
      setBaseUrl(cfg.baseUrl || DEFAULT_CONFIG.LOCAL.baseUrl);
      setAiBaseUrl(cfg.aiBaseUrl || DEFAULT_CONFIG.LOCAL.aiBaseUrl);
    }
    loadConfig();
  }, []);

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setTestResult(null);
    setSaveSuccess(false);

    if (newMode === ENV_MODES.LOCAL) {
      setBaseUrl(DEFAULT_CONFIG.LOCAL.baseUrl);
      setAiBaseUrl(DEFAULT_CONFIG.LOCAL.aiBaseUrl);
    } else if (newMode === ENV_MODES.PRODUCTION) {
      setBaseUrl(DEFAULT_CONFIG.PRODUCTION.baseUrl);
      setAiBaseUrl(DEFAULT_CONFIG.PRODUCTION.aiBaseUrl);
    }
  };

  const normalizeUrl = (url) => {
    if (!url) return '';
    let clean = url.trim().replace(/\/+$/, '');
    if (/^https?:\/\//i.test(clean)) {
      const isHttps = /^https:/i.test(clean);
      const rest = clean.replace(/^https?:\/\/+/i, '').replace(/^\/+/, '');
      return (isHttps ? 'https://' : 'http://') + rest;
    }
    clean = clean.replace(/^\/+/, '');
    return 'http://' + clean;
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    setSaveSuccess(false);

    const target = normalizeUrl(baseUrl);
    setBaseUrl(target);
    const res = await alertService.probeHealth(target);
    setTestResult(res);
    setIsTesting(false);
  };

  const handleSave = async () => {
    const cleanBase = normalizeUrl(baseUrl);
    const cleanAi = normalizeUrl(aiBaseUrl);
    setBaseUrl(cleanBase);
    setAiBaseUrl(cleanAi);

    await environment.setActiveConfig({
      mode,
      baseUrl: cleanBase,
      aiBaseUrl: cleanAi,
      lastTested: new Date().toISOString(),
      isConnected: testResult?.success ?? false,
    });

    // Re-register FCM device token with new backend URL
    notificationService.syncDeviceToken().catch(() => {});

    setSaveSuccess(true);
    setTimeout(() => {
      navigate(-1);
    }, 1000);
  };

  return (
    <div className="pb-24 px-4 pt-4 max-w-lg mx-auto space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="p-2 bg-white border border-slate-200 rounded-xl shadow-sm text-slate-600 hover:text-slate-900 active:scale-95 transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          {t('serverConfig.title', 'Server Environment')}
        </span>
        <div className="w-8" />
      </div>

      <div>
        <h2 className="text-xl font-black text-slate-900 leading-tight">
          {t('serverConfig.title', 'Backend Configuration')}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {t('serverConfig.description', 'Switch between Local LAN development and Cloud Production servers')}
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{t('serverConfig.connectionSuccess', 'Server configuration saved successfully! Redirecting...')}</span>
        </div>
      )}

      {/* Mode Selector */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          {t('serverConfig.selectMode', 'Deployment Environment')}
        </label>

        <div className="space-y-2">
          {[
            {
              id: ENV_MODES.LOCAL,
              title: t('serverConfig.localMode', 'Local Server (Wi-Fi LAN)'),
              desc: t('serverConfig.localModeDesc', 'For local laptop testing on same Wi-Fi (e.g. http://10.226.179.36:8087)'),
            },
            {
              id: ENV_MODES.PRODUCTION,
              title: t('serverConfig.prodMode', 'Cloud Production (HTTPS)'),
              desc: t('serverConfig.prodModeDesc', 'Deployed Spring Boot server (e.g. https://api.sleepguardian.ai)'),
            },
            {
              id: ENV_MODES.CUSTOM,
              title: 'Custom Server URL',
              desc: 'Specify any custom internal or ngrok testing URL',
            },
          ].map((item) => (
            <div
              key={item.id}
              onClick={() => handleModeChange(item.id)}
              className={`p-3 rounded-xl border cursor-pointer transition flex items-start space-x-3 ${
                mode === item.id
                  ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-500'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                checked={mode === item.id}
                onChange={() => handleModeChange(item.id)}
                className="mt-1 text-blue-600"
              />
              <div>
                <h4 className="text-xs font-bold text-slate-900">{item.title}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* URL Inputs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            {t('serverConfig.localIpLabel', 'Spring Boot API Base URL (Port 8087)')}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Server className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="http://192.168.1.5:8087"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Note: Do not use localhost inside an Android APK. Use your computer's LAN IP.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            AI Service Base URL (Port 8000)
          </label>
          <input
            type="text"
            value={aiBaseUrl}
            onChange={(e) => setAiBaseUrl(e.target.value)}
            placeholder="http://192.168.1.5:8000"
            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
        </div>

        {/* Live Test Status */}
        {testResult && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center space-x-2.5 ${
              testResult.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            )}
            <span className="font-medium">{testResult.message}</span>
          </div>
        )}

        <button
          onClick={handleTestConnection}
          disabled={isTesting || !baseUrl}
          className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition active:scale-98 disabled:opacity-60"
        >
          {isTesting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
          ) : (
            <Wifi className="w-3.5 h-3.5 text-blue-600" />
          )}
          <span>{isTesting ? t('serverConfig.testingConnection', 'Probing /api/mobile/health...') : t('serverConfig.testConnectionBtn', 'Live Test Connection')}</span>
        </button>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md shadow-blue-200 flex items-center justify-center space-x-2 active:scale-98 transition"
      >
        <Save className="w-4 h-4" />
        <span>{t('serverConfig.saveAndApply', 'Save & Apply Configuration')}</span>
      </button>
    </div>
  );
};
