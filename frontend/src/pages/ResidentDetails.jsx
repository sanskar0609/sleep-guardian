import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { personApi } from '../api/personApi';
import { sleepSessionApi } from '../api/sleepSessionApi';
import { movementApi } from '../api/movementApi';
import { reportApi } from '../api/reportApi';
import PageHeader from '../components/layout/PageHeader';
import SleepStatusBadge from '../components/dashboard/SleepStatusBadge';
import MovementChart from '../components/dashboard/MovementChart';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import { formatDuration } from '../utils/formatDuration';
import { formatDate, formatTime, formatDateTime } from '../utils/formatDate';
import { deriveResidentStatus } from '../utils/status';
import { 
  User, 
  ArrowLeft, 
  Phone, 
  BedDouble, 
  Clock, 
  Activity, 
  BarChart3, 
  AlertTriangle 
} from 'lucide-react';

const ResidentDetails = () => {
  const { personId } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // States
  const [person, setPerson] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [status, setStatus] = useState('UNKNOWN');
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
      // 1. Fetch Person Details
      const personRes = await personApi.getPerson(personId);
      setPerson(personRes.data);

      // 2. Fetch Sessions
      const sessionsRes = await sleepSessionApi.getPersonSessions(personId);
      const sessionList = sessionsRes.data || [];
      setSessions(sessionList);

      // Derive status
      const derived = deriveResidentStatus(sessionList, {});
      setStatus(derived.status);

      // Default selected session to the most recent one
      if (sessionList.length > 0) {
        setSelectedSessionId(sessionList[0].id);
      }

      // 3. Fetch Reports
      const reportsRes = await reportApi.getDailyReports(personId);
      setDailyReports(reportsRes.data || []);
    } catch (err) {
      console.error('Error fetching resident details:', err);
      let errMsg = 'Failed to load resident profile.';
      if (err.response) {
        if (err.response.status === 403) {
          errMsg = 'You do not have permission to view this resident.';
        } else if (err.response.status === 404) {
          errMsg = 'Resident not found.';
        } else if (err.response.status === 500) {
          errMsg = 'Server error. Please try again.';
        }
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  }, [personId]);

  // Fetch movement logs for the selected session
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
        <Link to="/residents" className="inline-flex items-center space-x-2 text-sm text-indigo-600 font-bold hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Residents</span>
        </Link>
        <ErrorMessage message={error} onRetry={fetchResidentData} />
      </div>
    );
  }

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  return (
    <div className="space-y-6">
      {/* Breadcrumb and Back Button */}
      <div className="flex items-center space-x-4">
        <Link 
          to="/residents" 
          className="p-2 border border-gray-200 hover:border-gray-300 text-gray-500 hover:text-gray-700 bg-white rounded-xl shadow-xs transition-colors"
          title="Back to Residents List"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h2 className="text-xl font-extrabold text-gray-900 leading-tight">Resident Profile</h2>
          <p className="text-xs text-gray-500 font-medium">{person?.name} • Room {person?.room}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Demographics & Current Status */}
        <div className="space-y-6">
          {/* Demographic Card */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center space-x-3 pb-4 border-b border-gray-50">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-950 text-base">{person?.name}</h3>
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Demographics</span>
              </div>
            </div>

            <div className="space-y-3.5 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Age & Gender</span>
                <span className="font-semibold text-gray-800 capitalize">{person?.age} yrs • {person?.gender.toLowerCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Room & Bed</span>
                <span className="font-semibold text-gray-800">Room {person?.room} • Bed {person?.bed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Guardian Name</span>
                <span className="font-semibold text-gray-800">{person?.guardianName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-gray-400" /> Guardian Contact
                </span>
                <span className="font-semibold text-gray-800">{person?.guardianContact}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Face Registered</span>
                <span className={`px-2 py-0.5 rounded text-xs font-bold border ${
                  person?.faceRegistrationStatus === 'REGISTERED' 
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-100' 
                    : 'text-amber-700 bg-amber-50 border-amber-100'
                }`}>
                  {person?.faceRegistrationStatus || 'PENDING'}
                </span>
              </div>
            </div>
          </div>

          {/* Current Session Info */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-50">
              <div className="flex items-center space-x-2">
                <BedDouble className="w-4.5 h-4.5 text-indigo-600" />
                <h3 className="font-bold text-gray-950 text-base">Monitoring Status</h3>
              </div>
              <SleepStatusBadge status={status} />
            </div>

            {status === 'SLEEPING' && sessions.length > 0 && (
              <div className="space-y-3.5 text-sm pt-1">
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Sleep Start</span>
                  <span className="font-semibold text-gray-800">
                    {formatDateTime(sessions[0].sleepStart)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Camera ID</span>
                  <span className="font-mono font-semibold text-gray-700">{sessions[0].cameraId}</span>
                </div>
              </div>
            )}

            {status !== 'SLEEPING' && (
              <p className="text-xs text-gray-400 leading-relaxed text-center py-4">
                No active sleep session right now. Status will shift to SLEEPING when AI detects person in bed.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Selected Session & Movements Chart */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Session details & Movement Logs */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-gray-50 space-y-2 sm:space-y-0">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-gray-950 text-base">Session Movement Analytics</h3>
              </div>
              {/* Session Selector */}
              {sessions.length > 0 && (
                <select
                  value={selectedSessionId || ''}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="px-3.5 py-1.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-sans"
                >
                  {sessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {formatDate(s.sleepStart)} ({s.status.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Selected Session Metadata */}
            {selectedSession ? (
              <div className="space-y-6">
                {/* Movement summaries */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4.5 bg-slate-50/50 rounded-2xl border border-slate-100">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Total Movements</span>
                    <p className="text-base font-extrabold text-gray-900">
                      {movementSummary?.totalMovements || 0}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Average Score</span>
                    <p className="text-base font-extrabold text-gray-900">
                      {movementSummary?.averageMovementScore !== null ? movementSummary?.averageMovementScore.toFixed(3) : '0.000'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Maximum Score</span>
                    <p className="text-base font-extrabold text-gray-900">
                      {movementSummary?.maximumMovementScore !== null ? movementSummary?.maximumMovementScore.toFixed(3) : '0.000'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Interruptions</span>
                    <p className="text-base font-extrabold text-gray-900 text-rose-600">
                      {movementSummary?.interruptionCount || selectedSession.interruptionCount || 0}
                    </p>
                  </div>
                </div>

                {/* Recharts movement over time */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold text-gray-400">
                    <span>Movement Activity Timeline</span>
                    <span>Score (0.0 - 1.0)</span>
                  </div>
                  {loadingMovements ? (
                    <div className="h-64 flex items-center justify-center bg-gray-50 border border-dashed rounded-2xl">
                      <Loading size="sm" />
                    </div>
                  ) : (
                    <MovementChart movements={movements} />
                  )}
                </div>
              </div>
            ) : (
              <EmptyState 
                title="No Sleep Session Selected" 
                description="Please register sleep sessions first to monitor movement patterns."
              />
            )}
          </div>
        </div>
      </div>

      {/* Sleep Sessions History Table */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-50">
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-gray-950 text-base">Sleep Session History</h3>
          </div>
          <span className="text-xs font-semibold text-gray-400">{sessions.length} sessions logged</span>
        </div>

        {sessions.length === 0 ? (
          <EmptyState 
            title="No Sleep History Available" 
            description="The AI model has not logged any sleep sessions for this resident yet."
          />
        ) : (
          <div className="overflow-x-auto w-full border border-gray-50 rounded-2xl">
            <table className="min-w-full divide-y divide-gray-50 text-left text-sm text-gray-700">
              <thead className="bg-slate-50/50 text-xs font-bold text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Sleep Start</th>
                  <th className="px-6 py-3.5">Wake Time</th>
                  <th className="px-6 py-3.5">Duration</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-center">Interruptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 bg-white font-medium text-gray-800">
                {sessions.map((sess) => (
                  <tr 
                    key={sess.id} 
                    onClick={() => setSelectedSessionId(sess.id)}
                    className={`hover:bg-indigo-50/20 cursor-pointer transition-colors duration-150 ${
                      selectedSessionId === sess.id ? 'bg-indigo-50/30' : ''
                    }`}
                  >
                    <td className="px-6 py-3.5 whitespace-nowrap text-gray-900 font-semibold">
                      {formatDate(sess.sleepStart)}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-gray-600">
                      {formatDateTime(sess.sleepStart)}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-gray-600">
                      {sess.wakeTime ? formatDateTime(sess.wakeTime) : 'In Progress'}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap font-bold text-gray-700">
                      {sess.durationSeconds ? formatDuration(sess.durationSeconds, 's') : 'N/A'}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-0.5 rounded text-xs font-bold border ${
                        sess.status === 'COMPLETED'
                          ? 'text-emerald-700 bg-emerald-50 border-emerald-100'
                          : 'text-indigo-700 bg-indigo-50 border-indigo-100'
                      }`}>
                        {sess.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-center font-bold text-rose-600">
                      {sess.interruptionCount || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResidentDetails;
