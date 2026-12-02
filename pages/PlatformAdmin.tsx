import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Plus, RefreshCw, Search, Shield } from 'lucide-react';
import {
    getSubscriptionPlans,
    listPlatformOrganizations,
    PlatformOrganizationSummary,
    SubscriptionPlanOption,
} from '../services/platformAdminApi';
import {
    ManualSubscriptionModal,
    OnboardOrganizationModal,
    OrganizationListTable,
    OrganizationWorkspace,
} from '../components/platform-admin';

const PlatformAdmin: React.FC = () => {
    const [organizations, setOrganizations] = useState<PlatformOrganizationSummary[]>([]);
    const [plans, setPlans] = useState<SubscriptionPlanOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const [showOnboardModal, setShowOnboardModal] = useState(false);
    const [subscriptionOrg, setSubscriptionOrg] = useState<PlatformOrganizationSummary | null>(null);
    const [selectedOrg, setSelectedOrg] = useState<PlatformOrganizationSummary | null>(null);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [orgsData, plansData] = await Promise.all([
                listPlatformOrganizations(search, statusFilter),
                getSubscriptionPlans(),
            ]);
            setOrganizations(orgsData);
            setPlans(plansData);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load platform organizations');
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const stats = useMemo(() => {
        const total = organizations.length;
        const active = organizations.filter((o) => o.isActive && o.subscriptionStatus === 'ACTIVE').length;
        const trial = organizations.filter((o) => o.isActive && o.subscriptionStatus === 'TRIAL').length;
        const expiredOrSuspended = organizations.filter(
            (o) => !o.isActive || o.subscriptionStatus === 'EXPIRED' || o.subscriptionStatus === 'NONE'
        ).length;
        return { total, active, trial, expiredOrSuspended };
    }, [organizations]);

    const handleOrgUpdated = (updated: PlatformOrganizationSummary) => {
        setOrganizations((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        if (selectedOrg?.id === updated.id) {
            setSelectedOrg(updated);
        }
    };

    if (selectedOrg) {
        return (
            <>
                <OrganizationWorkspace
                    organization={selectedOrg}
                    onBack={() => setSelectedOrg(null)}
                    onUpdated={handleOrgUpdated}
                    onOpenSubscriptionModal={() => setSubscriptionOrg(selectedOrg)}
                />
                <ManualSubscriptionModal
                    organization={subscriptionOrg}
                    plans={plans}
                    onClose={() => setSubscriptionOrg(null)}
                    onSuccess={(updated) => {
                        handleOrgUpdated(updated);
                        setSubscriptionOrg(null);
                    }}
                />
            </>
        );
    }

    return (
        <div className="space-y-5 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-600 to-teal-700 text-white shadow-xs">
                        <Shield className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">Platform Admin — Organizations</h1>
                        <p className="text-xs text-slate-500">
                            Tap any organization row to manage its users, branches, profile, and manual subscriptions
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={loadData}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Refresh
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowOnboardModal(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 shadow-xs"
                    >
                        <Plus className="w-4 h-4" />
                        Onboard Organization
                    </button>
                </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        Total Organizations
                    </div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-emerald-600 font-medium">Active Paid</div>
                    <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.active}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-sky-600 font-medium">On Trial</div>
                    <div className="text-2xl font-bold text-sky-700 mt-1">{stats.trial}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-amber-600 font-medium">Expired / None / Suspended</div>
                    <div className="text-2xl font-bold text-amber-700 mt-1">{stats.expiredOrSuspended}</div>
                </div>
            </div>

            {/* Search & Filters */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by lab name, code, city, phone, or admin username..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="TRIAL">Trial</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="NONE">No Subscription</option>
                    <option value="SUSPENDED">Suspended</option>
                </select>
            </div>

            {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {error}
                </div>
            )}

            <OrganizationListTable
                organizations={organizations}
                loading={loading}
                onOpenSubscription={setSubscriptionOrg}
                onOpenDetails={setSelectedOrg}
            />

            <OnboardOrganizationModal
                isOpen={showOnboardModal}
                plans={plans}
                onClose={() => setShowOnboardModal(false)}
                onSuccess={(created) => setOrganizations((prev) => [created, ...prev])}
            />

            <ManualSubscriptionModal
                organization={subscriptionOrg}
                plans={plans}
                onClose={() => setSubscriptionOrg(null)}
                onSuccess={(updated) => {
                    handleOrgUpdated(updated);
                    setSubscriptionOrg(null);
                }}
            />
        </div>
    );
};

export default PlatformAdmin;
