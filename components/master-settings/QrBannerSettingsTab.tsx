import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, QrCode, Copy, Check } from 'lucide-react';
import type { Organization } from '../../types';
import { getWalkInQueueConfig } from '../../services/api';
import { UnifiedPrintModal } from '../actions/UnifiedPrintModal';

interface QrBannerSettingsTabProps {
    currentLab: Organization | null;
    branches: Organization[];
}

export const QrBannerSettingsTab: React.FC<QrBannerSettingsTabProps> = ({
    currentLab,
    branches,
}) => {
    const orgOptions = useMemo(() => {
        const list = [currentLab, ...branches].filter((o): o is Organization => Boolean(o && o.id));
        const seen = new Set<number>();
        return list.filter((o) => {
            if (seen.has(o.id)) return false;
            seen.add(o.id);
            return true;
        });
    }, [currentLab, branches]);

    const [selectedOrgId, setSelectedOrgId] = useState<number>(currentLab?.id || 1);
    const [phrBaseUrl, setPhrBaseUrl] = useState<string>(() => {
        const envUrl = (import.meta as any).env?.VITE_PHR_WEB_URL;
        if (envUrl) return envUrl;
        if (typeof window !== 'undefined' && window.location.hostname.includes('vaidyahealth.com')) {
            return window.location.hostname.startsWith('dev.')
                ? 'https://dev.phr.vaidyahealth.com'
                : 'https://phr.vaidyahealth.com';
        }
        return 'http://localhost:5173';
    });
    const [qrDataUrl, setQrDataUrl] = useState<string>('');
    const [copied, setCopied] = useState(false);
    const [showPrintModal, setShowPrintModal] = useState(false);

    useEffect(() => {
        getWalkInQueueConfig()
            .then((cfg) => {
                const url = cfg?.phrWebUrl?.trim();
                if (!url) return;
                const isLocalFallback = url.includes('localhost') || url.includes('127.0.0.1');
                const isProdHost =
                    typeof window !== 'undefined' &&
                    !['localhost', '127.0.0.1'].includes(window.location.hostname);
                if (!(isLocalFallback && isProdHost)) {
                    setPhrBaseUrl(url);
                }
            })
            .catch(() => {
                // Keep env/hostname fallback if backend config endpoint is unavailable
            });
    }, []);

    useEffect(() => {
        if (currentLab?.id && !orgOptions.some((o) => o.id === selectedOrgId)) {
            setSelectedOrgId(currentLab.id);
        }
    }, [currentLab, orgOptions, selectedOrgId]);

    const selectedOrg = orgOptions.find((o) => o.id === selectedOrgId) || currentLab;
    const cleanBase = phrBaseUrl.replace(/\/+$/, '');
    const checkInUrl = `${cleanBase}/checkin?org=${selectedOrgId}`;

    useEffect(() => {
        QRCode.toDataURL(checkInUrl, {
            width: 320,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' },
        })
            .then(setQrDataUrl)
            .catch(() => setQrDataUrl(''));
    }, [checkInUrl]);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(checkInUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    const bannerPoster = (
        <div className="bg-white w-[210mm] min-h-[260mm] p-12 flex flex-col items-center justify-between text-center border border-slate-200 shadow-sm">
            <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-700">
                    Self Check-In &amp; Digital Reports
                </p>
                <h1 className="text-3xl font-extrabold text-slate-900">
                    {selectedOrg?.organizationName || 'Diagnostic Laboratory'}
                </h1>
                {(selectedOrg?.city || selectedOrg?.state) && (
                    <p className="text-sm text-slate-500">
                        {[selectedOrg.addressLine1, selectedOrg.city, selectedOrg.state].filter(Boolean).join(', ')}
                    </p>
                )}
            </div>

            <div className="my-6 p-6 rounded-3xl border-4 border-cyan-600 bg-cyan-50/40 inline-flex flex-col items-center">
                {qrDataUrl && (
                    <img
                        src={qrDataUrl}
                        alt="Reception Check-In QR"
                        className="w-64 h-64 rounded-xl bg-white p-2 shadow-sm"
                    />
                )}
                <p className="mt-4 text-base font-bold text-slate-900">
                    Scan with Phone Camera to Join Reception Queue
                </p>
                <p className="text-xs text-slate-500 mt-1 break-all">{checkInUrl}</p>
            </div>

            <div className="grid grid-cols-3 gap-4 w-full max-w-xl text-left bg-slate-50 rounded-2xl p-5 border border-slate-200">
                <div>
                    <p className="text-xs font-bold text-cyan-700">STEP 1</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5">Scan &amp; Verify</p>
                    <p className="text-xs text-slate-500">Enter mobile number &amp; OTP</p>
                </div>
                <div>
                    <p className="text-xs font-bold text-cyan-700">STEP 2</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5">Install PHR App</p>
                    <p className="text-xs text-slate-500">Get your queue token &amp; reports</p>
                </div>
                <div>
                    <p className="text-xs font-bold text-cyan-700">STEP 3</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5">Visit Desk</p>
                    <p className="text-xs text-slate-500">Show your token when called</p>
                </div>
            </div>

            <p className="text-xs text-slate-400 mt-6">
                Powered by Vaidya Health LIMS &amp; Personal Health Records
            </p>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <QrCode className="w-5 h-5 text-cyan-600" />
                            Reception QR Banner (Walk-In &amp; PHR Onboarding)
                        </h3>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Print this standee for your reception desk so walk-in patients self-register into your LIMS queue and install Vaidya PHR.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowPrintModal(true)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold shadow-sm"
                    >
                        <Printer className="w-4 h-4" />
                        Preview &amp; Print Banner
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Branch / Organization
                        </label>
                        <select
                            value={selectedOrgId}
                            onChange={(e) => setSelectedOrgId(Number(e.target.value))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                            {orgOptions.map((org) => (
                                <option key={org.id} value={org.id}>
                                    {org.organizationName} (#{org.id})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            PHR App Base URL
                        </label>
                        <input
                            type="url"
                            value={phrBaseUrl}
                            onChange={(e) => setPhrBaseUrl(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>
                </div>

                <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                    <span className="text-xs font-mono text-slate-700 truncate">{checkInUrl}</span>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800 shrink-0"
                    >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Copied' : 'Copy Link'}
                    </button>
                </div>
            </div>

            <div className="bg-slate-100 rounded-xl p-6 flex justify-center overflow-x-auto">
                <div className="scale-75 origin-top">{bannerPoster}</div>
            </div>

            <UnifiedPrintModal
                isOpen={showPrintModal}
                onClose={() => setShowPrintModal(false)}
                printType="banner"
                organization={selectedOrg || null}
                reportTitle={`${selectedOrg?.organizationName || 'Lab'} Reception QR Banner`}
                customContent={bannerPoster}
            />
        </div>
    );
};

export default QrBannerSettingsTab;
