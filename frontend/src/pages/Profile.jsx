import React from 'react';
import { useTranslation } from 'react-i18next';
import PageHeader from '../components/layout/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { User, Mail, Shield, ShieldCheck, UserCheck } from 'lucide-react';

const Profile = () => {
  const { t } = useTranslation();
  const { user, role } = useAuth();

  return (
    <div className="space-y-6 font-sans">
      <PageHeader 
        category={t('profile.category')}
        title={t('profile.title')} 
        description={t('profile.subtitle')}
      />

      <div className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-7 shadow-xs flex flex-col items-center sm:items-start sm:flex-row gap-5">
        {/* Avatar */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-blue-500/20">
          <User className="w-8 h-8" />
        </div>

        {/* User parameters */}
        <div className="flex-1 space-y-4 text-center sm:text-left w-full">
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">{user?.name || 'SleepGuardian Operator'}</h3>
            <span className="text-[11px] font-mono text-slate-400 block mt-0.5">{t('profile.suiteTitle')}</span>
          </div>

          <div className="w-full h-px bg-slate-100"></div>

          <div className="space-y-3.5 text-xs text-slate-700">
            {/* Email */}
            <div className="flex flex-col sm:flex-row sm:justify-between items-center sm:items-start gap-1">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-500" /> {t('profile.accountEmail')}
              </span>
              <span className="font-mono font-bold text-slate-900 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/70">{user?.email || 'operator@sleepguardian.ai'}</span>
            </div>

            {/* Role */}
            <div className="flex flex-col sm:flex-row sm:justify-between items-center sm:items-start gap-1">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-indigo-500" /> {t('profile.accessPrivilege')}
              </span>
              <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase border ${
                role === 'ADMIN'
                  ? 'bg-blue-50 text-blue-700 border-blue-200/70'
                  : 'bg-teal-50 text-teal-700 border-teal-200/70'
              }`}>
                {role === 'ADMIN' ? (
                  <>
                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                    <span>{t('auth.roles.admin')}</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3 h-3 text-teal-600" />
                    <span>{t('auth.roles.caretaker')}</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
