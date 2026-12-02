import React, { useState, useEffect, useCallback } from 'react';
import type { ReferringDoctor } from '../../types';
import { getReferringDoctors, createReferringDoctor, updateReferringDoctor, deleteReferringDoctor } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import DataTable, { DataTableColumn } from '../common/DataTable';
import ReferringDoctorLedgerModal from './ReferringDoctorLedgerModal';
import {
    Users,
    Plus,
    Search,
    Edit2,
    Trash2,
    Receipt,
    IndianRupee,
    Calendar,
    FileSpreadsheet,
} from 'lucide-react';

interface ReferringDoctorsSettingsTabProps {
    doctors: ReferringDoctor[];
    organizationId: number;
    onRefresh: () => void;
}

type PeriodPreset = 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_30_DAYS' | 'CUSTOM';

const toIsoDate = (d: Date) => d.toISOString().slice(0, 10);

const formatINR = (value?: number) =>
    `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const computePresetDates = (preset: PeriodPreset): { from?: string; to?: string } => {
    const now = new Date();
    if (preset === 'ALL') return {};
    if (preset === 'THIS_MONTH') {
        const from = new Date(now.getFullYear(), now.getMonth(), 1);
        return { from: toIsoDate(from), to: toIsoDate(now) };
    }
    if (preset === 'LAST_MONTH') {
        const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const to = new Date(now.getFullYear(), now.getMonth(), 0);
        return { from: toIsoDate(from), to: toIsoDate(to) };
    }
    if (preset === 'LAST_30_DAYS') {
        const from = new Date(now);
        from.setDate(now.getDate() - 30);
        return { from: toIsoDate(from), to: toIsoDate(now) };
    }
    return {};
};

export const ReferringDoctorsSettingsTab: React.FC<ReferringDoctorsSettingsTabProps> = ({
    doctors = [],
    organizationId,
    onRefresh,
}) => {
    const { addNotification } = useNotifications();
    const [searchQuery, setSearchQuery] = useState('');
    const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('ALL');
    const [customFrom, setCustomFrom] = useState('');
    const [customTo, setCustomTo] = useState('');
    const [scopedDoctors, setScopedDoctors] = useState<ReferringDoctor[]>(doctors);
    const [isLoadingStats, setIsLoadingStats] = useState(false);
    const [ledgerDoctor, setLedgerDoctor] = useState<ReferringDoctor | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<ReferringDoctor | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const activeRange = periodPreset === 'CUSTOM'
        ? { from: customFrom || undefined, to: customTo || undefined }
        : computePresetDates(periodPreset);

    const fetchScopedDoctors = useCallback(async () => {
        if (periodPreset === 'ALL') {
            setScopedDoctors(doctors);
            return;
        }
        setIsLoadingStats(true);
        try {
            const data = await getReferringDoctors(organizationId, activeRange.from, activeRange.to);
            setScopedDoctors(data);
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Filter Failed',
                message: err.message || 'Could not load referral billing for selected period.',
            });
        } finally {
            setIsLoadingStats(false);
        }
    }, [organizationId, periodPreset, activeRange.from, activeRange.to, doctors, addNotification]);

    useEffect(() => {
        fetchScopedDoctors();
    }, [fetchScopedDoctors]);

    const displayedDoctors = periodPreset === 'ALL' ? doctors : scopedDoctors;

    const totalReferralBilled = displayedDoctors.reduce((sum, d) => sum + Number(d.amountBilled || 0), 0);
    const totalReferralCount = displayedDoctors.reduce((sum, d) => sum + Number(d.referralCount || 0), 0);
    const totalCommissionEarned = displayedDoctors.reduce((sum, d) => sum + Number(d.commissionEarned || 0), 0);
    const totalPendingCommission = displayedDoctors.reduce((sum, d) => sum + Number(d.pendingCommission || 0), 0);
    const avgCommission = displayedDoctors.length > 0
        ? Math.round(displayedDoctors.reduce((sum, d) => sum + (d.commissionPercent || 0), 0) / displayedDoctors.length)
        : 0;

    const [form, setForm] = useState({
        doctorName: '',
        clinicName: '',
        contactPhone: '',
        contactEmail: '',
        mciRegNo: '',
        commissionPercent: 15,
        isActive: true,
    });

    const filteredDoctors = displayedDoctors.filter((doc) => {
        const query = searchQuery.toLowerCase();
        return (
            doc.doctorName.toLowerCase().includes(query) ||
            (doc.clinicName || '').toLowerCase().includes(query) ||
            (doc.mciRegNo || '').toLowerCase().includes(query)
        );
    });

    const handleOpenAdd = () => {
        setIsEditMode(false);
        setSelectedDoctor(null);
        setForm({
            doctorName: '',
            clinicName: '',
            contactPhone: '',
            contactEmail: '',
            mciRegNo: '',
            commissionPercent: 15,
            isActive: true,
        });
        setIsModalOpen(true);
    };

    const handleOpenEdit = (doc: ReferringDoctor) => {
        setIsEditMode(true);
        setSelectedDoctor(doc);
        setForm({
            doctorName: doc.doctorName,
            clinicName: doc.clinicName || '',
            contactPhone: doc.contactPhone || '',
            contactEmail: doc.contactEmail || '',
            mciRegNo: doc.mciRegNo || '',
            commissionPercent: doc.commissionPercent ?? 15,
            isActive: doc.isActive ?? true,
        });
        setIsModalOpen(true);
    };

    const handleSaveDoctor = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.doctorName.trim()) {
            addNotification({
                type: 'error',
                title: 'Validation Error',
                message: 'Doctor name is required.',
            });
            return;
        }

        setIsSubmitting(true);
        try {
            if (isEditMode && selectedDoctor) {
                await updateReferringDoctor(selectedDoctor.id, {
                    doctorName: form.doctorName.trim(),
                    clinicName: form.clinicName.trim() || undefined,
                    contactPhone: form.contactPhone.trim() || undefined,
                    contactEmail: form.contactEmail.trim() || undefined,
                    mciRegNo: form.mciRegNo.trim() || undefined,
                    commissionPercent: Number(form.commissionPercent),
                    isActive: form.isActive,
                });
                addNotification({
                    type: 'success',
                    title: 'Doctor Updated',
                    message: `Dr. ${form.doctorName} details updated successfully.`,
                });
            } else {
                await createReferringDoctor(organizationId, {
                    doctorName: form.doctorName.trim(),
                    clinicName: form.clinicName.trim() || undefined,
                    contactPhone: form.contactPhone.trim() || undefined,
                    contactEmail: form.contactEmail.trim() || undefined,
                    mciRegNo: form.mciRegNo.trim() || undefined,
                    commissionPercent: Number(form.commissionPercent),
                });
                addNotification({
                    type: 'success',
                    title: 'Doctor Added',
                    message: `Dr. ${form.doctorName} registered to referral network.`,
                });
            }

            setIsModalOpen(false);
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Operation Failed',
                message: err.message || 'Failed to save referring doctor.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteDoctor = async (doc: ReferringDoctor) => {
        if (!window.confirm(`Are you sure you want to remove Dr. "${doc.doctorName}" from the referral directory?`)) {
            return;
        }

        try {
            await deleteReferringDoctor(doc.id);
            addNotification({
                type: 'success',
                title: 'Doctor Removed',
                message: `Dr. ${doc.doctorName} removed.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Delete Failed',
                message: err.message || 'Failed to delete referring doctor.',
            });
        }
    };

    return (
        <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">Referring Doctors & Commission Network</h3>
                            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 text-cyan-800">
                                {doctors.length} Registered Practitioners
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Maintain your physician referral network, attach referring doctors to patient encounters, and automate commission ledger payouts.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenAdd}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-cyan-700 hover:to-teal-700 shadow-sm transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Add Referring Doctor
                    </button>
                </div>

                {/* Summary Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                        <div>
                            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">Active Network</span>
                            <span className="text-xl font-bold text-slate-900 mt-0.5 block">
                                {displayedDoctors.filter((d) => d.isActive).length} Doctors
                            </span>
                            <span className="text-[11px] text-slate-500">Avg. Commission: {avgCommission}%</span>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
                            <Users className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                        <div>
                            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">Total Referral Billed</span>
                            <span className="text-xl font-bold text-slate-900 mt-0.5 block">
                                {isLoadingStats ? '...' : formatINR(totalReferralBilled)}
                            </span>
                            <span className="text-[11px] text-slate-500">{totalReferralCount} billed referrals</span>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                            <IndianRupee className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                        <div>
                            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">Commission Payable</span>
                            <span className="text-xl font-bold text-amber-700 mt-0.5 block">
                                {isLoadingStats ? '...' : formatINR(totalPendingCommission)}
                            </span>
                            <span className="text-[11px] text-slate-500">Earned (period): {formatINR(totalCommissionEarned)}</span>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                            <Receipt className="w-5 h-5" />
                        </div>
                    </div>
                </div>

                {/* Search & Period Filter */}
                <div className="mt-6 flex flex-col lg:flex-row lg:items-center gap-3">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Search by doctor name, clinic, or medical council registration number..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none transition-colors"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 mr-1" />
                        {(
                            [
                                { id: 'ALL', label: 'All Time' },
                                { id: 'THIS_MONTH', label: 'This Month' },
                                { id: 'LAST_MONTH', label: 'Last Month' },
                                { id: 'LAST_30_DAYS', label: 'Last 30 Days' },
                                { id: 'CUSTOM', label: 'Custom' },
                            ] as { id: PeriodPreset; label: string }[]
                        ).map((chip) => (
                            <button
                                key={chip.id}
                                type="button"
                                onClick={() => setPeriodPreset(chip.id)}
                                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                                    periodPreset === chip.id
                                        ? 'bg-cyan-600 text-white border-cyan-600'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                {chip.label}
                            </button>
                        ))}

                        {periodPreset === 'CUSTOM' && (
                            <div className="flex items-center gap-1.5 ml-1">
                                <input
                                    type="date"
                                    value={customFrom}
                                    onChange={(e) => setCustomFrom(e.target.value)}
                                    className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                                />
                                <span className="text-xs text-slate-400">to</span>
                                <input
                                    type="date"
                                    value={customTo}
                                    onChange={(e) => setCustomTo(e.target.value)}
                                    className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Doctors Table */}
            <DataTable
                className="rounded-2xl border-slate-200/80 shadow-xs"
                columns={[
                    {
                        key: 'doctorName',
                        header: 'Doctor Name',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 font-semibold text-slate-900 text-xs',
                        filterValue: (doc) => `Dr. ${doc.doctorName}`,
                        render: (doc) => `Dr. ${doc.doctorName}`,
                    },
                    {
                        key: 'clinicName',
                        header: 'Hospital / Clinic',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 text-slate-600 text-xs',
                        filterValue: (doc) => doc.clinicName || 'Private Practice',
                        render: (doc) => doc.clinicName || 'Private Practice',
                    },
                    {
                        key: 'mciRegNo',
                        header: 'Medical Council Reg.',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 font-mono text-slate-600 text-xs',
                        filterValue: (doc) => doc.mciRegNo || 'N/A',
                        render: (doc) => doc.mciRegNo || 'N/A',
                    },
                    {
                        key: 'contact',
                        header: 'Contact Details',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 text-slate-600 space-y-0.5 text-xs',
                        filterValue: (doc) => [doc.contactPhone || '', doc.contactEmail || ''].filter(Boolean),
                        render: (doc) => (
                            <>
                                {doc.contactPhone && <div>{doc.contactPhone}</div>}
                                {doc.contactEmail && <div className="text-[11px] text-slate-400">{doc.contactEmail}</div>}
                                {!doc.contactPhone && !doc.contactEmail && <span>—</span>}
                            </>
                        ),
                    },
                    {
                        key: 'commissionPercent',
                        header: 'Commission Rate',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (doc) => `${doc.commissionPercent || 0}%`,
                        sortValue: (doc) => doc.commissionPercent || 0,
                        render: (doc) => (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                {doc.commissionPercent || 0}%
                            </span>
                        ),
                    },
                    {
                        key: 'referralCount',
                        header: 'Referrals',
                        headerClassName: 'px-4 py-3.5',
                        cellClassName: 'px-4 py-4 text-xs font-semibold text-slate-700',
                        sortValue: (doc) => doc.referralCount || 0,
                        render: (doc) => doc.referralCount ?? 0,
                    },
                    {
                        key: 'amountBilled',
                        header: 'Amount Billed',
                        headerClassName: 'px-4 py-3.5',
                        cellClassName: 'px-4 py-4 text-xs font-bold text-slate-900',
                        sortValue: (doc) => doc.amountBilled || 0,
                        render: (doc) => (
                            <button
                                type="button"
                                onClick={() => setLedgerDoctor(doc)}
                                className="hover:text-cyan-700 hover:underline text-left"
                                title="View Referral Ledger"
                            >
                                {formatINR(doc.amountBilled)}
                            </button>
                        ),
                    },
                    {
                        key: 'pendingCommission',
                        header: 'Commission Payable',
                        headerClassName: 'px-4 py-3.5',
                        cellClassName: 'px-4 py-4 text-xs',
                        sortValue: (doc) => doc.pendingCommission || 0,
                        render: (doc) => (
                            <div>
                                <div className="font-bold text-amber-700">{formatINR(doc.pendingCommission)}</div>
                                {(doc.totalSettled || 0) > 0 && (
                                    <div className="text-[10px] text-emerald-600">
                                        Settled: {formatINR(doc.totalSettled)}
                                    </div>
                                )}
                            </div>
                        ),
                    },
                    {
                        key: 'status',
                        header: 'Status',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (doc) => (doc.isActive ? 'Active' : 'Inactive'),
                        render: (doc) => (
                            <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                    doc.isActive
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                                }`}
                            >
                                {doc.isActive ? 'Active' : 'Inactive'}
                            </span>
                        ),
                    },
                    {
                        key: 'actions',
                        header: 'Actions',
                        align: 'right',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterable: false,
                        sortable: false,
                        render: (doc) => (
                            <div className="flex items-center justify-end gap-1">
                                <button
                                    type="button"
                                    onClick={() => setLedgerDoctor(doc)}
                                    className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                    title="View Referral Ledger & Payouts"
                                >
                                    <FileSpreadsheet className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleOpenEdit(doc)}
                                    className="p-1.5 text-slate-500 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                                    title="Edit Doctor"
                                >
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteDoctor(doc)}
                                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                    title="Remove Doctor"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ),
                    },
                ] as DataTableColumn<ReferringDoctor>[]}
                rows={filteredDoctors}
                rowKey={(doc) => String(doc.id)}
                emptyState={
                    <div className="text-center py-12 text-slate-400 text-xs">
                        <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        No referring practitioners match your search.
                    </div>
                }
            />

            {/* Add / Edit Doctor Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
                    <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                            <div className="flex items-center gap-2">
                                <Users className="w-5 h-5 text-cyan-600" />
                                <h4 className="text-sm font-bold text-slate-900">
                                    {isEditMode ? `Edit Doctor (${form.doctorName})` : 'Register Referring Practitioner'}
                                </h4>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSaveDoctor} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Doctor Full Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Dr. Ramesh Kumar, MBBS, MD"
                                    value={form.doctorName}
                                    onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital / Clinic / Nursing Home</label>
                                <input
                                    type="text"
                                    placeholder="e.g. City Health Clinic"
                                    value={form.clinicName}
                                    onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                                    <input
                                        type="text"
                                        placeholder="+91 98765 43210"
                                        value={form.contactPhone}
                                        onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">MCI / SMC Reg. No.</label>
                                    <input
                                        type="text"
                                        placeholder="KMC-12345"
                                        value={form.mciRegNo}
                                        onChange={(e) => setForm({ ...form, mciRegNo: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none font-mono"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
                                    <input
                                        type="email"
                                        placeholder="dr.ramesh@clinic.com"
                                        value={form.contactEmail}
                                        onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Commission Rate (%)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        placeholder="15"
                                        value={form.commissionPercent}
                                        onChange={(e) => setForm({ ...form, commissionPercent: Number(e.target.value) })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none font-bold text-emerald-700"
                                    />
                                </div>
                            </div>

                            <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                                    <input
                                        type="checkbox"
                                        checked={form.isActive}
                                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                                        className="rounded text-cyan-600"
                                    />
                                    Active Referral Partner
                                </label>

                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="px-5 py-2 text-xs font-semibold text-white bg-cyan-600 rounded-xl hover:bg-cyan-700 disabled:opacity-50 transition-colors shadow-sm"
                                    >
                                        {isSubmitting ? 'Saving...' : isEditMode ? 'Update Doctor' : 'Register Doctor'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Referral Ledger & Payout Modal */}
            {ledgerDoctor && (
                <ReferringDoctorLedgerModal
                    doctor={ledgerDoctor}
                    organizationId={organizationId}
                    fromDate={activeRange.from}
                    toDate={activeRange.to}
                    onClose={() => setLedgerDoctor(null)}
                    onPayoutRecorded={() => {
                        onRefresh();
                        fetchScopedDoctors();
                    }}
                />
            )}
        </div>
    );
};

export default ReferringDoctorsSettingsTab;
