import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cameraApi } from '../api/cameraApi';
import PageHeader from '../components/layout/PageHeader';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { Video, Play, Square, RefreshCw, Cpu, Activity } from 'lucide-react';

const Cameras = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';

  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Local state to store live AI statuses (FPS, frame count)
  const [aiStatuses, setAiStatuses] = useState({});
  const [actingCameraId, setActingCameraId] = useState(null);

  const timerRef = useRef(null);

  const fetchCamerasAndStatuses = useCallback(async (isSilent = false) => {
    if (!isSilent) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await cameraApi.getCameras();
      const cameraList = res.data || [];
      setCameras(cameraList);

      // Fetch AI statuses for each camera in parallel
      const statuses = {};
      await Promise.all(
        cameraList.map(async (cam) => {
          try {
            const aiRes = await cameraApi.getCameraAiStatus(cam.id);
            if (aiRes.success && aiRes.data) {
              statuses[cam.id] = aiRes.data;
            }
          } catch (e) {
            statuses[cam.id] = {
              status: cam.status || 'STOPPED',
              fps: 0.0,
              frame_count: 0
            };
          }
        })
      );
      setAiStatuses(statuses);
    } catch (err) {
      console.error('Error fetching cameras:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchCamerasAndStatuses();

    // Poll camera statuses every 6 seconds
    timerRef.current = setInterval(() => {
      fetchCamerasAndStatuses(true);
    }, 6000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [fetchCamerasAndStatuses]);

  const handleStart = async (cameraId) => {
    setActingCameraId(cameraId);
    try {
      const source = window.prompt(t('cameras.startPrompt'), 'videos/test2.mp4');
      if (source === null) return;
      
      await cameraApi.startCamera(cameraId, source);
      fetchCamerasAndStatuses();
    } catch (e) {
      alert(e.response?.data?.message || `Failed to start camera ${cameraId}`);
    } finally {
      setActingCameraId(null);
    }
  };

  const handleStop = async (cameraId) => {
    if (!window.confirm(t('cameras.stopConfirm', { id: cameraId }))) return;
    
    setActingCameraId(cameraId);
    try {
      await cameraApi.stopCamera(cameraId);
      fetchCamerasAndStatuses();
    } catch (e) {
      alert(e.response?.data?.message || `Failed to stop camera ${cameraId}`);
    } finally {
      setActingCameraId(null);
    }
  };

  if (loading && cameras.length === 0) {
    return <Loading fullPage />;
  }

  if (error && cameras.length === 0) {
    return <ErrorMessage message={error} onRetry={fetchCamerasAndStatuses} />;
  }

  const runningCount = cameras.filter(cam => {
    const s = (aiStatuses[cam.id]?.status || cam.status || '').toUpperCase();
    return s === 'RUNNING' || s === 'ONLINE';
  }).length;

  return (
    <div className="space-y-6 font-sans">
      <PageHeader 
        category={t('cameras.category')}
        title={t('cameras.title')} 
        description={t('cameras.subtitle')}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/90 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-2xs">
            <span className={`w-2 h-2 rounded-full ${runningCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
            <span>{runningCount} / {cameras.length} {t('cameras.activeNodes', { count: runningCount })}</span>
          </span>
        </div>
      </PageHeader>

      {cameras.length === 0 ? (
        <EmptyState 
          title={t('cameras.noCameras')} 
          description={t('cameras.noCamerasDesc')}
          icon={Video}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {cameras.map((cam) => {
            const aiStatus = aiStatuses[cam.id] || {};
            const activeStatus = String(aiStatus.status || cam.status || 'STOPPED').toUpperCase();
            const isRunning = activeStatus === 'RUNNING' || activeStatus === 'ONLINE';
            const isWorking = actingCameraId === cam.id;

            return (
              <div 
                key={cam.id} 
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Aspect Video Plate */}
                  <div className="w-full aspect-video rounded-xl bg-slate-950 border border-slate-800 relative overflow-hidden flex flex-col justify-between p-3.5 mb-4 group shadow-inner">
                    {/* Top status bar in plate */}
                    <div className="flex items-center justify-between z-10">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 backdrop-blur-xs text-[10px] font-mono font-bold text-white border border-slate-700/80">
                        <span className={`w-1.5 h-1.5 rounded-full ${isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}></span>
                        <span>{isRunning ? t('liveCamera.connected') : t('liveCamera.disconnected')}</span>
                      </span>

                      <span className="font-mono text-[10px] text-sky-400 bg-sky-950/80 px-2 py-0.5 rounded border border-sky-800/40">
                        {t('navbar.cam')}-{cam.id}
                      </span>
                    </div>

                    {/* Center Icon */}
                    <div className="flex items-center justify-center my-auto">
                      <Video className={`w-9 h-9 ${isRunning ? 'text-blue-400 animate-pulse' : 'text-slate-600'}`} />
                    </div>

                    {/* Bottom plate caption */}
                    <div className="z-10 bg-gradient-to-t from-slate-950/95 to-transparent -mx-3.5 -mb-3.5 p-3 pt-4">
                      <p className="text-white font-bold text-xs truncate">{cam.name || `${t('navbar.cam')} ${cam.id}`}</p>
                      <p className="text-slate-400 font-mono text-[10px] truncate mt-0.5">{cam.source || t('cameras.sourceUrl')}</p>
                    </div>
                  </div>

                  {/* Node Metrics */}
                  <div className="space-y-2.5 text-xs text-slate-600 mb-5">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">{t('cameras.inferenceFps')}</span>
                      <span className="font-mono font-bold text-blue-600">
                        {aiStatus.fps !== undefined ? Number(aiStatus.fps).toFixed(1) : '0.0'} <span className="text-[10px] text-slate-400 font-normal">fps</span>
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">{t('cameras.processedFrames')}</span>
                      <span className="font-mono font-bold text-slate-800">
                        {aiStatus.frame_count ? aiStatus.frame_count.toLocaleString() : '0'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">{t('common.status')}</span>
                      <span className={`px-2.5 py-0.5 text-[10px] font-mono font-bold rounded-md uppercase border ${
                        isRunning
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {activeStatus}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {isAdmin && (
                  <div className="pt-3 border-t border-slate-100">
                    {isRunning ? (
                      <button
                        onClick={() => handleStop(cam.id)}
                        disabled={isWorking}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs uppercase tracking-wider border border-rose-200 transition shadow-2xs disabled:opacity-50"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>{t('cameras.stopStream')}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStart(cam.id)}
                        disabled={isWorking}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition shadow-xs shadow-blue-500/20 disabled:opacity-50"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>{t('cameras.startStream')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Cameras;
