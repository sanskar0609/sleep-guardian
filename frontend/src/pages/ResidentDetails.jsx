import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { personApi } from '../api/personApi';
import { sleepSessionApi } from '../api/sleepSessionApi';
import { movementApi } from '../api/movementApi';
import { reportApi } from '../api/reportApi';
import PageHeader from '../components/layout/PageHeader';
import SleepStatusBadge from '../components/dashboard/SleepStatusBadge';
import MovementChart from '../components/dashboard/MovementChart';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { formatDuration } from '../utils/formatDuration';
import { formatDate, formatDateTime } from '../utils/formatDate';
import axios from 'axios';
import { AI_BASE_URL } from '../api/axios';
import { deriveResidentStatus } from '../utils/status';
import { 
  User, 
  ArrowLeft, 
  Phone, 
  BedDouble, 
  Clock, 
  Activity, 
  BarChart3, 
  Fingerprint, 
  Sun, 
  Moon 
} from 'lucide-react';

const ResidentDetails = () => {
  const { t } = useTranslation();
  const { personId } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // States
  const [person, setPerson] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [status, setStatus] = useState('AWAKE');
  const [activeSleepDuration, setActiveSleepDuration] = useState(0);
  const [activeAwakeDuration, setActiveAwakeDuration] = useState(0);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [dailyReports, setDailyReports] = useState([]);
  
  // Selected Session details for movement charts
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [movementSummary, setMovementSummary] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loadingMovements, setLoadingMovements] = useState(false);

  const fetchResidentData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const personRes = await personApi.getPerson(personId);
      setPerson(personRes.data);

      const sessionsRes = await sleepSessionApi.getPersonSessions(personId);
      const sessionList = sessionsRes.data || [];
      setSessions(sessionList);

      const derived = deriveResidentStatus(sessionList, {});
      setStatus(derived.status);

      if (sessionList.length > 0) {
        setSelectedSessionId(sessionList[0].id);
      }

      const reportsRes = await reportApi.getDailyReports(personId);
      setDailyReports(reportsRes.data || []);
    } catch (err) {
      console.error('Error fetching resident details:', err);
      let errMsg = t('common.error');
      if (err.response) {
        if (err.response.status === 403) {
          errMsg = 'You do not have permission to view this resident.';
        } else if (err.response.status === 404) {
          errMsg = 'Resident not found.';
        }
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  }, [personId, t]);

  // Live camera status polling to sync real-time duration if currently monitored
  useEffect(() => {
    let isMounted = true;
    const checkLiveTelemetry = async () => {
      try {
        const res = await axios.get(`${AI_BASE_URL}/api/v1/live-camera/status`);
        if (!isMounted || !res.data || !res.data.running) {
          if (isMounted) setIsLiveActive(false);
          return;
        }

        const isMatch = (person?.name && res.data.detected_person === person.name) ||
                        (person?.id && (res.data.detected_person_id === person.id || res.data.detected_person === person.id));

        if (isMatch) {
          setIsLiveActive(true);
          if (res.data.sleep_state === 'SLEEPING') {
            setStatus('SLEEPING');
            setActiveSleepDuration(res.data.sleep_duration || 0);
          } else {
            setStatus('AWAKE');
            setActiveAwakeDuration(res.data.awake_duration || 0);
          }
        } else {
          setIsLiveActive(false);
        }
      } catch (e) {
        if (isMounted) setIsLiveActive(false);
      }
    };

    checkLiveTelemetry();
    const interval = setInterval(checkLiveTelemetry, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [person]);

  // Continuous 1-second ticker for active sleep and awake durations
  useEffect(() => {
    let intervalId;
    const calc = () => {
      const now = new Date();
      if (status === 'SLEEPING') {
        if (sessions.length > 0 && sessions[0].sleepStart) {
          const start = new Date(sessions[0].sleepStart);
          setActiveSleepDuration(prev => Math.max(prev + 1, Math.floor((now - start) / 1000)));
        } else {
          setActiveSleepDuration(prev => prev + 1);
        }
      } else {
        // AWAKE
        if (sessions.length > 0 && sessions[0].wakeTime) {
          const wake = new Date(sessions[0].wakeTime);
          setActiveAwakeDuration(prev => Math.max(prev + 1, Math.floor((now - wake) / 1000)));
        } else {
          setActiveAwakeDuration(prev => prev + 1);
        }
      }
    };
    calc();
    intervalId = setInterval(calc, 1000);
    return () => clearInterval(intervalId);
  }, [status, sessions]);

  // Helper to compute awake duration prior to a session
  const getPriorAwakeSeconds = (index) => {
    const current = sessions[index];
    const prev = sessions[index + 1];
    if (current && prev && prev.wakeTime && current.sleepStart) {
      const wake = new Date(prev.wakeTime);
      const start = new Date(current.sleepStart);
      return Math.max(0, Math.floor((start - wake) / 1000));
    }
    return null;
  };

  const formatTimer = (totalSeconds) => {
    const s = totalSeconds || 0;
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!selectedSessionId) return;

    const fetchMovements = async () => {
      setLoadingMovements(true);
      try {
        const [movementsRes, summaryRes] = await Promise.all([
          movementApi.getSessionMovements(selectedSessionId),
          movementApi.getSessionMovementSummary(selectedSessionId)
        ]);
        setMovements(movementsRes.data || []);
        setMovementSummary(summaryRes.data || null);
      } catch (err) {
        console.error('Error fetching movements for session:', err);
        setMovements([]);
        setMovementSummary(null);
      } finally {
        setLoadingMovements(false);
      }
    };

    fetchMovements();
  }, [selectedSessionId]);

  useEffect(() => {
    fetchResidentData();
  }, [fetchResidentData]);

  if (loading) {
    return <Loading fullPage />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/residents" className="inline-flex items-center space-x-2 text-xs font-mono font-bold text-neutral-900 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('residentDetails.backToResidents')}</span>
        </Link>
        <ErrorMessage message={error} onRetry={fetchResidentData} />
      </div>
    );
  }

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  return (
    <div className="space-y-6 font-sans">
      {/* Breadcrumb Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link 
            to="/residents" 
            className="p-2 border border-slate-200 hover:border-blue-400 text-slate-600 hover:text-blue-600 bg-white rounded-xl shadow-xs transition"
            title={t('residentDetails.backToResidents')}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t('residentDetails.category')}</span>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight leading-tight">{person?.name}</h2>
          </div>
        </div>

        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1.5 rounded-xl shadow-xs">
          {t('dashboard.room')} {person?.room} • {t('dashboard.bed')} {person?.bed}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Demographics & Current Status */}
        <div className="space-y-6">
          {/* Demographic Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3.5 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200/70 text-blue-600 flex items-center justify-center shadow-2xs">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{person?.name}</h3>
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">{t('residentDetails.category')}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">{t('residentDetails.residentId')}</span>
                <span className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded text-[11px]">
                  {person?.id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">{t('residentDetails.ageGender')}</span>
                <span className="font-mono font-semibold text-slate-800 capitalize">{person?.age} {t('common.yearsShort')} • {person?.gender.toLowerCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">{t('residentDetails.roomBed')}</span>
                <span className="font-mono font-semibold text-slate-800">{t('dashboard.room')} {person?.room} • {t('dashboard.bed')} {person?.bed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">{t('residentDetails.guardian')}</span>
                <span className="font-semibold text-slate-800">{person?.guardianName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {t('residentDetails.contact')}
                </span>
                <span className="font-mono font-semibold text-slate-800">{person?.guardianContact}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Face Biometrics</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  person?.faceRegistrationStatus === 'REGISTERED' 
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200' 
                    : 'text-slate-500 bg-slate-50 border-slate-200'
                }`}>
                  {person?.faceRegistrationStatus || 'PENDING'}
                </span>
              </div>
            </div>
          </div>

          {/* Current Session Info & Dual Timers */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <BedDouble className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">{t('dashboard.monitoringStatus')}</h3>
              </div>
              <div className="flex items-center gap-2">
                {isLiveActive && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-blue-600 text-white shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
                    <span>{t('landing.liveMonitoring')}</span>
                  </span>
                )}
                <SleepStatusBadge status={status} />
              </div>
            </div>

            {/* Dual Timers Grid */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              {/* Sleep Timing Box */}
              <div className={`p-3.5 rounded-xl border transition ${
                status === 'SLEEPING'
                  ? 'bg-teal-50/60 border-teal-300 shadow-xs'
                  : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-700 flex items-center gap-1">
                    <Moon className="w-3 h-3 text-teal-600" /> {t('reports.metrics.sleepDuration')}
                  </span>
                  {status === 'SLEEPING' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                  )}
                </div>
                <div className="font-mono text-xl font-extrabold text-teal-900 tracking-tight">
                  {status === 'SLEEPING'
                    ? formatTimer(activeSleepDuration)
                    : (sessions[0]?.durationSeconds ? formatDuration(sessions[0].durationSeconds, 's', t) : '00:00')}
                </div>
                <span className="text-[9px] font-mono text-slate-500 mt-0.5 block">
                  {status === 'SLEEPING' ? t('dashboard.activeSleep') : t('dashboard.lastSleep')}
                </span>
              </div>

              {/* Awake Timing Box */}
              <div className={`p-3.5 rounded-xl border transition ${
                status === 'AWAKE'
                  ? 'bg-amber-50/60 border-amber-300 shadow-xs'
                  : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
                    <Sun className="w-3 h-3 text-amber-600" /> {t('reports.metrics.awakeTiming')}
                  </span>
                  {status === 'AWAKE' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  )}
                </div>
                <div className="font-mono text-xl font-extrabold text-amber-900 tracking-tight">
                  {formatTimer(activeAwakeDuration)}
                </div>
                <span className="text-[9px] font-mono text-slate-500 mt-0.5 block">
                  {status === 'AWAKE' ? t('dashboard.activeAwake') : t('reports.metrics.awakeTiming')}
                </span>
              </div>
            </div>

            {/* Session details */}
            <div className="space-y-2.5 text-xs pt-1 border-t border-slate-100">
              {sessions.length > 0 && sessions[0].sleepStart && (
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">{t('residentDetails.sessionStart')}</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatDateTime(sessions[0].sleepStart, t)}
                  </span>
                </div>
              )}
              {sessions.length > 0 && sessions[0].wakeTime && (
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">{t('residentDetails.wakeUpTime')}</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatDateTime(sessions[0].wakeTime, t)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">{t('landing.cameraSource')}</span>
                <span className="font-mono font-semibold text-slate-800">
                  {sessions[0]?.cameraId || `${t('navbar.cam')} #01`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Session & Movements Chart */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3.5 border-b border-slate-100 space-y-2 sm:space-y-0">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">{t('residentDetails.movementTelemetry')}</h3>
              </div>
              {/* Session Selector */}
              {sessions.length > 0 && (
                <select
                  value={selectedSessionId || ''}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                >
                  {sessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {formatDate(s.sleepStart, t)} ({s.status.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Selected Session Metadata */}
            {selectedSession ? (
              <div className="space-y-5">
                {/* Movement summaries & Awake duration */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 bg-slate-50/80 rounded-xl border border-slate-200/80">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wide">{t('reports.metrics.sleepDuration')}</span>
                    <p className="text-base font-bold font-mono text-teal-700">
                      {selectedSession.durationSeconds ? formatDuration(selectedSession.durationSeconds, 's', t) : t('common.active')}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wide">{t('reports.metrics.awakeTiming')}</span>
                    <p className="text-base font-bold font-mono text-amber-700">
                      {(() => {
                        const idx = sessions.findIndex(s => s.id === selectedSession.id);
                        const prior = idx !== -1 ? getPriorAwakeSeconds(idx) : null;
                        return prior !== null ? formatDuration(prior, 's', t) : '--';
                      })()}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wide">{t('reports.metrics.movement')}</span>
                    <p className="text-base font-bold font-mono text-slate-900">
                      {movementSummary?.totalMovements || 0}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wide">{t('reports.metrics.avgMovement')}</span>
                    <p className="text-base font-bold font-mono text-indigo-700">
                      {movementSummary?.averageMovementScore !== null ? movementSummary?.averageMovementScore.toFixed(3) : '0.000'}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wide">{t('reports.metrics.interruptions')}</span>
                    <p className="text-base font-bold font-mono text-slate-900">
                      {movementSummary?.interruptionCount || selectedSession.interruptionCount || 0}
                    </p>
                  </div>
                </div>

                {/* Recharts movement over time */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono font-semibold text-slate-500">
                    <span>{t('landing.feature3Title')}</span>
                    <span>Score (0.0 - 1.0)</span>
                  </div>
                  {loadingMovements ? (
                    <div className="h-64 flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                      <Loading size="sm" />
                    </div>
                  ) : (
                    <MovementChart movements={movements} />
                  )}
                </div>
              </div>
            ) : (
              <EmptyState 
                title={t('residentDetails.noSessions')} 
                description={t('residentDetails.selectSessionToInspect')}
              />
            )}
          </div>
        </div>
      </div>

      {/* Sleep Sessions History Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">{t('residentDetails.sleepSessions')}</h3>
          </div>
          <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200/60">{sessions.length} {t('common.verified')}</span>
        </div>

        {sessions.length === 0 ? (
          <EmptyState 
            title={t('residentDetails.noSessions')} 
            description={t('residentDetails.selectSessionToInspect')}
          />
        ) : (
          <div className="overflow-x-auto w-full border border-slate-200/80 rounded-xl">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs text-slate-700">
              <thead className="bg-slate-50/80 text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">{t('reports.reportDate')}</th>
                  <th className="px-5 py-3">{t('residentDetails.sessionStart')}</th>
                  <th className="px-5 py-3">{t('residentDetails.wakeUpTime')}</th>
                  <th className="px-5 py-3">{t('reports.metrics.sleepDuration')}</th>
                  <th className="px-5 py-3">{t('reports.metrics.awakeTiming')}</th>
                  <th className="px-5 py-3">{t('residentDetails.sessionStatus')}</th>
                  <th className="px-5 py-3 text-center">{t('reports.metrics.interruptions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-medium text-slate-800">
                {sessions.map((sess, index) => {
                  const priorAwake = getPriorAwakeSeconds(index);
                  return (
                    <tr 
                      key={sess.id} 
                      onClick={() => setSelectedSessionId(sess.id)}
                      className={`hover:bg-slate-50/80 cursor-pointer transition ${
                        selectedSessionId === sess.id ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-900 font-bold font-mono">
                        {formatDate(sess.sleepStart, t)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600 font-mono">
                        {formatDateTime(sess.sleepStart, t)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600 font-mono">
                        {sess.wakeTime ? formatDateTime(sess.wakeTime, t) : t('common.active')}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap font-bold text-teal-700 font-mono">
                        {sess.durationSeconds ? formatDuration(sess.durationSeconds, 's', t) : '--'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs">
                        {priorAwake !== null ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Sun className="w-3 h-3 text-amber-600" />
                            {formatDuration(priorAwake, 's', t)}
                          </span>
                        ) : index === 0 && status === 'AWAKE' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Sun className="w-3 h-3 text-amber-600" />
                            {formatTimer(activeAwakeDuration)} ({t('common.active')})
                          </span>
                        ) : (
                          <span className="text-slate-400">--</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                          sess.status === 'COMPLETED'
                            ? 'text-blue-700 bg-blue-50 border-blue-200'
                            : 'text-slate-700 bg-slate-50 border-slate-200'
                        }`}>
                          {sess.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-center font-bold font-mono text-slate-900">
                        {sess.interruptionCount || 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResidentDetails;
