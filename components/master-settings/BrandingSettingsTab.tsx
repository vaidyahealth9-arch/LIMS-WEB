import React, { useState, useEffect } from 'react';
import type { Organization, User } from '../../types';
import { updateOrganizationReportBranding, uploadFile, updateUser } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import {
    FileText,
    UploadCloud,
    Trash2,
    CheckCircle2,
    AlertCircle,
    Eye,
    Tag,
    Sliders,
    PenTool,
} from 'lucide-react';

interface BrandingSettingsTabProps {
    currentLab: Organization | null;
    doctors: User[];
    onRefresh: () => void;
}

export const BrandingSettingsTab: React.FC<BrandingSettingsTabProps> = ({
    currentLab,
    doctors,
    onRefresh,
}) => {
    const { addNotification } = useNotifications();

    const [headerImage, setHeaderImage] = useState<string>('');
    const [footerImage, setFooterImage] = useState<string>('');
    const [topMargin, setTopMargin] = useState<number>(35);
    const [bottomMargin, setBottomMargin] = useState<number>(25);
    const [headerHeight, setHeaderHeight] = useState<number>(100);
    const [footerHeight, setFooterHeight] = useState<number>(60);
    const [gstNumber, setGstNumber] = useState<string>('');
    const [showHeader, setShowHeader] = useState<boolean>(true);
    const [showFooter, setShowFooter] = useState<boolean>(true);
    const [defaultBillFormat, setDefaultBillFormat] = useState<'a4' | 'thermal'>('a4');
    const [invoiceTerms, setInvoiceTerms] = useState<string>('Healthcare diagnostic services are exempt from GST under Notification No. 12/2017-CT(R).');
    const [isSaving, setIsSaving] = useState<boolean>(false);

    // Selected doctor for signature
    const [selectedDoctorId, setSelectedDoctorId] = useState<number | ''>('');
    const [signaturePreview, setSignaturePreview] = useState<string>('');
    const [isSavingSignature, setIsSavingSignature] = useState<boolean>(false);

    useEffect(() => {
        if (currentLab) {
            setHeaderImage(currentLab.reportHeaderImage || '');
            setFooterImage(currentLab.reportFooterImage || '');
            setTopMargin(currentLab.reportHeaderMarginMm ?? (currentLab as any).reportTopMargin ?? 35);
            setBottomMargin(currentLab.reportFooterMarginMm ?? (currentLab as any).reportBottomMargin ?? 25);
            setHeaderHeight(currentLab.reportHeaderHeightMm ?? (currentLab as any).reportHeaderHeight ?? 100);
            setFooterHeight(currentLab.reportFooterHeightMm ?? (currentLab as any).reportFooterHeight ?? 60);
            setGstNumber(currentLab.gstin ?? (currentLab as any).gstNumber ?? '');
            setShowHeader((currentLab as any).showHeader ?? true);
            setShowFooter((currentLab as any).showFooter ?? true);
            const savedFormat = localStorage.getItem('lims_default_bill_format') as 'a4' | 'thermal';
            if (savedFormat) setDefaultBillFormat(savedFormat);
            const savedTerms = localStorage.getItem('lims_invoice_terms');
            if (savedTerms) setInvoiceTerms(savedTerms);
        }
    }, [currentLab]);

    useEffect(() => {
        if (doctors.length > 0 && selectedDoctorId === '') {
            setSelectedDoctorId(doctors[0].id);
            setSignaturePreview(doctors[0].practitioner?.signatureUrl || '');
        }
    }, [doctors]);

    const handleDoctorChange = (id: number) => {
        setSelectedDoctorId(id);
        const doc = doctors.find((d) => d.id === id);
        setSignaturePreview(doc?.practitioner?.signatureUrl || '');
    };

    const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'header' | 'footer') => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 3 * 1024 * 1024) {
            addNotification({
                type: 'error',
                title: 'File Too Large',
                message: 'Banner image must be under 3 MB.',
            });
            return;
        }

        try {
            const { url } = await uploadFile(file);
            if (kind === 'header') {
                setHeaderImage(url);
            } else {
                setFooterImage(url);
            }
            addNotification({
                type: 'success',
                title: 'Upload Successful',
                message: `${kind === 'header' ? 'Letterhead banner' : 'Footer banner'} uploaded. Click "Save Branding Settings" to commit.`,
            });
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Upload Failed',
                message: err.message || 'Failed to upload image.',
            });
        }
    };

    const handleSaveBranding = async () => {
        if (!currentLab) return;
        setIsSaving(true);
        try {
            localStorage.setItem('lims_default_bill_format', defaultBillFormat);
            localStorage.setItem('lims_invoice_terms', invoiceTerms);

            await updateOrganizationReportBranding(currentLab.id, {
                reportHeaderImage: headerImage || undefined,
                reportFooterImage: footerImage || undefined,
                reportHeaderMarginMm: topMargin,
                reportFooterMarginMm: bottomMargin,
                reportHeaderHeightMm: headerHeight,
                reportFooterHeightMm: footerHeight,
                gstin: gstNumber || undefined,
            });

            addNotification({
                type: 'success',
                title: 'Branding Saved',
                message: 'Diagnostic report layout, stationery clearances, and branding updated successfully.',
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Save Failed',
                message: err.message || 'Failed to save branding settings.',
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleUploadSignature = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !selectedDoctorId) return;

        try {
            const { url } = await uploadFile(file);
            setSignaturePreview(url);
            addNotification({
                type: 'success',
                title: 'Signature Uploaded',
                message: 'Signature uploaded. Click "Commit Signature" to assign to the doctor.',
            });
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Upload Failed',
                message: err.message || 'Failed to upload signature.',
            });
        }
    };

    const handleCommitSignature = async () => {
        if (!selectedDoctorId) return;
        const doc = doctors.find((d) => d.id === selectedDoctorId);
        if (!doc) return;

        setIsSavingSignature(true);
        try {
            await updateUser(doc.id, {
                practitioner: {
                    firstName: doc.practitioner?.firstName || doc.username,
                    lastName: doc.practitioner?.lastName || '',
                    signatureUrl: signaturePreview,
                },
            });
            addNotification({
                type: 'success',
                title: 'Signature Saved',
                message: `Digital signature assigned to ${doc.practitioner?.firstName || doc.username}.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Failed to Save Signature',
                message: err.message || 'Could not update doctor signature.',
            });
        } finally {
            setIsSavingSignature(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Report Layout & Letterhead Banner Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">Lab Branding & PDF Report Layout</h3>
                            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 text-cyan-800">
                                Letterhead & Margins
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Configure pre-printed letterhead banners, margins, and legal GSTIN identifiers for exported diagnostic test reports.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleSaveBranding}
                        disabled={isSaving}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-cyan-700 hover:to-teal-700 disabled:opacity-50 shadow-sm transition-all"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        {isSaving ? 'Saving Changes...' : 'Save Branding Settings'}
                    </button>
                </div>

                {/* Banners Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Header Banner */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800">Top Header Banner (Letterhead)</span>
                            <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={showHeader}
                                    onChange={(e) => setShowHeader(e.target.checked)}
                                    className="rounded text-cyan-600"
                                />
                                Show on Reports
                            </label>
                        </div>
                        <p className="text-[11px] text-slate-500">
                            Recommended size: 2200 × 360 px (PNG or JPEG). Embedded at the top of page 1.
                        </p>

                        {headerImage ? (
                            <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-white">
                                <img src={headerImage} alt="Report Header" className="w-full h-24 object-contain bg-slate-100" />
                                <button
                                    type="button"
                                    onClick={() => setHeaderImage('')}
                                    className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-rose-50 text-rose-600 rounded-lg shadow-xs"
                                    title="Remove Header"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ) : (
                            <label className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer hover:border-cyan-400 bg-white transition-colors">
                                <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                                <span className="text-xs font-semibold text-cyan-700">Upload Header Banner</span>
                                <span className="text-[10px] text-slate-400">PNG / JPEG up to 3MB</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleUploadBanner(e, 'header')}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>

                    {/* Footer Banner */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800">Bottom Footer Banner (Accreditations)</span>
                            <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={showFooter}
                                    onChange={(e) => setShowFooter(e.target.checked)}
                                    className="rounded text-cyan-600"
                                />
                                Show on Reports
                            </label>
                        </div>
                        <p className="text-[11px] text-slate-500">
                            Recommended size: 2200 × 260 px (NABL logos, ISO certifications, branch addresses).
                        </p>

                        {footerImage ? (
                            <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-white">
                                <img src={footerImage} alt="Report Footer" className="w-full h-24 object-contain bg-slate-100" />
                                <button
                                    type="button"
                                    onClick={() => setFooterImage('')}
                                    className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-rose-50 text-rose-600 rounded-lg shadow-xs"
                                    title="Remove Footer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ) : (
                            <label className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer hover:border-cyan-400 bg-white transition-colors">
                                <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                                <span className="text-xs font-semibold text-cyan-700">Upload Footer Banner</span>
                                <span className="text-[10px] text-slate-400">PNG / JPEG up to 3MB</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleUploadBanner(e, 'footer')}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>
                </div>

                {/* Print Margins & Legal Details */}
                <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Top Margin Offset (mm)
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            value={topMargin}
                            onChange={(e) => setTopMargin(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-cyan-500 outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Clearance for physical pre-printed letterhead</span>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Bottom Margin Offset (mm)
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            value={bottomMargin}
                            onChange={(e) => setBottomMargin(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-cyan-500 outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Clearance for pre-printed footer notes</span>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Lab GSTIN / Registration No.
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. 29AAAAA0000A1Z5"
                            value={gstNumber}
                            onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-cyan-500 outline-none font-mono"
                        />
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Printed on billing invoices and test receipts</span>
                    </div>
                </div>
            </div>

            {/* Doctor Digital Signatures Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <PenTool className="w-5 h-5 text-cyan-600" />
                            <h4 className="text-base font-bold text-slate-900">Pathologist Digital Signatures</h4>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Upload authorized medical doctor / pathologist signatures. Signatures appear automatically on verified and approved diagnostic reports.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleCommitSignature}
                        disabled={isSavingSignature || !signaturePreview}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-xs"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        {isSavingSignature ? 'Saving...' : 'Commit Doctor Signature'}
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Select Pathologist / Doctor
                        </label>
                        <select
                            value={selectedDoctorId}
                            onChange={(e) => handleDoctorChange(Number(e.target.value))}
                            className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-cyan-500 outline-none font-medium"
                        >
                            {doctors.length === 0 ? (
                                <option value="">No Pathologist users found</option>
                            ) : (
                                doctors.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {[d.practitioner?.firstName, d.practitioner?.lastName].filter(Boolean).join(' ') || d.username} ({d.username})
                                    </option>
                                ))
                            )}
                        </select>
                        <span className="text-[11px] text-slate-400 mt-1 block">
                            Only users with PATHOLOGIST or DOCTOR roles can have signatures attached.
                        </span>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Signature Image</label>
                        {signaturePreview ? (
                            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-between">
                                <img
                                    src={signaturePreview}
                                    alt="Doctor Signature"
                                    className="max-h-16 max-w-[200px] object-contain bg-white p-1 rounded border border-slate-100"
                                />
                                <button
                                    type="button"
                                    onClick={() => setSignaturePreview('')}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold flex items-center gap-1"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Remove
                                </button>
                            </div>
                        ) : (
                            <label className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer hover:border-purple-400 bg-white transition-colors">
                                <UploadCloud className="w-5 h-5 text-slate-400 mb-1" />
                                <span className="text-xs font-semibold text-purple-700">Upload Transparent Signature (PNG)</span>
                                <span className="text-[10px] text-slate-400">Clear background recommended</span>
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg"
                                    onChange={handleUploadSignature}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BrandingSettingsTab;
