import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/AuthContext';
import { useNotifications } from '../../services/NotificationContext';
import { useSubscription } from '../../services/SubscriptionContext';
import {
    CreditCard,
    Check,
    Zap,
    Users,
    BarChart3,
    Shield,
    Clock,
    AlertCircle,
    Star,
    Layers,
    Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface SubscriptionPlan {
    id: number;
    planName: string;
    price: number;
    discountedPrice: number;
    discountPercentage: number;
    trialDays: number;
    description: string;
    isActive: boolean;
    maxUsers: number;
    maxTestsPerMonth: number;
    maxReports: number;
    includesAdvancedAnalytics: boolean;
    includesCustomBranding: boolean;
    includesApiAccess: boolean;
    includesPrioritySupport: boolean;
    billingMonths?: number;
}

export const SubscriptionSettingsTab: React.FC = () => {
    const { user } = useAuth();
    const { addNotification } = useNotifications();
    const { subscription, reloadSubscription } = useSubscription();
    const navigate = useNavigate();

    const [plans, setPlans] = useState<SubscriptionPlan[]>([
        {
            id: 1,
            planName: 'Monthly',
            price: 1000,
            discountedPrice: 1000,
            discountPercentage: 0,
            trialDays: 7,
            description: 'Standard monthly subscription for standalone clinics and labs.',
            isActive: true,
            maxUsers: 5,
            maxTestsPerMonth: 1000,
            maxReports: 1000,
            includesAdvancedAnalytics: false,
            includesCustomBranding: true,
            includesApiAccess: false,
            includesPrioritySupport: false,
            billingMonths: 1,
        },
        {
            id: 2,
            planName: '6 Months',
            price: 6000,
            discountedPrice: 5500,
            discountPercentage: 8,
            trialDays: 7,
            description: 'Half-yearly commitment with satellite collection centres & barcode stickers.',
            isActive: true,
            maxUsers: 15,
            maxTestsPerMonth: 6000,
            maxReports: 6000,
            includesAdvancedAnalytics: true,
            includesCustomBranding: true,
            includesApiAccess: true,
            includesPrioritySupport: true,
            billingMonths: 6,
        },
        {
            id: 3,
            planName: 'Yearly',
            price: 12000,
            discountedPrice: 10000,
            discountPercentage: 17,
            trialDays: 14,
            description: 'Annual diagnostic chain tier. Pay for 10 months and get 2 full months free!',
            isActive: true,
            maxUsers: 50,
            maxTestsPerMonth: 30000,
            maxReports: 30000,
            includesAdvancedAnalytics: true,
            includesCustomBranding: true,
            includesApiAccess: true,
            includesPrioritySupport: true,
            billingMonths: 12,
        },
    ]);

    useEffect(() => {
        // Fetch live plans from backend if available
        fetch('/api/subscriptions/plans', {
            headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (Array.isArray(data) && data.length > 0) {
                    setPlans(data);
                }
            })
            .catch(() => {});
    }, []);

    const getPeriodLabel = (plan: SubscriptionPlan) => {
        if (plan.billingMonths === 1 || plan.planName.toLowerCase() === 'monthly') return 'month';
        if (plan.billingMonths === 6 || plan.planName.toLowerCase().includes('6 month')) return '6 months';
        if (plan.billingMonths === 12 || plan.planName.toLowerCase().includes('year')) return 'year';
        return 'cycle';
    };

    return (
        <div className="space-y-6">
            {/* Current Active Plan Status Banner */}
            <div className="bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
                <div className="absolute right-0 top-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                                ACTIVE SUBSCRIPTION
                            </span>
                            <span className="text-xs text-slate-400">
                                Organization ID: #{user?.organizationId || 1}
                            </span>
                        </div>
                        <h3 className="text-xl font-bold tracking-tight text-white">
                            Vaidya Diagnostics Enterprise Edition
                        </h3>
                        <p className="text-xs text-slate-300 mt-1 max-w-xl">
                            All pre-golive modules unlocked: Multi-centre satellite accessioning, batch transit dispatch manifests, 50×25mm thermal barcode stickers, and consolidated package reporting.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/subscription')}
                            className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all"
                        >
                            Manage Invoices & Billing
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800 text-xs">
                    <div>
                        <span className="text-slate-400 text-[11px] block">License Status</span>
                        <span className="text-emerald-400 font-bold flex items-center gap-1 mt-0.5">
                            <Check className="w-3.5 h-3.5" />
                            Production Active
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 text-[11px] block">Billing Cycle</span>
                        <span className="font-semibold text-white mt-0.5 block">Annual Prepaid</span>
                    </div>
                    <div>
                        <span className="text-slate-400 text-[11px] block">Max Users</span>
                        <span className="font-semibold text-white mt-0.5 block">Unlimited Staff</span>
                    </div>
                    <div>
                        <span className="text-slate-400 text-[11px] block">Central Hub + Satellites</span>
                        <span className="font-semibold text-white mt-0.5 block">Enabled</span>
                    </div>
                </div>
            </div>

            {/* Plans Comparison */}
            <div>
                <div className="mb-4">
                    <h4 className="text-base font-bold text-slate-900">Vaidya LIMS Subscription Tiers</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Transparent pricing tailored for independent clinics, diagnostic hubs, and multi-branch networks.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {plans.map((p) => {
                        const isYearly = p.planName.toLowerCase().includes('year') || p.billingMonths === 12;
                        const isHalfYearly = p.planName.toLowerCase().includes('6 month') || p.billingMonths === 6;

                        return (
                            <div
                                key={p.id}
                                className={`rounded-2xl p-6 transition-all flex flex-col justify-between ${
                                    isYearly
                                        ? 'bg-white border-2 border-amber-400 shadow-md relative'
                                        : isHalfYearly
                                        ? 'bg-white border-2 border-cyan-500 shadow-md relative'
                                        : 'bg-white border border-slate-200/80 shadow-xs'
                                }`}
                            >
                                {isYearly && (
                                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-amber-500 to-yellow-500 text-white tracking-wider uppercase flex items-center gap-1 shadow-xs">
                                        <Sparkles className="w-3 h-3" />
                                        2 Months Free (Best Value)
                                    </span>
                                )}
                                {isHalfYearly && !isYearly && (
                                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold bg-cyan-600 text-white tracking-wider uppercase shadow-xs">
                                        Save ₹500
                                    </span>
                                )}

                                <div className="space-y-4">
                                    <div>
                                        <div className="flex items-center justify-between">
                                            <h5 className="text-base font-bold text-slate-900">{p.planName}</h5>
                                            {isYearly && <span className="text-base">⭐</span>}
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>
                                    </div>

                                    <div className="flex items-baseline gap-2">
                                        <span className="text-3xl font-black text-slate-900">
                                            ₹{p.discountedPrice.toLocaleString()}
                                        </span>
                                        {p.price > p.discountedPrice && (
                                            <span className="text-xs text-slate-400 line-through">
                                                ₹{p.price.toLocaleString()}
                                            </span>
                                        )}
                                        <span className="text-xs text-slate-500 font-medium">/{getPeriodLabel(p)}</span>
                                    </div>

                                    <ul className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                                        <li className="flex items-center gap-2">
                                            <Check className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                                            <span>Staff Accounts: <strong>{p.maxUsers || 'Unlimited'}</strong></span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                                            <span>Monthly Tests: <strong>{p.maxTestsPerMonth ? p.maxTestsPerMonth.toLocaleString() : 'Unlimited'}</strong></span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                                            <span>Branded Letterhead & Footers</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                                            <span>50×25mm Thermal Barcode Stickers</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                                            <span>Test Packages & Bundle Tariffs</span>
                                        </li>
                                        {p.includesApiAccess && (
                                            <li className="flex items-center gap-2">
                                                <Check className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                                                <span>PHR Patient Portal Synchronization</span>
                                            </li>
                                        )}
                                    </ul>
                                </div>

                                <div className="pt-6 mt-6 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/subscription')}
                                        className={`w-full py-2.5 text-xs font-bold rounded-xl transition-all ${
                                            isYearly
                                                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-white hover:from-amber-600 hover:to-yellow-600 shadow-sm'
                                                : isHalfYearly
                                                ? 'bg-cyan-600 text-white hover:bg-cyan-700 shadow-sm'
                                                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                                        }`}
                                    >
                                        Choose {p.planName}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default SubscriptionSettingsTab;
