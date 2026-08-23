import React, { useState, useEffect, useCallback, useRef } from 'react';
import { cameraApi } from '../api/cameraApi';
import PageHeader from '../components/layout/PageHeader';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { Video, Play, Square, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';

const Cameras = () => {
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
            // Camera might not have active AI status if it is stopped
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
      setError('Unable to retrieve camera systems status.');
    } finally {
      setLoading(false);
    }
  }, []);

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
      // Prompt for source file if admin starts, or defaults
      const source = window.prompt('Enter camera stream/file source:', 'videos/test1.mp4');
      if (source === null) return; // cancelled
      
      await cameraApi.startCamera(cameraId, source);
      fetchCamerasAndStatuses();
    } catch (e) {
      alert(e.response?.data?.message || `Failed to start camera ${cameraId}`);
    } finally {
      setActingCameraId(null);
    }
  };

  const handleStop = async (cameraId) => {
    if (!window.confirm(`Stop AI stream monitoring on camera ${cameraId}?`)) return;
    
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

  const getCameraBadge = (statusStr) => {
    const status = String(statusStr || 'UNKNOWN').toUpperCase();
    if (status === 'RUNNING' || status === 'ONLINE') {
      return {
        dot: 'bg-emerald-500 ring-emerald-400/35',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-100',
        label: 'Running'
      };
    }
    if (status === 'ERROR') {
      return {
        dot: 'bg-rose-500 ring-rose-400/35',
        badge: 'bg-rose-50 text-rose-700 border-rose-100',
        label: 'Error'
      };
    }
    if (status === 'STARTING') {
      return {
        dot: 'bg-amber-500 ring-amber-400/35',
        badge: 'bg-amber-50 text-amber-700 border-amber-100',
        label: 'Starting'
      };
    }
    return {
      dot: 'bg-slate-400 ring-slate-400/35',
      badge: 'bg-slate-50 text-slate-600 border-slate-200',
      label: 'Stopped'
    };
  };

  if (loading && cameras.length === 0) {
    return <Loading fullPage />;
  }

  if (error && cameras.length === 0) {
    return <ErrorMessage message={error} onRetry={fetchCamerasAndStatuses} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Cameras Dashboard" 
        description="Inspect hardware state, verify real-time processing FPS, and start/stop AI models."
      />

      {cameras.length === 0 ? (
        <EmptyState 
          title="No Cameras Registered" 
          description="There are no cameras registered in the database. Contact your system administrator."
          icon={Video}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cameras.map((cam) => {
            const aiStatus = aiStatuses[cam.id] || {};
            const activeStatus = aiStatus.status || cam.status || 'STOPPED';
            const badge = getCameraBadge(activeStatus);
            const isWorking = actingCameraId === cam.id;

            return (
              <div key={cam.id} className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300">
                {/* Header */}
                <div className="flex justify-between items-start pb-4 border-b border-gray-50 mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-600">
                      <Video className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm leading-none">{cam.name || 'CCTV Stream'}</h4>
                      <span className="font-mono text-[10px] text-gray-400 block mt-1">ID: {cam.id}</span>
                    </div>
                  </div>
                  <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${badge.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ring-2 ${badge.dot}`}></span>
                    <span>{badge.label}</span>
                  </span>
                </div>

                {/* AI specs */}
                <div className="space-y-3.5 text-xs text-gray-600 mb-6">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-400">Stream Source</span>
                    <span className="font-semibold text-gray-800 truncate max-w-[150px]" title={cam.source || 'Default File'}>
                      {cam.source || 'Default File'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-400">Processing FPS</span>
                    <span className="font-bold text-gray-800 font-mono">
                      {aiStatus.fps !== undefined ? Number(aiStatus.fps).toFixed(1) : '0.0'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-400">Frames Analyzed</span>
                    <span className="font-bold text-gray-800 font-mono">
                      {aiStatus.frame_count || 0}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                {isAdmin && (
                  <div className="pt-4 border-t border-gray-50 flex space-x-2">
                    {activeStatus === 'RUNNING' || activeStatus === 'ONLINE' ? (
                      <button
                        onClick={() => handleStop(cam.id)}
                        disabled={isWorking}
                        className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs border border-rose-200 transition-colors shadow-xs"
                      >
                        <Square className="w-3.5 h-3.5 fill-rose-700" />
                        <span>Stop Stream</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStart(cam.id)}
                        disabled={isWorking}
                        className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-sm hover:shadow transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Start Stream</span>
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
