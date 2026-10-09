import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShieldAlert, Search, Filter, Camera, Clock, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';

const SafetyAlerts = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Filters
    const [filterType, setFilterType] = useState('ALL');
    const [filterCamera, setFilterCamera] = useState('ALL');
    const [filterStatus, setFilterStatus] = useState('ALL');

    // For resolving locally (if your backend supports it, otherwise visual only)
    const [resolvedIds, setResolvedIds] = useState(new Set());

    // API Call - Adjust baseURL if necessary based on your setup. Standard assumed mapping from Vite/React frontend to SpringBoot
    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await axios.get('http://localhost:8087/api/v1/safety/events');
                setEvents(response.data);
            } catch (err) {
                console.error("Failed to fetch safety events:", err);
                setError("Could not load safety events. The backend service may be offline.");
            } finally {
                setLoading(false);
            }
        };
        fetchEvents();
    }, []);

    const handleResolve = (id) => {
        // Optimistic UI update - track resolved status locally if backend API doesn't support changing it yet 
        // Usually you'd do: await axios.put(`/api/v1/safety/events/${id}/status`, { status: "RESOLVED" }) 
        setResolvedIds(prev => new Set(prev).add(id));
    };

    const getFilteredEvents = () => {
        return events
            .filter(event => (filterType === 'ALL' || event.eventType === filterType))
            .filter(event => (filterCamera === 'ALL' || event.cameraId.toString() === filterCamera))
            .filter(event => {
                if (filterStatus === 'ALL') return true;
                const isResolved = resolvedIds.has(event.id) || event.status === 'RESOLVED';
                return filterStatus === 'RESOLVED' ? isResolved : !isResolved;
            })
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    };

    const filteredEvents = getFilteredEvents();

    // Unique items for filter dropdowns
    const uniqueCameras = [...new Set(events.map(e => e.cameraId))];
    const uniqueTypes = [...new Set(events.map(e => e.eventType))];

    return (
        <div className="space-y-6">
            {/* Header section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center">
                        <ShieldAlert className="w-6 h-6 mr-2 text-rose-600" />
                        Safety Alerts
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">Weapon detection security events and monitoring.</p>
                </div>
            </div>

            {/* Filters section */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-end">

                <div className="flex-1 w-full flex flex-col md:flex-row gap-4">
                    <div className="w-full">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Event Type</label>
                        <div className="relative">
                            <select
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value)}
                                className="w-full appearance-none bg-slate-50 border border-slate-300 text-slate-700 py-2.5 px-4 pr-8 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm"
                            >
                                <option value="ALL">All Types</option>
                                {uniqueTypes.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                            <Filter className="absolute right-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    <div className="w-full">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Camera</label>
                        <div className="relative">
                            <select
                                value={filterCamera}
                                onChange={(e) => setFilterCamera(e.target.value)}
                                className="w-full appearance-none bg-slate-50 border border-slate-300 text-slate-700 py-2.5 px-4 pr-8 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm"
                            >
                                <option value="ALL">All Cameras</option>
                                {uniqueCameras.map(cam => <option key={cam} value={cam.toString()}>Camera {cam}</option>)}
                            </select>
                            <Camera className="absolute right-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    <div className="w-full">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Status</label>
                        <div className="relative">
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="w-full appearance-none bg-slate-50 border border-slate-300 text-slate-700 py-2.5 px-4 pr-8 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm"
                            >
                                <option value="ALL">All Statuses</option>
                                <option value="ACTIVE">Unresolved (Active)</option>
                                <option value="RESOLVED">Resolved</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {loading && <div className="text-center py-12 text-slate-500">Loading safety event database...</div>}

            {error && (
                <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-xl">
                    <div className="flex">
                        <AlertCircle className="h-5 w-5 text-rose-500" />
                        <p className="ml-3 text-sm text-rose-700">{error}</p>
                    </div>
                </div>
            )}

            {/* Events Grid */}
            {!loading && !error && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredEvents.length === 0 ? (
                        <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-slate-300 text-slate-500">
                            No matching safety alerts found.
                        </div>
                    ) : (
                        filteredEvents.map(event => {
                            const objCapitalized = (event.objectType || "Unknown").charAt(0).toUpperCase() + (event.objectType || "Unknown").slice(1);
                            const confPct = Math.round((event.confidence || 0) * 100);
                            const isResolved = resolvedIds.has(event.id) || event.status === 'RESOLVED';

                            return (
                                <div key={event.id} className={`rounded-2xl border flex flex-col overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow
                       ${isResolved ? 'border-slate-200' : 'border-rose-200'}`}
                                >
                                    <div className={`px-5 py-4 border-b flex justify-between items-center ${isResolved ? 'bg-slate-50' : 'bg-rose-50'}`}>
                                        <div className="flex items-center space-x-2">
                                            {isResolved ?
                                                <CheckCircle className="w-5 h-5 text-slate-400" /> :
                                                <AlertTriangle className="w-5 h-5 text-rose-600 animate-pulse" />
                                            }
                                            <h3 className={`font-bold ${isResolved ? 'text-slate-600' : 'text-rose-700'}`}>
                                                {event.eventType.replace('_', ' ')}
                                            </h3>
                                        </div>
                                        {isResolved ? (
                                            <span className="text-xs font-bold px-2.5 py-1 uppercase bg-slate-200 text-slate-600 rounded-full">Resolved</span>
                                        ) : (
                                            <span className="text-xs font-bold px-2.5 py-1 py-1 uppercase bg-rose-600 text-white rounded-full">Active</span>
                                        )}
                                    </div>

                                    <div className="p-5 flex-1 flex flex-col space-y-4">
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-medium text-slate-500">Object Type</span>
                                            <span className="font-bold text-slate-800">{objCapitalized}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-medium text-slate-500">Confidence</span>
                                            <span className={`font-bold px-2 py-0.5 rounded ${confPct >= 80 ? 'bg-rose-100 text-rose-700' : 'bg-orange-100 text-orange-700'}`}>
                                                {confPct}%
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-medium text-slate-500">Camera</span>
                                            <span className="font-bold text-slate-800 flex items-center">
                                                <Camera className="w-4 h-4 mr-1 text-slate-400" />
                                                CAM-{event.cameraId}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-medium text-slate-500">Detected At</span>
                                            <span className="font-medium text-slate-600 flex items-center">
                                                <Clock className="w-4 h-4 mr-1 text-slate-400" />
                                                {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>

                                    {!isResolved && (
                                        <div className="p-4 bg-slate-50 border-t border-slate-100 mt-auto">
                                            <button
                                                onClick={() => handleResolve(event.id)}
                                                className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-medium rounded-xl text-sm transition-colors"
                                            >
                                                Mark as Resolved
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

export default SafetyAlerts;
