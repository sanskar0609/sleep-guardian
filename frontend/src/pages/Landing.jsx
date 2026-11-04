import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import LanguageSelector from '../components/common/LanguageSelector';
import {
  ArrowRight,
  Shield,
  Activity,
  Moon,
  Camera,
  CheckCircle,
  Play
} from 'lucide-react';

const Landing = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#0A0A0A] font-sans selection:bg-neutral-900 selection:text-white">
      {/* 1. Minimalist Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#FAFAF9]/90 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-8 h-8 bg-black rounded-lg text-white flex items-center justify-center font-black text-xs tracking-tighter transition-transform group-hover:scale-95">
              SG
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="font-extrabold text-sm tracking-tight text-neutral-900 uppercase">SleepGuardian</span>
              <span className="hidden sm:inline-block text-[10px] font-semibold text-neutral-400 uppercase tracking-widest">
                {t('common.platform')}
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <a href="#product" className="hover:text-black transition-colors">{t('landing.product')}</a>
            <a href="#live-monitoring" className="hover:text-black transition-colors">{t('landing.liveMonitoring')}</a>
            <a href="#analytics" className="hover:text-black transition-colors">{t('landing.analytics')}</a>
            <a href="#features" className="hover:text-black transition-colors">{t('landing.features')}</a>
          </nav>

          {/* Language Selector & Sign In Action */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <LanguageSelector />

            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 bg-black hover:bg-neutral-800 text-white rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
              >
                <span>{t('landing.openDashboard')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-bold uppercase tracking-wider text-neutral-600 hover:text-black transition-colors px-2 py-1"
                >
                  {t('landing.signIn')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-black hover:bg-neutral-800 text-white rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
                >
                  <span>{t('landing.getStarted')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-14 md:pt-20 pb-16 md:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Editorial Headline & Actions */}
          <div className="lg:col-span-7 space-y-6 md:space-y-8">
            {/* Project Overline Pill */}
            <div className="inline-flex items-center space-x-2 text-[11px] font-mono font-medium text-neutral-500 tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-900"></span>
              <span>{t('landing.heroTag')}</span>
            </div>

            {/* Main Editorial Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] text-neutral-950">
              {t('landing.heroTitle')}
              <span className="block text-neutral-400 font-medium mt-1">
                {t('landing.heroTitleHighlight')}
              </span>
            </h1>

            {/* Supporting description */}
            <p className="text-base sm:text-lg text-neutral-600 max-w-xl leading-relaxed font-normal">
              {t('landing.heroSubtitle')}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => navigate(user ? '/dashboard' : '/register')}
                className="px-7 py-3.5 bg-black hover:bg-neutral-800 text-white rounded-full text-sm font-semibold transition-all flex items-center gap-2 shadow-sm hover:translate-y-[-1px]"
              >
                <span>{t('landing.getStarted')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate(user ? '/live' : '/login')}
                className="px-6 py-3.5 bg-white hover:bg-neutral-100 text-neutral-900 border border-neutral-300 rounded-full text-sm font-semibold transition-all flex items-center gap-2"
              >
                <span>{t('landing.exploreLiveCamera')}</span>
              </button>
            </div>

            {/* Trust badge / non-invasive highlight */}
            <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-neutral-500 font-medium">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-neutral-800" />
                <span>{t('landing.zeroSensors')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-neutral-800" />
                <span>{t('landing.nonContact')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-neutral-800" />
                <span>{t('landing.edgeAi')}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Geometric Bauhaus Visual Composition */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative w-full max-w-[380px] aspect-square flex items-center justify-center p-6">
              <svg viewBox="0 0 400 400" className="w-full h-full drop-shadow-xs">
                <circle
                  cx="120"
                  cy="170"
                  r="35"
                  fill="none"
                  stroke="#171717"
                  strokeWidth="2"
                />
                <rect
                  x="180"
                  y="70"
                  width="130"
                  height="130"
                  rx="16"
                  fill="#0A0A0A"
                />
                <rect
                  x="50"
                  y="235"
                  width="140"
                  height="55"
                  rx="27.5"
                  fill="#2563EB"
                />
                <polygon
                  points="250,230 330,360 170,360"
                  fill="#DC2626"
                />
                <polygon
                  points="340,240 375,310 305,310"
                  fill="#0A0A0A"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Monochrome Live Monitoring Preview */}
      <section id="live-monitoring" className="border-t border-neutral-200 bg-white py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1">
                {t('landing.realTimeTelemetry')}
              </p>
              <h2 className="text-2xl md:text-3xl font-extrabold text-neutral-900 tracking-tight">
                {t('landing.liveVideoSurveillance')}
              </h2>
            </div>
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500">
              ● {t('landing.aiActive')}
            </div>
          </div>

          {/* Dashboard Card View */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Live Stream Preview */}
            <div className="md:col-span-2 border border-neutral-200 rounded-2xl bg-neutral-50 overflow-hidden relative group">
              <div className="aspect-video bg-neutral-900 flex items-center justify-center relative overflow-hidden">
                <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white border border-white/20 group-hover:scale-105 transition-transform">
                  <Play className="w-7 h-7 ml-1 fill-white" />
                </div>
                <div className="absolute top-4 left-4 flex items-center space-x-2">
                  <span className="px-3 py-1 bg-black/70 backdrop-blur-md text-white text-[11px] font-mono font-bold rounded-full border border-white/10 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>{t('landing.camActive')}</span>
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white/90">
                  <span className="font-mono bg-black/60 px-2.5 py-1 rounded-md backdrop-blur-xs">
                    {t('landing.residentConfirmed')}
                  </span>
                  <span className="font-mono bg-black/60 px-2.5 py-1 rounded-md backdrop-blur-xs">
                    {t('landing.confidence')}
                  </span>
                </div>
              </div>

              {/* Card Footer */}
              <div className="p-4 bg-white flex items-center justify-between border-t border-neutral-200">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">{t('landing.bedCareSuite')}</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">{t('landing.aiModelsUsed')}</p>
                </div>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold font-mono">
                  ● {t('common.statuses.sleeping').toUpperCase()}
                </span>
              </div>
            </div>

            {/* Card 2: Real-time Telemetry Metrics */}
            <div className="border border-neutral-200 rounded-2xl bg-white p-6 space-y-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-4">
                  {t('landing.currentSleepSession')}
                </p>
                <div className="text-4xl md:text-5xl font-mono font-extrabold text-neutral-900 tracking-tight">
                  01:42:15
                </div>
                <p className="text-xs text-neutral-500 mt-1">{t('landing.verifiedDuration')}</p>
              </div>

              <div className="space-y-3 pt-4 border-t border-neutral-200 text-xs">
                <div className="flex justify-between items-center py-1">
                  <span className="text-neutral-500">{t('landing.sleepState')}</span>
                  <span className="font-bold font-mono text-neutral-900 uppercase">{t('landing.deepSleep')}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-neutral-100">
                  <span className="text-neutral-500">{t('landing.movementScore')}</span>
                  <span className="font-bold font-mono text-neutral-900">0.32 ({t('common.statuses.calm')})</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-neutral-100">
                  <span className="text-neutral-500">{t('landing.hazardMonitor')}</span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                    {t('common.statuses.nominal')}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-neutral-100">
                  <span className="text-neutral-500">{t('landing.cameraSource')}</span>
                  <span className="font-mono text-neutral-700">RTSP Stream (720p)</span>
                </div>
              </div>

              <button
                onClick={() => navigate(user ? '/live' : '/login')}
                className="w-full py-3 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
              >
                {t('landing.openFullSurveillance')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Core Features Section */}
      <section id="features" className="py-20 md:py-24 border-t border-neutral-200">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-2">
              {t('landing.systemCapabilities')}
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-950 tracking-tight">
              {t('landing.featuresHeading')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Camera className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">{t('landing.feature1Title')}</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {t('landing.feature1Desc')}
              </p>
            </div>

            {/* Feature 2 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Moon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">{t('landing.feature2Title')}</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {t('landing.feature2Desc')}
              </p>
            </div>

            {/* Feature 3 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">{t('landing.feature3Title')}</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {t('landing.feature3Desc')}
              </p>
            </div>

            {/* Feature 4 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">{t('landing.feature4Title')}</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {t('landing.feature4Desc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Minimalist Footer */}
      <footer className="border-t border-neutral-200 bg-white py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 bg-black rounded text-white flex items-center justify-center font-black text-[10px]">
              SG
            </div>
            <span className="text-xs font-extrabold uppercase tracking-tight text-neutral-900">
              SleepGuardian AI
            </span>
            <span className="text-xs text-neutral-400 font-mono">
              · {t('landing.footerTag')}
            </span>
          </div>

          <div className="flex flex-wrap items-center space-x-6 text-xs text-neutral-500 font-medium">
            <Link to="/login" className="hover:text-black transition-colors">{t('landing.dashboardLogin')}</Link>
            <Link to="/register" className="hover:text-black transition-colors font-bold text-neutral-900">{t('landing.createAccount')}</Link>
            <a href="#live-monitoring" className="hover:text-black transition-colors">{t('landing.surveillance')}</a>
            <a href="#features" className="hover:text-black transition-colors">{t('landing.architecture')}</a>
          </div>

          <p className="text-[11px] text-neutral-400 font-mono">
            {t('landing.footerCopyright')}
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
