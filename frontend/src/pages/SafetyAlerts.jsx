import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import PageHeader from '../components/layout/PageHeader';
import { ShieldAlert, Filter, Camera, Clock, CheckCircle, AlertTriangle, AlertCircle, Sparkles } from 'lucide-react';

const SafetyAlerts = () => {
    const { t } = useTranslation();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Filters
    const [filterType, setFilterType] = useState('ALL');
    const [filterCamera, setFilterCamera] = useState('ALL');
    const [filterStatus, setFilterStatus] = useState('ALL');

    // For resolving locally
    const [resolvedIds, setResolvedIds] = useState(new Set());

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await axios.get('http://localhost:8087/api/v1/safety/events');
                setEvents(response.data);
            } catch (err) {
                console.error("Failed to fetch safety events:", err);
                setError(t('common.error'));
            } finally {
                setLoading(false);
            }
        };
        fetchEvents();
    }, [t]);

    const handleResolve = async (id) => {
        try {
            await axios.put(`http://localhost:8087/api/v1/safety/events/${id}/status`, { status: "RESOLVED" });
            setResolvedIds(prev => new Set(prev).add(id));
        } catch (err) {
            console.error("Failed to update status on server:", err);
            setResolvedIds(prev => new Set(prev).add(id));
        }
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

    const uniqueCameras = [...new Set(events.map(e => e.cameraId))];
    const uniqueTypes = [...new Set(events.map(e => e.eventType))];

    const activeCount = events.filter(e => !resolvedIds.has(e.id) && e.status !== 'RESOLVED').length;
    const resolvedCount = events.length - activeCount;

    const getEventLabel = (eventType) => {
        const type = eventType?.toUpperCase() || '';
        if (type.includes('PISTOL') || type.includes('GUN')) return t('safety.eventLabels.pistol');
        if (type.includes('KNIFE')) return t('safety.eventLabels.knife');
        if (type.includes('FALL')) return t('safety.eventLabels.fall');
        if (type.includes('FIGHT')) return t('safety.eventLabels.fight');
        if (type.includes('SHOUT')) return t('safety.eventLabels.shout');
        if (type.includes('UNKNOWN')) return t('safety.eventLabels.unknown');
        return t('safety.eventLabels.default');
    };

    return (
        <div className="space-y-6 font-sans">
            {/* Header section */}
            <PageHeader
                category={t('safety.category')}
                title={t('safety.title')}
                description={t('safety.subtitle')}
            >
                <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-neutral-900 bg-neutral-100 border border-neutral-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-2xs">
                        <span className={`w-1.5 h-1.5 rounded-full ${activeCount > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`}></span>
                        <span>{t('safety.activeHazards', { count: activeCount })}</span>
                    </span>
                </div>
            </PageHeader>

            {/* Filter toolbar */}
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
                {/* Status Segment Pills */}
                <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl border border-neutral-200/60 self-start md:self-auto">
                    <button
                        onClick={() => setFilterStatus('ALL')}
                        className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition ${
                            filterStatus === 'ALL'
                                ? 'bg-white text-neutral-900 shadow-2xs'
                                : 'text-neutral-500 hover:text-neutral-900'
                        }`}
                    >
                        {t('safety.allStatuses')} ({events.length})
                    </button>
                    <button
                        onClick={() => setFilterStatus('ACTIVE')}
                        className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition ${
                            filterStatus === 'ACTIVE'
                                ? 'bg-black text-white shadow-2xs'
                                : 'text-neutral-500 hover:text-neutral-900'
                        }`}
                    >
                        {t('safety.activeOnly')} ({activeCount})
                    </button>
                    <button
                        onClick={() => setFilterStatus('RESOLVED')}
                        className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition ${
                            filterStatus === 'RESOLVED'
                                ? 'bg-white text-neutral-900 shadow-2xs'
                                : 'text-neutral-500 hover:text-neutral-900'
                        }`}
                    >
                        {t('safety.resolvedOnly')} ({resolvedCount})
                    </button>
                </div>

                {/* Dropdowns */}
                <div className="flex flex-col sm:flex-row items-center gap-2.5">
                    {/* Event Type */}
                    <div className="relative w-full sm:w-auto">
                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            aria-label="Filter by Event Type"
                            className="w-full sm:w-44 appearance-none bg-neutral-50 border border-neutral-200 text-neutral-900 py-2 px-3 pr-8 rounded-xl text-xs font-medium focus:outline-none focus:border-black"
                        >
                            <option value="ALL">{t('safety.allTypes')}</option>
                            {uniqueTypes.map(type => <option key={type} value={type}>{type}</option>)}
                        </select>
                        <Filter className="absolute right-2.5 top-2.5 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
                    </div>

                    {/* Camera */}
                    <div className="relative w-full sm:w-auto">
                        <select
                            value={filterCamera}
                            onChange={(e) => setFilterCamera(e.target.value)}
                            aria-label="Filter by Camera"
                            className="w-full sm:w-40 appearance-none bg-neutral-50 border border-neutral-200 text-neutral-900 py-2 px-3 pr-8 rounded-xl text-xs font-medium focus:outline-none focus:border-black"
                        >
                            <option value="ALL">{t('safety.allCameras')}</option>
                            {uniqueCameras.map(cam => <option key={cam} value={cam.toString()}>{t('navbar.cam')} {cam}</option>)}
                        </select>
                        <Camera className="absolute right-2.5 top-2.5 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
                    </div>
                </div>
            </div>

            {loading && (
                <div className="py-16 text-center text-xs font-mono text-neutral-400 uppercase tracking-wider">
                    {t('common.loading')}
                </div>
            )}

            {error && (
                <div className="bg-neutral-100 border border-neutral-300 p-4 rounded-xl flex items-center justify-between text-neutral-900">
                    <p className="text-xs font-medium flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-neutral-900" />
                        {error}
                    </p>
                </div>
            )}

            {/* Events Grid */}
            {!loading && !error && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredEvents.length === 0 ? (
                        <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-dashed border-neutral-300 text-neutral-400 text-xs font-mono uppercase tracking-wider">
                            {t('safety.noEventsDesc')}
                        </div>
                    ) : (
                        filteredEvents.map(event => {
                            const objCapitalized = (event.objectType || "Hazard").charAt(0).toUpperCase() + (event.objectType || "Hazard").slice(1);
                            const confPct = Math.round((event.confidence || 0) * 100);
                            const isResolved = resolvedIds.has(event.id) || event.status === 'RESOLVED';
                            const label = getEventLabel(event.eventType);

                            return (
                                <div
                                    key={event.id}
                                    className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-2xs hover:border-neutral-400 transition-all flex flex-col justify-between"
                                >
                                    <div>
                                        {/* Card Header */}
                                        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-neutral-100 mb-4">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center flex-shrink-0">
                                                    <ShieldAlert className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-neutral-900 text-xs leading-snug tracking-tight">
                                                        {label}
                                                    </h3>
                                                    <span className="font-mono text-[10px] text-neutral-400 block mt-0.5">
                                                        ID: {event.id ? String(event.id).slice(-8) : 'EVENT'}
                                                    </span>
                                                </div>
                                            </div>

                                            <span className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-full uppercase border flex-shrink-0 ${
                                                isResolved
                                                    ? 'bg-neutral-100 text-neutral-500 border-neutral-200'
                                                    : 'bg-neutral-900 text-white border-neutral-900'
                                            }`}>
                                                {isResolved ? t('safety.resolvedOnly') : `● ${t('safety.activeOnly')}`}
                                            </span>
                                        </div>

                                        {/* Details list */}
                                        <div className="space-y-2.5 text-xs text-neutral-600 mb-5">
                                            <div className="flex justify-between items-center">
                                                <span className="text-neutral-400 font-medium">Target Object</span>
                                                <span className="font-bold text-neutral-900">{objCapitalized}</span>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-neutral-400 font-medium">{t('landing.confidence')}</span>
                                                <span className="font-mono font-bold text-neutral-900 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded text-[11px]">
                                                  {confPct}%
                                                </span>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-neutral-400 font-medium">{t('landing.cameraSource')}</span>
                                                <span className="font-mono font-bold text-neutral-800 flex items-center gap-1">
                                                    <Camera className="w-3.5 h-3.5 text-neutral-400" />
                                                    {t('navbar.cam')}-{event.cameraId}
                                                </span>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-neutral-400 font-medium">Timestamp</span>
                                                <span className="font-mono text-neutral-600 text-[11px] flex items-center gap-1">
                                                    <Clock className="w-3.5 h-3.5 text-neutral-400" />
                                                    {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {!isResolved && (
                                        <button
                                            onClick={() => handleResolve(event.id)}
                                            className="w-full py-2.5 bg-black hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-xs"
                                        >
                                            {t('safety.resolveBtn')}
                                        </button>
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
