import React, { useState } from 'react';
import { QrCode } from 'lucide-react';
import { WalkInQueuePanel } from '../components/patient-registration';
import { WalkInQrModal } from '../components/actions/WalkInQrModal';
import { useAuth } from '../services/AuthContext';

const WalkInQueue: React.FC = () => {
    const { user } = useAuth();
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);

    return (
        <div className="w-full max-w-full space-y-6">
            <div
                className="p-6 rounded-2xl shadow-lg border border-cyan-500/30"
                style={{ background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)' }}
            >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-white/15 text-white">
                            <QrCode className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                                QR Walk-In Queue
                            </h2>
                            <p className="text-cyan-100 text-sm font-medium mt-0.5">
                                Review patients who self-registered via the reception QR banner and admit them to billing
                            </p>
                        </div>
                    </div>

                    {user?.organizationId && (
                        <button
                            type="button"
                            onClick={() => setIsQrModalOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-cyan-800 hover:bg-cyan-50 text-sm font-bold shadow-sm transition-colors self-start sm:self-auto flex-shrink-0"
                        >
                            <QrCode className="w-4 h-4" />
                            <span>Display QR</span>
                        </button>
                    )}
                </div>
            </div>

            <WalkInQueuePanel />

            {user?.organizationId && (
                <WalkInQrModal
                    isOpen={isQrModalOpen}
                    onClose={() => setIsQrModalOpen(false)}
                    organizationId={user.organizationId}
                    organizationName={user.organizationName || 'Laboratory'}
                />
            )}
        </div>
    );
};

export default WalkInQueue;
