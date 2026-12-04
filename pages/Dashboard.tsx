import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { getDashboardData } from '../services/api';
import { useAuth } from '../services/AuthContext';
import { canAccessPathForRoles } from '../services/roleAccess';
import type { DashboardData, DashboardTimescale } from '../types';
import {
    DashboardHeader,
    DashboardKpiGrid,
    RevenueChartsSection,
    LabWorklistAndReferrers,
    buildRevenueChartData,
    calculatePeriodTrendText,
    exportDashboardCsv,
} from '../components/dashboard';

const Dashboard: React.FC = () => {
    const { user } = useAuth();
    const roles = useMemo(() => (Array.isArray(user?.roles) ? user.roles : []), [user]);

    const [selectedTimescale, setSelectedTimescale] = useState<DashboardTimescale>(7);
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const fetchDashboard = useCallback(async (timescale: DashboardTimescale) => {
        setIsLoading(true);
        setErrorMessage(null);
        try {
            const data = await getDashboardData(timescale);
            setDashboardData(data);
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
            setErrorMessage('Unable to load live dashboard metrics. Please try refreshing.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboard(selectedTimescale);
    }, [selectedTimescale, fetchDashboard]);

    const revenueChartData = useMemo(
        () => buildRevenueChartData(dashboardData?.weeklyRevenue || [], selectedTimescale),
        [dashboardData, selectedTimescale]
    );

    const revenueTrendText = useMemo(
        () => calculatePeriodTrendText(dashboardData?.weeklyRevenue || [], selectedTimescale),
        [dashboardData, selectedTimescale]
    );

    const handleExportCsv = () => {
        if (dashboardData) {
            exportDashboardCsv(dashboardData, selectedTimescale);
        }
    };

    return (
        <div className="w-full max-w-full space-y-6">
            <DashboardHeader
                username={user?.username}
                organizationName={user?.organizationName}
                roles={roles}
                selectedTimescale={selectedTimescale}
                onTimescaleChange={setSelectedTimescale}
                onRefresh={() => fetchDashboard(selectedTimescale)}
                onExportCsv={handleExportCsv}
                isLoading={isLoading}
                hasData={dashboardData !== null}
            />

            {errorMessage && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800">
                    <div className="flex items-center gap-2 font-medium">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchDashboard(selectedTimescale)}
                        className="px-3 py-1 rounded-md bg-white border border-rose-200 font-semibold text-rose-700 hover:bg-rose-100"
                    >
                        Retry
                    </button>
                </div>
            )}

            <DashboardKpiGrid
                data={dashboardData}
                timescale={selectedTimescale}
                isLoading={isLoading}
            />

            <RevenueChartsSection
                revenueData={revenueChartData}
                topTests={dashboardData?.topTests || []}
                timescale={selectedTimescale}
                trendText={revenueTrendText}
                isLoading={isLoading}
            />

            <LabWorklistAndReferrers
                worklist={dashboardData?.recentWorklist || []}
                topReferrers={dashboardData?.topReferrers || []}
                isLoading={isLoading}
                canAccessEntry={canAccessPathForRoles('/entry-verify', roles)}
            />
        </div>
    );
};

export default Dashboard;
