import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  ArrowRight,
  Shield,
  Activity,
  Moon,
  Eye,
  Camera,
  Bell,
  Cpu,
  Lock,
  CheckCircle,
  Play
} from 'lucide-react';

const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#0A0A0A] font-sans selection:bg-neutral-900 selection:text-white">
      {/* 1. Minimalist Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#FAFAF9]/90 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-8 h-8 bg-black rounded-lg text-white flex items-center justify-center font-black text-xs tracking-tighter transition-transform group-hover:scale-95">
              SG
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="font-extrabold text-sm tracking-tight text-neutral-900 uppercase">SleepGuardian</span>
              <span className="hidden sm:inline-block text-[10px] font-semibold text-neutral-400 uppercase tracking-widest">
                AI Platform
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <a href="#product" className="hover:text-black transition-colors">Product</a>
            <a href="#live-monitoring" className="hover:text-black transition-colors">Live Monitoring</a>
            <a href="#analytics" className="hover:text-black transition-colors">Analytics</a>
            <a href="#features" className="hover:text-black transition-colors">Features</a>
          </nav>

          {/* User / Sign In Action */}
          <div className="flex items-center space-x-4">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 bg-black hover:bg-neutral-800 text-white rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-bold uppercase tracking-wider text-neutral-600 hover:text-black transition-colors px-2 py-1"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-black hover:bg-neutral-800 text-white rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section matching MEGA reference */}
      <section className="max-w-7xl mx-auto px-6 pt-16 md:pt-24 pb-20 md:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Editorial Headline & Actions */}
          <div className="lg:col-span-7 space-y-8">
            {/* Project Overline Pill */}
            <div className="inline-flex items-center space-x-2 text-[11px] font-mono font-medium text-neutral-500 tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-900"></span>
              <span>AI-POWERED CCTV HEALTHCARE · SLEEPGUARDIAN 2026-27</span>
            </div>

            {/* Main Editorial Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.08] text-neutral-950">
              Smarter sleep monitoring.
              <span className="block text-neutral-400 font-medium mt-1">
                Without wearables.
              </span>
            </h1>

            {/* Supporting description */}
            <p className="text-base sm:text-lg text-neutral-600 max-w-xl leading-relaxed font-normal">
              SleepGuardian indexes nocturnal behavior across three dimensions — posture transitions,
              micro-movements, and acoustic distress — providing contactless sleep staging and safety alerts
              directly from existing CCTV streams.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => navigate(user ? '/dashboard' : '/register')}
                className="px-7 py-3.5 bg-black hover:bg-neutral-800 text-white rounded-full text-sm font-semibold transition-all flex items-center gap-2 shadow-sm hover:translate-y-[-1px]"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate(user ? '/live' : '/login')}
                className="px-6 py-3.5 bg-white hover:bg-neutral-100 text-neutral-900 border border-neutral-300 rounded-full text-sm font-semibold transition-all flex items-center gap-2"
              >
                <span>Explore Live Camera</span>
              </button>
            </div>

            {/* Trust badge / non-invasive highlight */}
            <div className="pt-4 flex items-center gap-6 text-xs text-neutral-500 font-medium">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-neutral-800" />
                <span>Zero Bed Sensors</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-neutral-800" />
                <span>100% Non-Contact</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-neutral-800" />
                <span>Real-Time Edge AI</span>
              </div>
            </div>
          </div>

          {/* Right Column: Bauhaus Geometric Art Composition from Reference Image 1 */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative w-full max-w-[420px] aspect-square flex items-center justify-center p-6">
              {/* Geometric composition SVG */}
              <svg viewBox="0 0 400 400" className="w-full h-full drop-shadow-xs">
                {/* 1. Thin outlined circle top-left */}
                <circle
                  cx="120"
                  cy="170"
                  r="35"
                  fill="none"
                  stroke="#171717"
                  strokeWidth="2"
                />

                {/* 2. Solid black rounded square */}
                <rect
                  x="180"
                  y="70"
                  width="130"
                  height="130"
                  rx="16"
                  fill="#0A0A0A"
                />

                {/* 3. Blue horizontal capsule pill */}
                <rect
                  x="50"
                  y="235"
                  width="140"
                  height="55"
                  rx="27.5"
                  fill="#2563EB"
                />

                {/* 4. Crimson red upward triangle */}
                <polygon
                  points="250,230 330,360 170,360"
                  fill="#DC2626"
                />

                {/* 5. Solid black right triangle */}
                <polygon
                  points="340,240 375,310 305,310"
                  fill="#0A0A0A"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Monochrome Live Monitoring Preview matching Reference Image 2 */}
      <section id="live-monitoring" className="border-t border-neutral-200 bg-white py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1">
                REAL-TIME TELEMETRY
              </p>
              <h2 className="text-2xl md:text-3xl font-extrabold text-neutral-900 tracking-tight">
                Live Video Surveillance & Posture Staging
              </h2>
            </div>
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500">
              ● 25.0 FPS · AI INFERENCE ACTIVE
            </div>
          </div>

          {/* Minimalist Dashboard Card View */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Live Stream Preview */}
            <div className="md:col-span-2 border border-neutral-200 rounded-2xl bg-neutral-50 overflow-hidden relative group">
              <div className="aspect-video bg-neutral-900 flex items-center justify-center relative overflow-hidden">
                {/* Simulated frame / player icon */}
                <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white border border-white/20 group-hover:scale-105 transition-transform">
                  <Play className="w-7 h-7 ml-1 fill-white" />
                </div>
                {/* Top overlay badge */}
                <div className="absolute top-4 left-4 flex items-center space-x-2">
                  <span className="px-3 py-1 bg-black/70 backdrop-blur-md text-white text-[11px] font-mono font-bold rounded-full border border-white/10 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>CCTV CAM #01 · ACTIVE</span>
                  </span>
                </div>
                {/* Bottom subtitle overlay */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white/90">
                  <span className="font-mono bg-black/60 px-2.5 py-1 rounded-md backdrop-blur-xs">
                    Track #02: Resident Confirmed (Siddheshwar)
                  </span>
                  <span className="font-mono bg-black/60 px-2.5 py-1 rounded-md backdrop-blur-xs">
                    Confidence: 94.2%
                  </span>
                </div>
              </div>

              {/* Card Footer */}
              <div className="p-4 bg-white flex items-center justify-between border-t border-neutral-200">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">Bed 101 — Primary Resident Care Suite</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">YOLOv11 Posture Estimator · Buffalo_L Facial Embedding</p>
                </div>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold font-mono">
                  ● SLEEPING
                </span>
              </div>
            </div>

            {/* Card 2: Real-time Telemetry Metrics */}
            <div className="border border-neutral-200 rounded-2xl bg-white p-6 space-y-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-4">
                  CURRENT SLEEP SESSION
                </p>
                <div className="text-4xl md:text-5xl font-mono font-extrabold text-neutral-900 tracking-tight">
                  01:42:15
                </div>
                <p className="text-xs text-neutral-500 mt-1">Continuous sleep duration verified</p>
              </div>

              <div className="space-y-3 pt-4 border-t border-neutral-200 text-xs">
                <div className="flex justify-between items-center py-1">
                  <span className="text-neutral-500">Sleep State</span>
                  <span className="font-bold font-mono text-neutral-900 uppercase">DEEP SLEEP</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-neutral-100">
                  <span className="text-neutral-500">Body Movement Score</span>
                  <span className="font-bold font-mono text-neutral-900">0.32 (Calm)</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-neutral-100">
                  <span className="text-neutral-500">Hazard Threat Monitor</span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                    NOMINAL
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-neutral-100">
                  <span className="text-neutral-500">Camera Source</span>
                  <span className="font-mono text-neutral-700">RTSP Stream (720p)</span>
                </div>
              </div>

              <button
                onClick={() => navigate(user ? '/live' : '/login')}
                className="w-full py-3 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
              >
                Open Full Surveillance →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Core Features Section */}
      <section id="features" className="py-24 border-t border-neutral-200">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-2">
              SYSTEM CAPABILITIES
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-950 tracking-tight">
              Clinical-grade precision without intrusive sensors.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Camera className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">Contactless Vision</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Connects directly to existing IP cameras or CCTV streams. Runs locally at 25+ FPS without sending raw video to external clouds.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Moon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">Posture & Sleep Staging</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Calculates thoracic angles, bed bounding-box overlaps, and stillness periods to reliably distinguish between resting and true sleep.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">Nocturnal Micro-Movement</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Tracks restlessness, limb movement intensity, and bed exits with millisecond-precision event logs delivered to caretaker dashboards.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="border border-neutral-200 rounded-2xl p-6 bg-white space-y-4 hover:border-neutral-400 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-900">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-950">Multi-Hazard Alerting</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Instant classification for falls, physical altercations, acoustic distress (shouts), and unrecognized intruders in private suites.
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
              · WCE Sangli Mega Project
            </span>
          </div>

          <div className="flex items-center space-x-6 text-xs text-neutral-500 font-medium">
            <Link to="/login" className="hover:text-black transition-colors">Dashboard Login</Link>
            <Link to="/register" className="hover:text-black transition-colors font-bold text-neutral-900">Create Account</Link>
            <a href="#live-monitoring" className="hover:text-black transition-colors">Surveillance</a>
            <a href="#features" className="hover:text-black transition-colors">Architecture</a>
          </div>

          <p className="text-[11px] text-neutral-400 font-mono">
            © 2026 SleepGuardian. Minimalist Healthcare Intelligence.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

