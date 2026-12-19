import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { Check, Copy, QrCode, X } from 'lucide-react';
import { getDefaultPhrWebUrl, resolvePhrWebUrl } from '../../services/api';

interface WalkInQrModalProps {
    isOpen: boolean;
    onClose: () => void;
    organizationId: number;
    organizationName: string;
}

export const WalkInQrModal: React.FC<WalkInQrModalProps> = ({
    isOpen,
    onClose,
    organizationId,
    organizationName,
}) => {
    const [phrBaseUrl, setPhrBaseUrl] = useState<string>(getDefaultPhrWebUrl);
    const [qrDataUrl, setQrDataUrl] = useState<string>('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        void resolvePhrWebUrl().then(setPhrBaseUrl);
    }, [isOpen]);

    const checkInUrl = `${phrBaseUrl.replace(/\/+$/, '')}/checkin?org=${organizationId}`;

    useEffect(() => {
        if (!isOpen) return;
        QRCode.toDataURL(checkInUrl, {
            width: 360,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' },
        })
            .then(setQrDataUrl)
            .catch(() => setQrDataUrl(''));
    }, [isOpen, checkInUrl]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleCopy = async () => {
        await navigator.clipboard.writeText(checkInUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-4 bg-gradient-to-r from-cyan-700 to-teal-700 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <QrCode className="w-5 h-5" />
                        <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100">
                                Reception Self Check-In
                            </p>
                            <h3 className="text-sm font-bold leading-tight">{organizationName}</h3>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                        aria-label="Close QR modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-6 flex flex-col items-center text-center space-y-4">
                    <div className="p-4 rounded-2xl border-2 border-cyan-600 bg-cyan-50/40">
                        {qrDataUrl && (
                            <img
                                src={qrDataUrl}
                                alt="Walk-in Check-In QR"
                                className="w-60 h-60 rounded-xl bg-white p-1"
                            />
                        )}
                    </div>

                    <div>
                        <p className="text-sm font-bold text-slate-900">
                            Scan to Join Queue &amp; Get PHR Reports
                        </p>
                        <p className="text-xs text-slate-500 mt-1 break-all">{checkInUrl}</p>
                    </div>

                    <button
                        type="button"
                        onClick={() => void handleCopy()}
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                        {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        {copied ? 'Link Copied!' : 'Copy Check-In Link'}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default WalkInQrModal;
