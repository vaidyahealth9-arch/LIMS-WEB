import React from 'react';
import { Link } from 'react-router-dom';
import {
    UserPlus,
    Users,
    Receipt,
    FlaskConical,
    RefreshCw,
    Download,
} from 'lucide-react';
import { canAccessPathForRoles } from '../../services/roleAccess';
import type { DashboardTimescale } from '../../types';

interface DashboardHeaderProps {
    username?: string;
    organizationName?: string;
    roles: string[];
    selectedTimescale: DashboardTimescale;
    onTimescaleChange: (days: DashboardTimescale) => void;
    onRefresh: () => void;
    onExportCsv: () => void;
    isLoading: boolean;
    hasData: boolean;
}

const TIMEFRAME_OPTIONS: { label: string; value: DashboardTimescale }[] = [
    { label: 'Today', value: 1 },
    { label: '7D', value: 7 },
    { label: '30D', value: 30 },
    { label: '90D', value: 90 },
];

const QUICK_ACTIONS = [
    { label: 'Register Patient', to: '/register-patient', icon: UserPlus, primary: true },
    { label: 'Patient Encounter', to: '/patient-list', icon: Users, primary: false },
    { label: 'Entry & Verify', to: '/entry-verify', icon: FlaskConical, primary: false },
    { label: 'Bills', to: '/billing', icon: Receipt, primary: false },
];

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
    username,
    organizationName,
    roles,
    selectedTimescale,
    onTimescaleChange,
    onRefresh,
    onExportCsv,
    isLoading,
    hasData,
}) => {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
    const todayLabel = new Date().toLocaleDateString('en-IN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const visibleActions = QUICK_ACTIONS.filter((action) => canAccessPathForRoles(action.to, roles));

    return (
        <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                            {greeting}{username ? `, ${username}` : ''}
                        </h1>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            System Live
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                        {todayLabel}
                        {organizationName ? (
                            <>
                                {' · '}
                                <span className="font-semibold text-cyan-700">{organizationName}</span>
                            </>
                        ) : null}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div
                        className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200"
                        role="group"
                        aria-label="Dashboard timeframe"
                    >
                        {TIMEFRAME_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => onTimescaleChange(opt.value)}
                                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                                    selectedTimescale === opt.value
                                        ? 'bg-white text-cyan-700 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={onExportCsv}
                        disabled={!hasData || isLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 shadow-sm transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Export CSV</span>
                    </button>

                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 shadow-sm transition-colors"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                </div>
            </div>

            {visibleActions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {visibleActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <Link
                                key={action.to}
                                to={action.to}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all shadow-sm ${
                                    action.primary
                                        ? 'bg-cyan-600 text-white hover:bg-cyan-700'
                                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {action.label}
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
