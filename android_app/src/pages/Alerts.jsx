import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Filter, RefreshCw, AlertCircle } from 'lucide-react';
import { useAlerts } from '../context/AlertContext';
import { AlertCard } from '../components/AlertCard';

export const Alerts = () => {
  const { t } = useTranslation();
  const { alerts, refreshAlerts, loading } = useAlerts();

  const [activeTab, setActiveTab] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const tabs = [
    { id: 'ALL', label: t('common.all', 'All') },
    { id: 'ACTIVE', label: t('common.active', 'Active') },
    { id: 'CRITICAL', label: t('common.critical', 'Critical') },
    { id: 'WARNING', label: t('common.warning', 'Warning') },
    { id: 'ACKNOWLEDGED', label: t('common.acknowledged', 'Acked') },
  ];

  const filtered = alerts.filter((alert) => {
    // Tab filter
    if (activeTab === 'ACTIVE' && alert.status !== 'ACTIVE' && alert.status !== 'OPEN') return false;
    if (activeTab === 'CRITICAL' && alert.severity !== 'CRITICAL' && alert.threatLevel !== 'CRITICAL') return false;
    if (activeTab === 'WARNING' && alert.severity !== 'WARNING' && alert.threatLevel !== 'WARNING') return false;
    if (activeTab === 'ACKNOWLEDGED' && alert.status !== 'ACKNOWLEDGED') return false;

    // Search filter
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const title = (alert.type || alert.title || '').toLowerCase();
      const camera = (alert.cameraId || '').toLowerCase();
      const person = (alert.personName || '').toLowerCase();
      return title.includes(q) || camera.includes(q) || person.includes(q);
    }
    return true;
  });

  return (
    <div className="pb-24 px-4 pt-4 space-y-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900 leading-tight">
            {t('alerts.title', 'Safety Alerts')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('alerts.subtitle', 'Real-time surveillance threat detection log')}
          </p>
        </div>
        <button
          onClick={refreshAlerts}
          disabled={loading}
          className="p-2 text-slate-500 hover:text-blue-600 bg-white border border-slate-200 rounded-xl shadow-sm transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('alerts.searchPlaceholder', 'Filter by threat, camera, resident...')}
          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        />
      </div>

      {/* Tabs */}
      <div className="flex space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <h4 className="font-semibold text-slate-700 text-sm">
              {t('alerts.noMatching', 'No alerts matching filter')}
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              {t('alerts.noMatchingDesc', 'Try selecting a different filter or clearing search query.')}
            </p>
          </div>
        ) : (
          filtered.map((alert) => <AlertCard key={alert.id} alert={alert} />)
        )}
      </div>
    </div>
  );
};
