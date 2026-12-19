import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useSubscription } from '../services/SubscriptionContext';
import { useAuth } from '../services/AuthContext';
import { isSuperAdminRole } from '../services/roleAccess';
import BlockingOverlay from './BlockingOverlay';

const SubscriptionGuard = () => {
    const { isSubscribed, loading, error, refreshSubscription } = useSubscription();
    const location = useLocation();
    const { user } = useAuth();
    const isSuperAdmin = isSuperAdminRole(Array.isArray(user?.roles) ? user.roles : []);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
            </div>
        );
    }

    // Always allow access to subscription page
    if (location.pathname === '/subscription' || isSuperAdmin) {
        return <Outlet />;
    }

    if (error) {
        return (
            <>
                <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-800 flex items-center justify-between">
                    <span>Unable to verify subscription status right now due to a network error.</span>
                    <button type="button" onClick={() => refreshSubscription()} className="font-semibold underline hover:text-amber-900">
                        Retry
                    </button>
                </div>
                <Outlet />
            </>
        );
    }

    if (!isSubscribed) {
        return <BlockingOverlay />;
    }

    return <Outlet />;
};

export default SubscriptionGuard;
