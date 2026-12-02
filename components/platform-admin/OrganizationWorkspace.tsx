import React, { useState } from 'react';
import { ArrowLeft, Building2, CreditCard, Receipt, Users } from 'lucide-react';
import { PlatformOrganizationSummary } from '../../services/platformAdminApi';
import { OrgUsersTab } from './OrgUsersTab';
import { OrgProfileTab } from './OrgProfileTab';
import { OrgPaymentsTab } from './OrgPaymentsTab';

interface OrganizationWorkspaceProps {
    organization: PlatformOrganizationSummary;
    onBack: () => void;
    onUpdated: (updated: PlatformOrganizationSummary) => void;
    onOpenSubscriptionModal: () => void;
}

type WorkspaceTab = 'users' | 'profile' | 'payments';

export const OrganizationWorkspace: React.FC<OrganizationWorkspaceProps> = ({
    organization,
    onBack,
    onUpdated,
    onOpenSubscriptionModal,
}) => {
    const [activeTab, setActiveTab] = useState<WorkspaceTab>('users');

    return (
        <div className="space-y-5 max-w-7xl mx-auto">
            {/* Top Bar with Back Button */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Organizations
                    </button>
                    <div className="h-6 w-px bg-slate-200 hidden sm:block" />
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-bold text-slate-900">{organization.organizationName}</h1>
                            <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                    !organization.isActive
                                        ? 'bg-rose-100 text-rose-800 border-rose-200'
                                        : organization.subscriptionStatus === 'ACTIVE'
                                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                            >
                                {organization.isActive ? organization.subscriptionStatus : 'SUSPENDED'}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono">
                            {organization.localIdentifierValue}
                            {organization.city ? ` • ${organization.city}` : ''}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onOpenSubscriptionModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700"
                >
                    <CreditCard className="w-4 h-4" />
                    {organization.subscriptionId ? 'Renew / Extend Sub' : 'Add Sub'}
                </button>
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center gap-1 bg-white rounded-xl border border-slate-200 p-1.5 w-fit">
                <button
                    type="button"
                    onClick={() => setActiveTab('users')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        activeTab === 'users'
                            ? 'bg-cyan-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Users className="w-3.5 h-3.5" />
                    Users (Org &amp; Branches)
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        activeTab === 'profile'
                            ? 'bg-cyan-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Building2 className="w-3.5 h-3.5" />
                    Profile, Branches &amp; Status
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('payments')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        activeTab === 'payments'
                            ? 'bg-cyan-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Receipt className="w-3.5 h-3.5" />
                    Subscription &amp; Payments
                </button>
            </div>

            {activeTab === 'users' && <OrgUsersTab organization={organization} />}
            {activeTab === 'profile' && <OrgProfileTab organization={organization} onUpdated={onUpdated} />}
            {activeTab === 'payments' && (
                <OrgPaymentsTab
                    organization={organization}
                    onOpenSubscriptionModal={onOpenSubscriptionModal}
                />
            )}
        </div>
    );
};
