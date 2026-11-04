import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import LanguageSelector from '../components/common/LanguageSelector';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';

const Login = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect path after login (default is /dashboard)
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg(t('auth.fillAllFields'));
      return;
    }
    
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        navigate(from, { replace: true });
      } else {
        setErrorMsg(res.message || t('auth.invalidCredentials'));
      }
    } catch (err) {
      setErrorMsg(t('auth.connectionError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 font-sans p-6 text-slate-900">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-8 md:p-10 shadow-sm relative">
        {/* Language selector in top right of auth card */}
        <div className="absolute top-5 right-5">
          <LanguageSelector />
        </div>

        {/* Brand */}
        <div className="flex flex-col items-center text-center mb-8 mt-2">
          <div className="w-12 h-12 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl text-white flex items-center justify-center font-black text-sm tracking-tighter mb-4 shadow-md shadow-blue-500/20">
            SG
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{t('auth.signInTitle')}</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
            {t('auth.signInSubtitle')}
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-3 text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="text-xs font-medium">{errorMsg}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email field */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('auth.emailLabel')}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all duration-150"
            />
          </div>

          {/* Password field */}
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('auth.passwordLabel')}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                className="block w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all duration-150"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center space-x-2 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-150 shadow-sm shadow-blue-500/20"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('auth.signingIn')}</span>
              </>
            ) : (
              <span>{t('auth.signInBtn')}</span>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>{t('auth.noAccount')}</span>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
          >
            {t('auth.createAccountBtn')}
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100/80 flex items-center justify-between text-xs text-slate-400">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-blue-600 transition-colors text-[11px]"
          >
            {t('common.backToHome')}
          </button>
          <span className="font-mono text-[10px]">v1.0.4 · WCE 2026</span>
        </div>
      </div>
    </div>
  );
};

export default Login;
