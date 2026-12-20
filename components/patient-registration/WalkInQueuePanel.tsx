import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, RefreshCw, UserCheck, XCircle, QrCode } from 'lucide-react';
import {
    admitWalkInQueueEntry,
    dismissWalkInQueueEntry,
    getTodayWalkInQueue,
    type WalkInQueueEntry,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';

export const WalkInQueuePanel: React.FC = () => {
    const navigate = useNavigate();
    const { addNotification } = useNotifications();
    const [entries, setEntries] = useState<WalkInQueueEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [busyId, setBusyId] = useState<number | null>(null);

    const loadQueue = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const data = await getTodayWalkInQueue();
            setEntries(Array.isArray(data) ? data : []);
        } catch {
            // Silent on background poll
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadQueue(false);
        const timer = setInterval(() => void loadQueue(true), 12000);
        return () => clearInterval(timer);
    }, [loadQueue]);

    const handleAdmit = async (entry: WalkInQueueEntry) => {
        setBusyId(entry.id);
        try {
            const res = await admitWalkInQueueEntry(entry.id);
            setEntries((prev) =>
                prev.map((item) => (item.id === entry.id ? res.queueEntry : item))
            );
            addNotification(
                entry.status === 'IN_PROGRESS'
                    ? `Resuming ${entry.tokenNumber} (${entry.firstName})`
                    : `Admitted ${entry.tokenNumber} (${entry.firstName})`,
                'success'
            );
            navigate('/encounter', { state: { patient: res.patient, queueEntryId: entry.id } });
        } catch (err: any) {
            addNotification(err?.message || 'Failed to admit queue entry', 'error');
        } finally {
            setBusyId(null);
        }
    };

    const handleDismiss = async (entry: WalkInQueueEntry) => {
        setBusyId(entry.id);
        try {
            await dismissWalkInQueueEntry(entry.id);
            setEntries((prev) => prev.filter((item) => item.id !== entry.id));
            addNotification(`Dismissed ${entry.tokenNumber}`, 'info');
        } catch (err: any) {
            addNotification(err?.message || 'Failed to dismiss queue entry', 'error');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-cyan-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-cyan-50/70 border-b border-cyan-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <QrCode className="w-5 h-5 text-cyan-700" />
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                            QR Walk-In Queue
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-cyan-600 text-white">
                                {entries.length}
                            </span>
                        </h3>
                        <p className="text-xs text-slate-500">
                            Patients checked in via reception QR banner (auto-refreshes)
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => void loadQueue(false)}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-cyan-700 hover:bg-cyan-100 transition-colors"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>

            {entries.length === 0 ? (
                <div className="px-5 py-6 text-center text-xs text-slate-500">
                    No patients waiting in the QR walk-in queue right now.
                </div>
            ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {entries.map((entry) => (
                        <div
                            key={entry.id}
                            className="px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50"
                        >
                            <div className="flex items-center gap-3">
                                <span className="px-2.5 py-1 rounded-lg bg-cyan-100 text-cyan-900 font-extrabold text-sm">
                                    {entry.tokenNumber}
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                                        <span>
                                            {entry.firstName} {entry.lastName || ''}
                                        </span>
                                        <span className="text-xs font-normal text-slate-500 capitalize">
                                            ({entry.gender}
                                            {entry.ageYears != null ? `, ${entry.ageYears}y` : ''})
                                        </span>
                                        {entry.status === 'IN_PROGRESS' && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                                In Progress
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-xs text-slate-500 flex items-center gap-2">
                                        <span>{entry.contactPhone}</span>
                                        <span>•</span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {new Date(entry.createdAt).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    disabled={busyId === entry.id}
                                    onClick={() => void handleAdmit(entry)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-semibold disabled:opacity-60 ${
                                        entry.status === 'IN_PROGRESS'
                                            ? 'bg-amber-600 hover:bg-amber-700'
                                            : 'bg-emerald-600 hover:bg-emerald-700'
                                    }`}
                                >
                                    <UserCheck className="w-3.5 h-3.5" />
                                    {entry.status === 'IN_PROGRESS' ? 'Resume Encounter' : 'Admit & Create Bill'}
                                </button>
                                <button
                                    type="button"
                                    disabled={busyId === entry.id}
                                    onClick={() => void handleDismiss(entry)}
                                    title="Dismiss"
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                                >
                                    <XCircle className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default WalkInQueuePanel;
