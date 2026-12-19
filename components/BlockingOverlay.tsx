import React, { useState } from 'react';
import { Lock, LogOut, Headphones, RefreshCw } from 'lucide-react';
import { useAuth } from '../services/AuthContext';
import { useSubscription } from '../services/SubscriptionContext';

const BlockingOverlay: React.FC = () => {
    const { logout } = useAuth();
    const { subscription, refreshSubscription } = useSubscription();
    const [refreshing, setRefreshing] = useState(false);

    // Check if the user has never had a subscription assigned
    const isNewAccount = !subscription || !subscription.status || subscription.status === 'NONE';

    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            await refreshSubscription();
        } finally {
            setRefreshing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden">
            {/* Blurry Backdrop */}
            <div className="absolute inset-0 bg-white/60 backdrop-blur-md" />

            {/* Content Card */}
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 p-10 max-w-lg w-full mx-4 text-center transform transition-all animate-in fade-in zoom-in duration-300">
                <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-lg">
                    <Lock className="w-10 h-10 text-white" />
                </div>

                <h2 className="text-3xl font-extrabold text-gray-900 mb-4 tracking-tight">
                    {isNewAccount ? 'Subscription Activation Required' : 'Subscription Expired'}
                </h2>

                <p className="text-gray-600 mb-6 text-base leading-relaxed">
                    {isNewAccount
                        ? 'Welcome to Vaidya LIMS! Subscriptions and payments are currently handled manually. Please contact the Vaidya LIMS Support Team to activate your laboratory account.'
                        : "Your laboratory's subscription validity has expired. Please contact the Vaidya LIMS Support Team to renew your subscription and restore access."}
                </p>

                <div className="bg-cyan-50 border border-cyan-100 rounded-2xl p-4 mb-6 text-left flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-cyan-600 text-white flex-shrink-0">
                        <Headphones className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-slate-700 space-y-1">
                        <div className="font-bold text-slate-900 text-sm">Vaidya LIMS Support Team</div>
                        <p>
                            Reach out to your Vaidya LIMS onboarding representative or support team with your
                            organization code to activate or extend your validity.
                        </p>
                        <p className="pt-1 font-medium">
                            Email:{' '}
                            <a href="mailto:support@vaidyahealth.in" className="text-cyan-700 font-semibold underline hover:text-cyan-800">
                                support@vaidyahealth.in
                            </a>
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white font-bold text-sm rounded-2xl hover:shadow-lg transition-all duration-200 disabled:opacity-60"
                >
                    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                    {refreshing ? 'Checking Subscription...' : 'I Have Activated — Refresh Status'}
                </button>

                <div className="mt-6 flex flex-col items-center justify-center gap-3">
                    <button
                        type="button"
                        onClick={() => logout()}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-red-500 transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        Log Out &amp; Switch Accounts
                    </button>

                    <p className="text-xs text-gray-400 font-medium italic">
                        All your clinical data is safe and will be accessible immediately once activated.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default BlockingOverlay;
