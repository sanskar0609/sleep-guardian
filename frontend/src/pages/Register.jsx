import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../api/authApi';
import { 
  User, 
  Mail, 
  Lock, 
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
      setErrorMsg('Please enter your full name or username.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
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
      const msg = err.response?.data?.message || 'Unable to connect to SleepGuardian service.';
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
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const res = await register(name.trim(), email.trim(), password, role, cleanOtp);
      if (res.success) {
        setStep(3);
        // Automatically redirect to dashboard after 2.5 seconds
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
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-10 h-10 bg-black rounded-xl text-white flex items-center justify-center font-black text-sm tracking-tighter mb-4 shadow-2xs">
            SG
          </div>
          <h2 className="text-2xl font-extrabold text-neutral-950 tracking-tight">
            {step === 1 && 'Create SleepGuardian Account'}
            {step === 2 && 'Verify One-Time Password'}
            {step === 3 && 'Registration Complete'}
          </h2>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm leading-relaxed">
            {step === 1 && 'Register with full credentials and select your monitoring authority level.'}
            {step === 2 && 'Enter the 6-digit verification code dispatched to sanskarsontakke06@gmail.com.'}
            {step === 3 && 'Your account has been authenticated. Redirecting to your dashboard...'}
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
                Full Name / Username
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sanskar Sontakke"
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm placeholder-neutral-400 text-neutral-900 focus:outline-none focus:border-black focus:bg-white transition"
                />
                <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                Account Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sanskarsontakke06@gmail.com"
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-sm placeholder-neutral-400 text-neutral-900 focus:outline-none focus:border-black focus:bg-white transition"
                />
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
              <p className="text-[10px] text-neutral-400 font-mono">
                Verification OTP will be dispatched to sanskarsontakke06@gmail.com
              </p>
            </div>

            {/* Password Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Password */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                  Password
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
                  Confirm Password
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
                Select Account Authority & Role
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Option 1: Caretaker */}
                <div
                  onClick={() => setRole('CARETAKER')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start space-x-3 ${
                    role === 'CARETAKER'
                      ? 'border-neutral-900 bg-neutral-900 text-white shadow-2xs'
                      : 'border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-900'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg ${role === 'CARETAKER' ? 'bg-white/10 text-white' : 'bg-neutral-200 text-neutral-800'}`}>
                    <HeartHandshake className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">Caretaker</span>
                      <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${role === 'CARETAKER' ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-700'}`}>
                        Standard
                      </span>
                    </div>
                    <p className={`text-[10px] leading-tight ${role === 'CARETAKER' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      Assigned resident care, live CCTV feed, sleep telemetry logs.
                    </p>
                  </div>
                </div>

                {/* Option 2: Administrator */}
                <div
                  onClick={() => setRole('ADMIN')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start space-x-3 ${
                    role === 'ADMIN'
                      ? 'border-neutral-900 bg-neutral-900 text-white shadow-2xs'
                      : 'border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-900'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg ${role === 'ADMIN' ? 'bg-white/10 text-white' : 'bg-neutral-200 text-neutral-800'}`}>
                    <Shield className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">Administrator</span>
                      <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${role === 'ADMIN' ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-700'}`}>
                        Full Access
                      </span>
                    </div>
                    <p className={`text-[10px] leading-tight ${role === 'ADMIN' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      Facility-wide CCTV oversight, camera add/edit, user audits.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Next Action Button */}
            <div className="pt-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center space-x-2 py-3 bg-black hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition shadow-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Dispatching OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ======================================================= */}
        {/* STEP 2: OTP VERIFICATION                                */}
        {/* ======================================================= */}
        {step === 2 && (
          <form onSubmit={handleVerifyAndRegister} className="space-y-5">
            {/* Account Summary Chip */}
            <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xl flex items-center justify-between text-xs font-mono">
              <div>
                <span className="text-[10px] text-neutral-400 block uppercase">Registrant</span>
                <span className="font-bold text-neutral-900">{name}</span>
                <span className="text-neutral-400 block text-[10px]">{email}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-neutral-400 block uppercase">Authority</span>
                <span className="inline-flex px-2 py-0.5 rounded font-bold bg-neutral-200 text-neutral-900 text-[10px]">
                  {role}
                </span>
              </div>
            </div>

            {/* OTP Input Box */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono text-center">
                Enter 6-Digit Verification Code
              </label>
              <div className="relative max-w-xs mx-auto">
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="••••••"
                  className="block w-full py-3 text-center bg-neutral-50 border-2 border-neutral-300 focus:border-black rounded-xl text-2xl font-mono font-bold tracking-[0.5em] text-neutral-950 focus:outline-none transition shadow-2xs placeholder:tracking-[0.3em]"
                />
                <KeyRound className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
              <p className="text-[11px] text-neutral-400 text-center font-mono">
                Code sent to: <strong className="text-neutral-700">sanskarsontakke06@gmail.com</strong>
              </p>
            </div>

            {/* Actions: Verify and Resend */}
            <div className="space-y-3 pt-2">
              <button
                type="submit"
                disabled={loading || otp.trim().length !== 6}
                className="w-full flex items-center justify-center space-x-2 py-3 bg-black hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition shadow-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Code & Provisioning...</span>
                  </>
                ) : (
                  <>
                    <span>Verify & Create Account</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center space-x-1 text-neutral-500 hover:text-black transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Information</span>
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || loading}
                  className="font-mono text-neutral-600 hover:text-black disabled:opacity-40 transition flex items-center space-x-1"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  <span>
                    {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend Code'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ======================================================= */}
        {/* STEP 3: SUCCESS STATE                                   */}
        {/* ======================================================= */}
        {step === 3 && (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 bg-neutral-900 text-white rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-neutral-950">Welcome, {name}!</h3>
              <p className="text-xs text-neutral-500 font-mono mt-1">
                Your account is active with authority level: <strong className="text-neutral-900">{role}</strong>.
              </p>
            </div>
            <div className="pt-4">
              <button
                onClick={() => navigate('/dashboard', { replace: true })}
                className="w-full py-3 bg-black hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition flex items-center justify-center space-x-2 shadow-xs"
              >
                <span>Proceed to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Footer Links */}
        <div className="mt-8 pt-6 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
          <Link
            to="/login"
            className="hover:text-black transition-colors font-medium"
          >
            Already have an account? <span className="underline font-bold text-neutral-900">Sign in</span>
          </Link>
          <Link
            to="/"
            className="hover:text-black transition-colors text-[11px]"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;

