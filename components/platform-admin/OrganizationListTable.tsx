import React, { useState } from 'react';
import {
    Building2,
    ChevronDown,
    ChevronRight,
    CreditCard,
    Eye,
    GitBranch,
    UserCheck,
    AlertTriangle,
} from 'lucide-react';
import {
    listSatelliteBranches,
    PlatformOrganizationSummary,
} from '../../services/platformAdminApi';

interface OrganizationListTableProps {
    organizations: PlatformOrganizationSummary[];
    loading: boolean;
    onOpenSubscription: (org: PlatformOrganizationSummary) => void;
    onOpenDetails: (org: PlatformOrganizationSummary) => void;
}

const formatDate = (iso?: string): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const statusBadgeClass = (org: PlatformOrganizationSummary): string => {
    if (!org.isActive) return 'bg-rose-100 text-rose-800 border-rose-200';
    switch (org.subscriptionStatus) {
        case 'ACTIVE':
            return 'bg-emerald-100 text-emerald-800 border-emerald-200';
        case 'TRIAL':
            return 'bg-sky-100 text-sky-800 border-sky-200';
        case 'EXPIRED':
        case 'PAST_DUE':
            return 'bg-amber-100 text-amber-800 border-amber-200';
        case 'CANCELLED':
            return 'bg-slate-200 text-slate-700 border-slate-300';
        default:
            return 'bg-slate-100 text-slate-600 border-slate-200';
    }
};

export const OrganizationListTable: React.FC<OrganizationListTableProps> = ({
    organizations,
    loading,
    onOpenSubscription,
    onOpenDetails,
}) => {
    const [expandedOrgIds, setExpandedOrgIds] = useState<Record<number, boolean>>({});
    const [branchesByOrg, setBranchesByOrg] = useState<Record<number, PlatformOrganizationSummary[]>>({});
    const [loadingBranches, setLoadingBranches] = useState<Record<number, boolean>>({});

    const toggleExpandBranches = async (orgId: number) => {
        const next = !expandedOrgIds[orgId];
        setExpandedOrgIds((prev) => ({ ...prev, [orgId]: next }));
        if (next && !branchesByOrg[orgId]) {
            setLoadingBranches((prev) => ({ ...prev, [orgId]: true }));
            try {
                const branches = await listSatelliteBranches(orgId);
                setBranchesByOrg((prev) => ({ ...prev, [orgId]: branches }));
            } finally {
                setLoadingBranches((prev) => ({ ...prev, [orgId]: false }));
            }
        }
    };

    if (loading) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                Loading organizations...
            </div>
        );
    }

    if (organizations.length === 0) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                No organizations match your current filters.
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                        <tr>
                            <th className="px-4 py-3 text-left">Organization</th>
                            <th className="px-4 py-3 text-left">Admin Account</th>
                            <th className="px-4 py-3 text-left">Plan &amp; Status</th>
                            <th className="px-4 py-3 text-left">Validity Window</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {organizations.map((org) => {
                            const isExpanded = !!expandedOrgIds[org.id];
                            const validityEnd = org.subscriptionStatus === 'TRIAL'
                                ? org.trialEndDate || org.currentCycleEnd
                                : org.currentCycleEnd;

                            return (
                                <React.Fragment key={org.id}>
                                    <tr
                                        onClick={() => onOpenDetails(org)}
                                        className={`cursor-pointer hover:bg-cyan-50/40 transition-colors ${!org.isActive ? 'bg-rose-50/30' : ''}`}
                                    >
                                        <td className="px-4 py-3.5 align-top">
                                            <div className="flex items-start gap-2.5">
                                                <div className="p-2 rounded-lg bg-cyan-50 text-cyan-700 mt-0.5">
                                                    <Building2 className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-slate-900 flex items-center gap-2">
                                                        <span>{org.organizationName}</span>
                                                        {!org.isActive && (
                                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-100 text-rose-700">
                                                                <AlertTriangle className="w-3 h-3" />
                                                                SUSPENDED
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-slate-500 mt-0.5">
                                                        Code: <span className="font-mono text-slate-700">{org.localIdentifierValue}</span>
                                                        {org.city ? ` • ${org.city}` : ''}
                                                    </div>
                                                    {/* Satellite branches UI deferred from this release
                                                    {org.branchCount > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleExpandBranches(org.id);
                                                            }}
                                                            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:text-cyan-900"
                                                        >
                                                            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                                            <GitBranch className="w-3 h-3" />
                                                            {org.branchCount} Satellite {org.branchCount === 1 ? 'Branch' : 'Branches'}
                                                        </button>
                                                    )}
                                                    */}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-4 py-3.5 align-top">
                                            {org.adminUsername ? (
                                                <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                                                    <UserCheck className="w-4 h-4 text-teal-600" />
                                                    <span>{org.adminUsername}</span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400 italic">No admin user</span>
                                            )}
                                            {org.contactPhone && (
                                                <div className="text-xs text-slate-500 mt-0.5">{org.contactPhone}</div>
                                            )}
                                        </td>

                                        <td className="px-4 py-3.5 align-top">
                                            <div className="flex flex-col gap-1 items-start">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeClass(org)}`}>
                                                    {org.isActive ? org.subscriptionStatus : 'SUSPENDED'}
                                                </span>
                                                <span className="text-xs text-slate-600 font-medium">
                                                    {org.planName || 'No Plan Assigned'}
                                                </span>
                                                {org.paymentMethod && (
                                                    <span className="text-[11px] text-slate-400 uppercase">
                                                        via {org.paymentMethod}
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        <td className="px-4 py-3.5 align-top text-xs text-slate-600">
                                            <div>Start: <span className="font-medium text-slate-800">{formatDate(org.currentCycleStart)}</span></div>
                                            <div className="mt-0.5">Valid Till: <span className="font-semibold text-slate-900">{formatDate(validityEnd)}</span></div>
                                        </td>

                                        <td className="px-4 py-3.5 align-top text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onOpenSubscription(org);
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 transition-colors"
                                                >
                                                    <CreditCard className="w-3.5 h-3.5" />
                                                    {org.subscriptionId ? 'Renew / Extend' : 'Add Sub'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onOpenDetails(org);
                                                    }}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    Manage
                                                </button>
                                            </div>
                                        </td>
                                    </tr>

                                    {/* Satellite branches expanded row deferred from this release
                                    {isExpanded && (
                                        <tr className="bg-slate-50/80">
                                            <td colSpan={5} className="px-8 py-3">
                                                {loadingBranches[org.id] ? (
                                                    <div className="text-xs text-slate-500">Loading satellite branches...</div>
                                                ) : (branchesByOrg[org.id] || []).length === 0 ? (
                                                    <div className="text-xs text-slate-500">No satellite branches found.</div>
                                                ) : (
                                                    <div className="space-y-1.5">
                                                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                                            Satellite Branches (Covered under parent subscription)
                                                        </div>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                            {(branchesByOrg[org.id] || []).map((branch) => (
                                                                <div key={branch.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs">
                                                                    <div>
                                                                        <span className="font-semibold text-slate-800">{branch.organizationName}</span>
                                                                        <span className="ml-2 font-mono text-slate-500">({branch.localIdentifierValue})</span>
                                                                    </div>
                                                                    <span className="text-slate-500">{branch.city || '—'}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    )}
                                    */}
                                </React.Fragment>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
