import React from 'react';
import {
    UserPlus,
    IndianRupee,
    Wallet,
    AlertCircle,
    FlaskConical,
    Clock,
} from 'lucide-react';
import type { DashboardData, DashboardTimescale } from '../../types';
import { formatCurrency } from './dashboardUtils';

interface DashboardKpiGridProps {
    data: DashboardData | null;
    timescale: DashboardTimescale;
    isLoading: boolean;
}

interface KpiCardItem {
    label: string;
    value: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    iconBgClass: string;
    alert?: boolean;
}

export const DashboardKpiGrid: React.FC<DashboardKpiGridProps> = ({ data, timescale, isLoading }) => {
    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="bg-white border border-slate-200 rounded-xl p-5 h-[116px] animate-pulse">
                        <div className="h-3 w-28 bg-slate-200 rounded mb-4" />
                        <div className="h-7 w-24 bg-slate-200 rounded mb-2" />
                        <div className="h-3 w-36 bg-slate-100 rounded" />
                    </div>
                ))}
            </div>
        );
    }

    const totalBilled = Number(data?.totalBilled ?? 0);
    const totalCollected = Number(data?.totalCollected ?? 0);
    const pendingDues = Number(data?.pendingDues ?? 0);
    const efficiency = Number(data?.collectionEfficiencyPct ?? 0);
    const pendingRequests = Number(data?.pendingServiceRequests ?? 0);
    const urgentCount = Number(data?.urgentPendingCount ?? 0);
    const completedToday = Number(data?.completedToday ?? 0);
    const avgTat = Number(data?.averageTat ?? 0);
    const periodLabel = timescale === 1 ? 'Today' : `Last ${timescale}d`;

    const cards: KpiCardItem[] = [
        {
            label: 'New Patients Today',
            value: String(data?.newPatientsToday ?? 0),
            sub: `${data?.totalPatients ?? 0} total registered patients`,
            icon: UserPlus,
            accentClass: 'text-slate-900',
            iconBgClass: 'bg-cyan-50 text-cyan-600',
        },
        {
            label: `Gross Billed (${periodLabel})`,
            value: formatCurrency(totalBilled),
            sub: `Today: ${formatCurrency(data?.revenueToday ?? 0)} · ${data?.invoicesCount ?? 0} bills`,
            icon: IndianRupee,
            accentClass: 'text-slate-900',
            iconBgClass: 'bg-sky-50 text-sky-600',
        },
        {
            label: `Cash Collected (${periodLabel})`,
            value: formatCurrency(totalCollected),
            sub: `${efficiency.toFixed(1)}% collection efficiency · Today: ${formatCurrency(data?.collectedToday ?? 0)}`,
            icon: Wallet,
            accentClass: 'text-emerald-700',
            iconBgClass: 'bg-emerald-50 text-emerald-600',
        },
        {
            label: 'Outstanding Dues',
            value: formatCurrency(pendingDues),
            sub: (data?.pendingInvoicesCount ?? 0) > 0
                ? `${data?.pendingInvoicesCount} invoices with pending balance`
                : 'All invoices cleared',
            icon: AlertCircle,
            accentClass: pendingDues > 0 ? 'text-rose-700' : 'text-slate-900',
            iconBgClass: pendingDues > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600',
            alert: pendingDues > 0,
        },
        {
            label: 'Pending Lab Orders',
            value: String(pendingRequests),
            sub: urgentCount > 0
                ? `${urgentCount} STAT/Urgent · ${completedToday} completed today`
                : `${completedToday} completed today`,
            icon: FlaskConical,
            accentClass: urgentCount > 0 ? 'text-amber-700' : 'text-slate-900',
            iconBgClass: urgentCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600',
            alert: urgentCount > 0,
        },
        {
            label: `Average TAT (${periodLabel})`,
            value: `${avgTat.toFixed(1)} hrs`,
            sub: 'Order creation to final observation',
            icon: Clock,
            accentClass: 'text-slate-900',
            iconBgClass: 'bg-violet-50 text-violet-600',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {cards.map((card) => {
                const Icon = card.icon;
                return (
                    <div
                        key={card.label}
                        className={`bg-white rounded-xl p-5 border shadow-sm transition-shadow hover:shadow-md ${
                            card.alert ? 'border-amber-200' : 'border-slate-200'
                        }`}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                {card.label}
                            </p>
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconBgClass}`}>
                                <Icon className="w-4 h-4" />
                            </div>
                        </div>
                        <p className={`text-2xl font-bold font-mono ${card.accentClass}`}>
                            {card.value}
                        </p>
                        <p className="text-xs text-slate-500 mt-1.5 truncate" title={card.sub}>
                            {card.sub}
                        </p>
                    </div>
                );
            })}
        </div>
    );
};
