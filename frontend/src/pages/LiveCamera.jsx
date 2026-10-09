import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Play, Square, VideoOff, Activity, ShieldAlert, Moon, ActivitySquare } from 'lucide-react';

const LiveCamera = () => {
    const [url, setUrl] = useState('http://192.168.1.105:8080/video');
    const [status, setStatus] = useState({ running: false, fps: 0, connected: false, sleep_state: 'UNKNOWN', safety_alert: 'No Alert' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Poll status endpoint if we are running
    useEffect(() => {
        let intervalId;
        if (status.running) {
            intervalId = setInterval(async () => {
                try {
                    const res = await axios.get('http://127.0.0.1:8000/api/v1/live-camera/status');
                    setStatus(res.data);
                } catch (err) {
                    console.error('Status poll failed', err);
                    setStatus(prev => ({ ...prev, connected: false, fps: 0 }));
                }
            }, 2000);
        }
        return () => clearInterval(intervalId);
    }, [status.running]);

    const handleStart = async () => {
        setLoading(true);
        setError(null);
        try {
            await axios.post('http://127.0.0.1:8000/api/v1/live-camera/start', { url });
            // Instantly poll once to update state
            const res = await axios.get('http://127.0.0.1:8000/api/v1/live-camera/status');
            setStatus(res.data);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to start live camera endpoint.');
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
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to stop live camera properly.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center">
                        <ActivitySquare className="w-6 h-6 mr-2 text-indigo-600" />
                        Live Camera Demo
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">Directly monitor an Android MJPEG AI sequence pipeline. Note: This is an abstract technology demonstration tool and is not clinical-grade.</p>
                </div>
            </div>

            {error && (
                <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-xl">
                    <p className="text-sm text-rose-700 font-medium">{error}</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Side: Video & Setup */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                            <VideoOff className="w-5 h-5 mr-2 text-slate-400" />
                            Stream Setup
                        </h2>
                        <div className="flex gap-4 items-end">
                            <div className="flex-1">
                                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Android Camera URL</label>
                                <input
                                    disabled={status.running || loading}
                                    type="text"
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 py-2.5 px-4 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm disabled:opacity-50"
                                />
                            </div>
                            <div className="flex gap-2">
                                {!status.running ? (
                                    <button
                                        onClick={handleStart}
                                        disabled={loading}
                                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm flex items-center transition disabled:opacity-50"
                                    >
                                        <Play className="w-4 h-4 mr-2" /> Start
                                    </button>
                                ) : (
                                    <button
                                        onClick={handleStop}
                                        disabled={loading}
                                        className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-medium text-sm flex items-center transition disabled:opacity-50"
                                    >
                                        <Square className="w-4 h-4 mr-2" /> Stop
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-black aspect-video rounded-2xl overflow-hidden shadow-lg border border-slate-800 relative flex items-center justify-center">
                        {status.running && status.connected ? (
                            <img
                                src="http://127.0.0.1:8000/api/v1/live-camera/stream"
                                alt="Camera MJPEG Stream Proxy"
                                className="w-full h-full object-contain"
                                onError={(e) => { e.target.style.display = 'none'; document.getElementById('camera-offline').style.display = 'flex'; }}
                            />
                        ) : status.running && !status.connected ? (
                            <div className="text-center text-slate-400">
                                <Activity className="w-12 h-12 mx-auto mb-2 opacity-50 animate-pulse" />
                                <p className="font-semibold tracking-widest uppercase">Connecting to Stream...</p>
                            </div>
                        ) : (
                            <div className="text-center text-slate-600">
                                <VideoOff className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                <p className="font-semibold tracking-widest uppercase">Camera Offline</p>
                            </div>
                        )}
                        {/* Fallback Offline Plate */}
                        <div id="camera-offline" style={{ display: 'none' }} className="absolute inset-0 flex-col items-center justify-center bg-black/80 text-white z-10">
                            <VideoOff className="w-12 h-12 mx-auto mb-2 text-rose-500 opacity-80" />
                            <p className="font-bold tracking-widest uppercase text-rose-400">Stream Connection Dead</p>
                        </div>
                    </div>
                </div>

                {/* Right Side: Telemetry / Status */}
                <div className="space-y-6">
                    <div className="bg-white p-5 py-6 rounded-2xl shadow-sm border border-slate-200">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-5">Live Telemetry</h3>
                        <div className="space-y-5">

                            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                <span className="text-slate-600 font-medium flex items-center">
                                    <Activity className="w-4 h-4 mr-2 text-teal-600" /> Connection
                                </span>
                                <span className={`px-2.5 py-1 text-xs font-bold rounded-lg uppercase ${status.connected ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-500'}`}>
                                    {status.connected ? 'Online' : 'Offline'}
                                </span>
                            </div>

                            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                <span className="text-slate-600 font-medium">FPS Pipeline</span>
                                <span className="font-extrabold text-slate-800 text-lg">
                                    {status.fps.toFixed(1)} <span className="text-xs text-slate-400 font-normal">f/s</span>
                                </span>
                            </div>

                            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                <span className="text-slate-600 font-medium flex items-center">
                                    <Moon className="w-4 h-4 mr-2 text-indigo-600" /> Sleep Profile
                                </span>
                                <span className={`px-2.5 py-1 text-xs font-bold rounded-lg uppercase ${status.sleep_state === 'SLEEPING' ? 'bg-indigo-100 text-indigo-700' : status.sleep_state === 'AWAKE' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                                    {status.sleep_state}
                                </span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-slate-600 font-medium flex items-center">
                                    <ShieldAlert className="w-4 h-4 mr-2 text-rose-600" /> Safety Status
                                </span>
                                <span className={`px-2.5 py-1 text-xs font-bold rounded-lg uppercase ${status.safety_alert !== 'No Alert' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                    {status.safety_alert}
                                </span>
                            </div>

                        </div>
                    </div>
                    {status.safety_alert !== 'No Alert' && (
                        <div className="bg-rose-600 text-white p-5 rounded-2xl shadow-lg shadow-rose-900/20 animate-pulse">
                            <div className="flex items-start gap-4">
                                <ShieldAlert className="w-8 h-8 flex-shrink-0" />
                                <div>
                                    <h4 className="font-bold uppercase tracking-wider text-sm mb-1">Critical Hazard Detected</h4>
                                    <p className="text-rose-100 text-sm leading-tight">YOLO subsystem confirms {status.safety_alert}. Dispatch processing triggered seamlessly.</p>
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
