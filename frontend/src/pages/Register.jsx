import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../api/authApi';
import LanguageSelector from '../components/common/LanguageSelector';
import { 
  User, 
  Mail, 
  Eye, 
  EyeOff, 
  Shield, 
  HeartHandshake, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  RefreshCw,
  KeyRound
} from 'lucide-react';

const Register = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { register } = useAuth();

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('CARETAKER'); // 'ADMIN' or 'CARETAKER'
  const [otp, setOtp] = useState('');

  // UI States
  const [step, setStep] = useState(1); // 1 = Form Details, 2 = OTP Verification, 3 = Success
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // OTP Resend Countdown
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Validations
    if (!name.trim()) {
      setErrorMsg(t('auth.fillAllFields'));
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg(t('auth.fillAllFields'));
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t('auth.pwdMinLength'));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t('auth.pwdMismatch'));
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.sendOtp(name.trim(), email.trim(), role);
      if (res.success) {
        setSuccessMsg(res.message || 'Verification OTP sent to sanskarsontakke06@gmail.com');
        setStep(2);
        setResendCooldown(60);
      } else {
        setErrorMsg(res.message || 'Failed to send OTP code.');
      }
    } catch (err) {
      console.error('Error sending OTP:', err);
      const msg = err.response?.data?.message || t('auth.connectionError');
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await authApi.sendOtp(name.trim(), email.trim(), role);
      if (res.success) {
        setSuccessMsg('A new verification code has been dispatched to sanskarsontakke06@gmail.com.');
        setResendCooldown(60);
      } else {
        setErrorMsg(res.message || 'Failed to resend code.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to resend code.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP & Create Account
  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setErrorMsg(t('auth.otpRequired'));
      return;
    }

    setLoading(true);
    try {
      const res = await register(name.trim(), email.trim(), password, role, cleanOtp);
      if (res.success) {
        setStep(3);
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 2200);
      } else {
        setErrorMsg(res.message || 'Invalid verification code.');
      }
    } catch (err) {
      console.error('Error completing registration:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to complete registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#FAFAF9] font-sans p-6 text-neutral-900">
      <div className="w-full max-w-lg bg-white border border-neutral-200 rounded-2xl p-8 md:p-10 shadow-xs relative">
        
        {/* Language selector in top right of auth card */}
        <div className="absolute top-5 right-5">
          <LanguageSelector />
        </div>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8 mt-2">
          <div className="w-10 h-10 bg-black rounded-xl text-white flex items-center justify-center font-black text-sm tracking-tighter mb-4 shadow-2xs">
            SG
          </div>
          <h2 className="text-2xl font-extrabold text-neutral-950 tracking-tight">
            {step === 1 && t('auth.registerTitle')}
            {step === 2 && t('auth.otpVerificationTitle')}
            {step === 3 && t('auth.successTitle')}
          </h2>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm leading-relaxed">
            {step === 1 && t('auth.registerSubtitle')}
            {step === 2 && t('auth.otpVerificationSubtitle')}
            {step === 3 && t('auth.successSubtitle')}
          </p>

          {/* Stepper Dots */}
          <div className="flex items-center space-x-2 mt-4">
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step === 1 ? 'w-8 bg-black' : 'w-2 bg-neutral-300'}`} />
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step === 2 ? 'w-8 bg-black' : 'w-2 bg-neutral-300'}`} />
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step === 3 ? 'w-8 bg-black' : 'w-2 bg-neutral-300'}`} />
          </div>
        </div>

        {/* Global Feedback Banners */}
        {errorMsg && (
          <div className="mb-6 p-3.5 bg-neutral-100 border border-neutral-300 rounded-xl flex items-start space-x-3 text-neutral-800">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
            <div className="text-xs font-medium leading-relaxed">{errorMsg}</div>
          </div>
        )}

        {successMsg && step === 2 && (
          <div className="mb-6 p-3.5 bg-neutral-100 border border-neutral-300 rounded-xl flex items-start space-x-3 text-neutral-900">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-neutral-900" />
            <div className="text-xs font-medium leading-relaxed">{successMsg}</div>
          </div>
        )}

        {/* ======================================================= */}
        {/* STEP 1: FORM INPUTS & AUTHORITY SELECTION               */}
        {/* ======================================================= */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            {/* Name / Username */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                {t('auth.fullName')}
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('auth.fullNamePlaceholder')}
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm placeholder-neutral-400 text-neutral-900 focus:outline-none focus:border-black focus:bg-white transition"
                />
                <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                {t('auth.emailLabel')}
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm placeholder-neutral-400 text-neutral-900 focus:outline-none focus:border-black focus:bg-white transition"
                />
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
              <p className="text-[10px] text-neutral-400 font-mono">
                OTP: sanskarsontakke06@gmail.com
              </p>
            </div>

            {/* Password Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Password */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                  {t('auth.passwordLabel')}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-3.5 pr-9 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm placeholder-neutral-400 text-neutral-900 focus:outline-none focus:border-black focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-neutral-400 hover:text-neutral-700"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                  {t('auth.confirmPassword')}
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-3.5 pr-9 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm placeholder-neutral-400 text-neutral-900 focus:outline-none focus:border-black focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-neutral-400 hover:text-neutral-700"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* AUTHORITY / ROLE SELECTOR */}
            <div className="space-y-2 pt-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                {t('auth.authorityRole')}
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Option 1: Caretaker */}
                <div
                  onClick={() => setRole('CARETAKER')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start space-x-3 ${
                    role === 'CARETAKER'
                      ? 'border-neutral-900 bg-neutral-900 text-white shadow-2xs'
                      : 'border-neutral-200 bg-neutral-50/70 hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <HeartHandshake className={`w-5 h-5 flex-shrink-0 mt-0.5 ${role === 'CARETAKER' ? 'text-white' : 'text-neutral-600'}`} />
                  <div>
                    <p className="font-bold text-xs">{t('auth.roleCaretaker')}</p>
                    <p className={`text-[10px] mt-0.5 leading-snug ${role === 'CARETAKER' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      {t('auth.roleCaretakerDesc')}
                    </p>
                  </div>
                </div>

                {/* Option 2: Administrator */}
                <div
                  onClick={() => setRole('ADMIN')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start space-x-3 ${
                    role === 'ADMIN'
                      ? 'border-neutral-900 bg-neutral-900 text-white shadow-2xs'
                      : 'border-neutral-200 bg-neutral-50/70 hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <Shield className={`w-5 h-5 flex-shrink-0 mt-0.5 ${role === 'ADMIN' ? 'text-white' : 'text-neutral-600'}`} />
                  <div>
                    <p className="font-bold text-xs">{t('auth.roleAdmin')}</p>
                    <p className={`text-[10px] mt-0.5 leading-snug ${role === 'ADMIN' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      {t('auth.roleAdminDesc')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Step 1 */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-3 bg-black hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition duration-150 shadow-xs mt-4"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('auth.sendingOtp')}</span>
                </>
              ) : (
                <>
                  <span>{t('auth.sendOtpBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>
        )}

        {/* ======================================================= */}
        {/* STEP 2: OTP VERIFICATION & CONFIRMATION                 */}
        {/* ======================================================= */}
        {step === 2 && (
          <form onSubmit={handleVerifyAndRegister} className="space-y-5">
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-500">Applicant:</span>
                <span className="font-bold text-neutral-900">{name} ({role})</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-500">Dispatch Email:</span>
                <span className="font-bold text-neutral-900">sanskarsontakke06@gmail.com</span>
              </div>
            </div>

            {/* 6-Digit OTP Box */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono text-center">
                {t('auth.otpCodeLabel')}
              </label>
              <div className="relative max-w-[260px] mx-auto">
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder={t('auth.otpPlaceholder')}
                  className="block w-full py-3.5 text-center font-mono font-black text-2xl tracking-[0.4em] bg-neutral-50 border-2 border-neutral-900 rounded-xl text-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:bg-white transition"
                />
                <KeyRound className="w-5 h-5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Action Buttons Step 2 */}
            <div className="space-y-3 pt-2">
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full flex items-center justify-center space-x-2 py-3 bg-black hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition shadow-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t('auth.verifying')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('auth.verifyAndRegisterBtn')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => { setStep(1); setErrorMsg(''); setSuccessMsg(''); }}
                  className="flex items-center space-x-1 text-xs text-neutral-500 hover:text-neutral-900 font-medium transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('auth.changeDetails')}</span>
                </button>

                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleResendOtp}
                  className={`flex items-center space-x-1.5 text-xs font-bold font-mono transition ${
                    resendCooldown > 0
                      ? 'text-neutral-400 cursor-not-allowed'
                      : 'text-neutral-900 hover:underline'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>
                    {resendCooldown > 0 ? `${t('auth.resendIn')} ${resendCooldown}s` : t('auth.resendOtpBtn')}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ======================================================= */}
        {/* STEP 3: REGISTRATION COMPLETED                          */}
        {/* ======================================================= */}
        {step === 3 && (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 bg-neutral-900 text-white rounded-2xl flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 text-base">{t('auth.successTitle')}</h3>
              <p className="text-xs text-neutral-500 mt-1">
                {t('auth.successSubtitle')}
              </p>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition"
            >
              {t('auth.proceedToLogin')}
            </button>
          </div>
        )}

        {/* Card Footer links */}
        <div className="mt-6 pt-5 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
          <span>{t('auth.alreadyHaveAccount')}</span>
          <Link
            to="/login"
            className="font-bold text-neutral-900 hover:underline"
          >
            {t('auth.signInBtn')}
          </Link>
        </div>

        <div className="mt-4 pt-4 border-t border-neutral-100/60 flex items-center justify-between text-xs text-neutral-400">
          <Link
            to="/"
            className="hover:text-black transition-colors text-[11px]"
          >
            {t('common.backToHome')}
          </Link>
          <span className="font-mono text-[10px]">v1.0.4 · WCE 2026</span>
        </div>
      </div>
    </div>
  );
};

export default Register;
