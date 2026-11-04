import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import PageHeader from '../components/layout/PageHeader';
import { 
    Play, 
    Square, 
    VideoOff, 
    Activity, 
    ShieldAlert, 
    Moon, 
    Sun,
    Upload, 
    Film, 
    Radio, 
    CheckCircle, 
    User, 
    RefreshCw,
    Sparkles
} from 'lucide-react';

const LiveCamera = () => {
    const { t } = useTranslation();

    // Mode: 'url' (IP Camera / Stream URL) or 'file' (Upload / Local Video)
    const [mode, setMode] = useState('url');
    const [url, setUrl] = useState('http://192.168.1.105:8080/video');
    const [selectedVideoPath, setSelectedVideoPath] = useState('videos/test2.mp4');
    const [availableVideos, setAvailableVideos] = useState([]);
    
    // Upload state
    const [uploading, setUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState('');
    const fileInputRef = useRef(null);

    // Live status
    const [status, setStatus] = useState({ 
        running: false, 
        fps: 0, 
        connected: false, 
        sleep_state: 'STANDBY', 
        sleep_duration: 0,
        awake_duration: 0,
        detected_person: null,
        detected_person_id: null,
        safety_alert: 'No Alert' 
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [streamKey, setStreamKey] = useState(Date.now());
    const [streamError, setStreamError] = useState(false);
    const streamRetryRef = useRef(null);

    // Local 1-second ticker for live sleep & awake durations
    useEffect(() => {
        let secTimer;
        if (status.running && status.connected) {
            secTimer = setInterval(() => {
                setStatus(prev => {
                    if (prev.sleep_state === 'SLEEPING') {
                        return { ...prev, sleep_duration: (prev.sleep_duration || 0) + 1 };
                    } else if (prev.sleep_state === 'AWAKE') {
                        return { ...prev, awake_duration: (prev.awake_duration || 0) + 1 };
                    }
                    return prev;
                });
            }, 1000);
        }
        return () => clearInterval(secTimer);
    }, [status.running, status.connected, status.sleep_state]);

    // Check live inference status immediately on mount
    useEffect(() => {
        let isMounted = true;
        const checkInitialStatus = async () => {
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/v1/live-camera/status');
                if (!isMounted || !res.data) return;

                setStatus(prev => ({
                    ...prev,
                    ...res.data,
                    sleep_duration: res.data.sleep_duration || 0,
                    awake_duration: res.data.awake_duration || 0
                }));

                // If backend worker is already running, restore mode, source, and connect stream
                if (res.data.running && res.data.source) {
                    const src = res.data.source;
                    const isUrl = src.startsWith('http://') || src.startsWith('https://') || src.startsWith('rtsp://');
                    if (isUrl) {
                        setMode('url');
                        setUrl(src);
                    } else {
                        setMode('file');
                        setSelectedVideoPath(src);
                    }
                    setStreamKey(Date.now());
                    setStreamError(false);
                }
            } catch (err) {
                console.warn('Initial live camera status check failed:', err);
            }
        };

        checkInitialStatus();
        return () => { isMounted = false; };
    }, []);

    // Fetch available test videos on mount
    useEffect(() => {
        const fetchAvailable = async () => {
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/v1/live-camera/available-videos');
                if (res.data?.videos) {
                    setAvailableVideos(res.data.videos);
                    if (res.data.videos.length > 0 && !selectedVideoPath) {
                        setSelectedVideoPath(res.data.videos[0].path);
                    }
                }
            } catch (err) {
                console.warn('Could not load available video files:', err);
            }
        };
        fetchAvailable();
    }, []);

    // Poll status endpoint continuously
    useEffect(() => {
        let isMounted = true;
        const intervalId = setInterval(async () => {
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/v1/live-camera/status');
                if (!isMounted || !res.data) return;

                setStatus(prev => {
                    const serverSleep = res.data.sleep_duration || 0;
                    const serverAwake = res.data.awake_duration || 0;
                    const finalSleep = (res.data.sleep_state === 'SLEEPING' && prev.sleep_state === 'SLEEPING')
                        ? Math.max(serverSleep, prev.sleep_duration || 0)
                        : serverSleep;
                    const finalAwake = (res.data.sleep_state === 'AWAKE' && prev.sleep_state === 'AWAKE')
                        ? Math.max(serverAwake, prev.awake_duration || 0)
                        : serverAwake;

                    if (!prev.running && res.data.running) {
                        setStreamKey(Date.now());
                        setStreamError(false);
                    }

                    return {
                        ...res.data,
                        sleep_duration: finalSleep,
                        awake_duration: finalAwake
                    };
                });
            } catch (err) {
                if (isMounted) {
                    console.error('Status poll failed', err);
                    setStatus(prev => ({ ...prev, connected: false, fps: 0 }));
                }
            }
        }, status.running ? 2000 : 3500);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, [status.running]);

    const handleStart = async (customSource) => {
        const sourceToUse = customSource || (mode === 'url' ? url : selectedVideoPath);
        if (!sourceToUse) {
            setError(t('liveCamera.feedOfflineDesc'));
            return;
        }

        setLoading(true);
        setError(null);
        try {
            await axios.post('http://127.0.0.1:8000/api/v1/live-camera/start', { url: sourceToUse });
            setStreamKey(Date.now());
            setStreamError(false);
            const res = await axios.get('http://127.0.0.1:8000/api/v1/live-camera/status');
            setStatus(res.data);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to start camera / video inference.');
        } finally {
            setLoading(false);
        }
    };

    const handleStop = async () => {
        setLoading(true);
        setError(null);
        try {
            await axios.post('http://127.0.0.1:8000/api/v1/live-camera/stop');
            const res = await axios.get('http://127.0.0.1:8000/api/v1/live-camera/status');
            setStatus(res.data);
            setStreamError(false);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to stop live camera properly.');
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setError(null);
        setUploadSuccess('');

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await axios.post('http://127.0.0.1:8000/api/v1/live-camera/upload-video', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const uploadedPath = res.data.file_path;
            setSelectedVideoPath(uploadedPath);
            setUploadSuccess(`${t('liveCamera.uploadSuccess')} (${res.data.filename})`);

            await handleStart(uploadedPath);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to upload video file.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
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

    const localizedSleepState = () => {
        switch (status.sleep_state?.toUpperCase()) {
            case 'SLEEPING':
                return t('common.statuses.sleeping').toUpperCase();
            case 'AWAKE':
                return t('common.statuses.awake').toUpperCase();
            case 'OFFLINE':
                return t('common.statuses.offline').toUpperCase();
            case 'STANDBY':
            default:
                return t('common.statuses.standby').toUpperCase();
        }
    };

    return (
        <div className="space-y-6 font-sans">
            {/* Page Header */}
            <PageHeader
                category={t('liveCamera.category')}
                title={t('liveCamera.title')}
                description={t('liveCamera.subtitle')}
            >
                <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/90 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-2xs">
                        <span className={`w-2 h-2 rounded-full ${status.connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                        <span>{status.connected ? t('liveCamera.connected') : t('common.statuses.standby').toUpperCase()}</span>
                    </span>
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/90 px-3 py-1.5 rounded-xl shadow-2xs">
                        {status.fps.toFixed(1)} {t('common.units.fps')}
                    </span>
                </div>
            </PageHeader>

            {error && (
                <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center justify-between text-rose-900 shadow-2xs">
                    <p className="text-xs font-medium">{error}</p>
                    <button onClick={() => setError(null)} className="text-rose-700 hover:text-rose-950 font-bold text-xs uppercase">{t('common.close')}</button>
                </div>
            )}

            {uploadSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center justify-between text-emerald-900 shadow-2xs">
                    <p className="text-xs font-medium flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        {uploadSuccess}
                    </p>
                    <button onClick={() => setUploadSuccess('')} className="text-emerald-700 hover:text-emerald-950 font-bold text-xs uppercase">{t('common.close')}</button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Side: Video & Controls */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Setup Card */}
                    <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200/90">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center">
                                <Film className="w-4 h-4 mr-2 text-blue-600" />
                                {t('liveCamera.videoSource')}
                            </h2>
                            {/* Mode toggle */}
                            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                                <button
                                    onClick={() => setMode('url')}
                                    className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                                        mode === 'url' ? 'bg-blue-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <Radio className="w-3.5 h-3.5" />
                                    <span>{t('liveCamera.ipCamera')}</span>
                                </button>
                                <button
                                    onClick={() => setMode('file')}
                                    className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                                        mode === 'file' ? 'bg-blue-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>{t('liveCamera.uploadVideo')}</span>
                                </button>
                            </div>
                        </div>

                        {mode === 'url' ? (
                            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                                <div className="flex-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                                        {t('liveCamera.rtspUrl')}
                                    </label>
                                    <input
                                        disabled={status.running || loading}
                                        type="text"
                                        value={url}
                                        onChange={(e) => setUrl(e.target.value)}
                                        placeholder="http://192.168.1.105:8080/video or rtsp://..."
                                        className="w-full bg-slate-50 border border-slate-200 text-slate-900 font-mono py-2.5 px-3.5 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none text-xs disabled:opacity-50"
                                    />
                                </div>
                                <div className="flex gap-2">
                                    {!status.running ? (
                                        <button
                                            onClick={() => handleStart()}
                                            disabled={loading}
                                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center transition shadow-xs shadow-blue-500/20 disabled:opacity-50"
                                        >
                                            <Play className="w-3.5 h-3.5 mr-1.5 fill-white" /> {loading ? t('liveCamera.starting') : t('liveCamera.startMonitoring')}
                                        </button>
                                    ) : (
                                        <button
                                            onClick={handleStop}
                                            disabled={loading}
                                            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center transition shadow-xs shadow-rose-500/20 disabled:opacity-50"
                                        >
                                            <Square className="w-3.5 h-3.5 mr-1.5" /> {loading ? t('liveCamera.stopping') : t('liveCamera.stopMonitoring')}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Upload box */}
                                    <div className="border border-dashed border-blue-200 bg-blue-50/40 rounded-xl p-4 text-center hover:bg-blue-50/70 transition flex flex-col justify-center items-center">
                                        <Upload className="w-5 h-5 text-blue-600 mb-2" />
                                        <label className="cursor-pointer">
                                            <span className="text-xs font-bold text-blue-700 bg-white px-3 py-1.5 rounded-lg border border-blue-200 shadow-2xs hover:bg-blue-50 transition">
                                                {uploading ? t('liveCamera.uploadingVideo') : t('liveCamera.chooseVideoFile')}
                                            </span>
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="video/*"
                                                disabled={uploading || status.running}
                                                onChange={handleFileUpload}
                                                className="hidden"
                                            />
                                        </label>
                                        <span className="text-[10px] text-slate-400 mt-2">{t('liveCamera.selectVideo')}</span>
                                    </div>

                                    {/* Existing presets */}
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                            {t('liveCamera.selectVideo')}
                                        </label>
                                        <select
                                            disabled={status.running || loading}
                                            value={selectedVideoPath}
                                            onChange={(e) => setSelectedVideoPath(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 text-slate-900 font-mono py-2.5 px-3 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none text-xs"
                                        >
                                            {availableVideos.length > 0 ? (
                                                <>
                                                    {!availableVideos.some(v => v.path === selectedVideoPath) && selectedVideoPath && (
                                                        <option value={selectedVideoPath}>
                                                            {selectedVideoPath} (Active Video)
                                                        </option>
                                                    )}
                                                    {availableVideos.map((v) => (
                                                        <option key={v.path} value={v.path}>
                                                            {v.name} ({v.size_mb} MB)
                                                        </option>
                                                    ))}
                                                </>
                                            ) : (
                                                <>
                                                    <option value="videos/test2.mp4">test2.mp4 (Sample)</option>
                                                    <option value="videos/test1.mp4">test1.mp4 (Sample)</option>
                                                </>
                                            )}
                                        </select>

                                        <div className="pt-1">
                                            {!status.running ? (
                                                <button
                                                    onClick={() => handleStart()}
                                                    disabled={loading}
                                                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center transition shadow-xs shadow-blue-500/20 disabled:opacity-50"
                                                >
                                                    <Play className="w-3.5 h-3.5 mr-1.5 fill-white" /> {loading ? t('liveCamera.starting') : t('liveCamera.startMonitoring')}
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={handleStop}
                                                    disabled={loading}
                                                    className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center transition shadow-xs shadow-rose-500/20 disabled:opacity-50"
                                                >
                                                    <Square className="w-3.5 h-3.5 mr-1.5" /> {loading ? t('liveCamera.stopping') : t('liveCamera.stopMonitoring')}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Stream Video Player Plate */}
                    <div className="bg-slate-950 aspect-video rounded-3xl overflow-hidden shadow-xl border border-slate-800 relative flex items-center justify-center group">
                        {status.running && status.connected ? (
                            <>
                                <img
                                    key={streamKey}
                                    src={`http://127.0.0.1:8000/api/v1/live-camera/stream?t=${streamKey}`}
                                    alt="Live AI Inference Stream"
                                    className="w-full h-full object-contain"
                                    onError={() => {
                                        setStreamError(true);
                                        clearTimeout(streamRetryRef.current);
                                        streamRetryRef.current = setTimeout(() => {
                                            setStreamKey(Date.now());
                                            setStreamError(false);
                                        }, 1500);
                                    }}
                                    onLoad={() => {
                                        setStreamError(false);
                                    }}
                                />

                                {streamError && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 text-white z-10 backdrop-blur-xs">
                                        <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mb-2" />
                                        <p className="font-bold tracking-wider uppercase text-slate-200 text-xs">{t('liveCamera.streamLoadError')}</p>
                                    </div>
                                )}

                                {/* Top Overlay Badge */}
                                <div className="absolute top-4 left-4 z-20 flex items-center space-x-2">
                                    <span className="flex items-center space-x-1.5 px-3 py-1 bg-black/80 backdrop-blur-md text-white text-[11px] font-mono font-bold rounded-lg border border-neutral-700 shadow-md">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                        <span>AI STREAM // ACTIVE</span>
                                    </span>
                                    {status.sleep_state === 'SLEEPING' ? (
                                        <span className="flex items-center space-x-1.5 px-3 py-1 bg-black/90 backdrop-blur-md text-white text-[11px] font-mono font-bold rounded-lg border border-neutral-700 shadow-md">
                                            <Moon className="w-3.5 h-3.5 text-neutral-300 animate-pulse" />
                                            <span>{t('dashboard.activeSleep').toUpperCase()}: {formatTimer(status.sleep_duration)}</span>
                                        </span>
                                    ) : (
                                        <span className="flex items-center space-x-1.5 px-3 py-1 bg-black/90 backdrop-blur-md text-white text-[11px] font-mono font-bold rounded-lg border border-neutral-700 shadow-md">
                                            <Sun className="w-3.5 h-3.5 text-amber-300" />
                                            <span>{t('dashboard.activeAwake').toUpperCase()}: {formatTimer(status.awake_duration)}</span>
                                        </span>
                                    )}
                                </div>
                            </>
                        ) : status.running && !status.connected ? (
                            <div className="text-center text-neutral-400">
                                <Activity className="w-10 h-10 mx-auto mb-2 opacity-50 animate-pulse text-white" />
                                <p className="font-mono font-semibold tracking-wider uppercase text-xs text-neutral-300">{t('common.initializing')}</p>
                            </div>
                        ) : (
                            <div className="text-center text-neutral-500">
                                <VideoOff className="w-10 h-10 mx-auto mb-2 opacity-40 text-neutral-400" />
                                <p className="font-mono font-semibold tracking-wider uppercase text-xs text-neutral-300">{t('liveCamera.feedOffline')}</p>
                                <p className="text-[11px] text-neutral-500 mt-1">{t('liveCamera.feedOfflineDesc')}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Side: Telemetry / Live Sleep & Awake Timing Panel */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-2xs border border-neutral-200 space-y-6">
                        <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
                            <h3 className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-wider flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-neutral-900" />
                                {t('landing.realTimeTelemetry')}
                            </h3>
                            <span className={`px-2.5 py-0.5 text-[10px] font-mono font-bold rounded-full uppercase border ${
                                status.connected ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-neutral-100 text-neutral-500 border-neutral-200'
                            }`}>
                                {status.connected ? `● ${t('liveCamera.connected')}` : `○ ${t('common.statuses.standby').toUpperCase()}`}
                            </span>
                        </div>

                        {/* Monitored / Detected Person */}
                        <div className="p-4 bg-indigo-50/70 rounded-2xl border border-indigo-100/90 flex items-center justify-between shadow-2xs">
                            <div className="flex items-center space-x-3">
                                <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs">
                                    <User className="w-4 h-4" />
                                </div>
                                <div>
                                    <span className="text-[10px] font-mono font-bold text-indigo-500 uppercase tracking-wider block">
                                        {t('liveCamera.detectedResident')}
                                    </span>
                                    <span className="font-bold text-slate-900 text-sm">
                                        {status.detected_person || (status.connected ? t('common.loading') : t('liveCamera.noResidentActive'))}
                                    </span>
                                </div>
                            </div>
                            {status.detected_person_id && (
                                <span className="font-mono text-[10px] font-bold text-indigo-700 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 shadow-2xs">
                                    {status.detected_person_id}
                                </span>
                            )}
                        </div>

                        {/* State & Dual Timing Telemetry Card */}
                        <div className="p-5 rounded-2xl border border-slate-200/90 bg-slate-50/60 space-y-3.5 shadow-2xs">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                    <Activity className="w-3.5 h-3.5 text-blue-600" /> {t('liveCamera.sleepStatus')}
                                </span>
                                <span className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-full uppercase tracking-wider border shadow-2xs ${
                                    status.sleep_state === 'SLEEPING'
                                        ? 'bg-teal-50 text-teal-700 border-teal-200'
                                        : status.sleep_state === 'AWAKE'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}>
                                    {localizedSleepState()}
                                </span>
                            </div>

                            {/* Dual Timers Grid */}
                            <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-200/80">
                                {/* Sleep Timing Box */}
                                <div className={`p-3 rounded-xl border transition shadow-2xs ${
                                    status.sleep_state === 'SLEEPING'
                                        ? 'bg-teal-50 border-teal-300 ring-2 ring-teal-500/20'
                                        : 'bg-white border-slate-200'
                                }`}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-700 flex items-center gap-1">
                                            <Moon className="w-3.5 h-3.5 text-teal-600" /> {t('liveCamera.activeSleepTiming')}
                                        </span>
                                        {status.sleep_state === 'SLEEPING' && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                                        )}
                                    </div>
                                    <div className="font-mono text-xl font-extrabold text-teal-950 tracking-tight">
                                        {formatTimer(status.sleep_duration)}
                                    </div>
                                    <span className="text-[9px] font-mono text-teal-600/80 mt-0.5 block">
                                        {status.sleep_state === 'SLEEPING' ? t('dashboard.activeSleep') : t('dashboard.lastSleep')}
                                    </span>
                                </div>

                                {/* Awake Timing Box */}
                                <div className={`p-3 rounded-xl border transition shadow-2xs ${
                                    status.sleep_state === 'AWAKE' && status.connected
                                        ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-500/20'
                                        : 'bg-white border-slate-200'
                                }`}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
                                            <Sun className="w-3.5 h-3.5 text-amber-600" /> {t('liveCamera.activeAwakeTiming')}
                                        </span>
                                        {status.sleep_state === 'AWAKE' && status.connected && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                        )}
                                    </div>
                                    <div className="font-mono text-xl font-extrabold text-amber-950 tracking-tight">
                                        {formatTimer(status.awake_duration)}
                                    </div>
                                    <span className="text-[9px] font-mono text-amber-600/80 mt-0.5 block">
                                        {t('dashboard.activeAwake')}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Operational Stats Grid */}
                        <div className="space-y-3 text-xs">
                            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
                                <span className="text-slate-500 font-medium">{t('liveCamera.fps')}</span>
                                <span className="font-bold text-slate-900 font-mono">
                                    {status.fps.toFixed(1)} <span className="text-[10px] text-slate-400 font-normal">{t('common.units.fps')}</span>
                                </span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-slate-500 font-medium flex items-center">
                                    <ShieldAlert className="w-4 h-4 mr-1.5 text-slate-600" /> {t('liveCamera.hazardThreat')}
                                </span>
                                <span className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg uppercase border shadow-2xs ${
                                    status.safety_alert !== 'No Alert'
                                        ? 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse'
                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}>
                                    {status.safety_alert}
                                </span>
                            </div>
                        </div>
                    </div>

                    {status.safety_alert !== 'No Alert' && (
                        <div className="bg-gradient-to-r from-rose-600 to-rose-700 text-white p-5 rounded-2xl border border-rose-500 shadow-lg animate-pulse">
                            <div className="flex items-start gap-4">
                                <ShieldAlert className="w-7 h-7 flex-shrink-0 text-white" />
                                <div>
                                    <h4 className="font-mono font-bold uppercase tracking-wider text-xs mb-1 text-white">Hazard Alert Triggered</h4>
                                    <p className="text-rose-100 text-xs leading-relaxed">
                                        {status.safety_alert}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default LiveCamera;
