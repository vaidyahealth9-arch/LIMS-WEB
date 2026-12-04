import type { DashboardData, DashboardTimescale, DashboardWeeklyRevenueItem } from '../../types';

export interface RevenueChartPoint {
    name: string;
    Billed: number;
    Collected: number;
}

export const formatCurrency = (value: number): string =>
    `₹${Math.round(Number(value || 0)).toLocaleString('en-IN')}`;

export const formatCompactCurrency = (value: number): string =>
    `₹${Intl.NumberFormat('en-IN', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(Number(value || 0))}`;

export const formatDateLabel = (dateValue: string, withDay: boolean = true): string => {
    const date = new Date(`${dateValue}T00:00:00`);
    if (Number.isNaN(date.getTime())) return dateValue;
    return new Intl.DateTimeFormat('en-IN', {
        day: withDay ? '2-digit' : undefined,
        month: 'short',
    }).format(date);
};

export const buildRevenueChartData = (
    dailyRevenue: DashboardWeeklyRevenueItem[],
    timescale: DashboardTimescale
): RevenueChartPoint[] => {
    const normalized = dailyRevenue.map((item) => ({
        date: String(item.date),
        billed: Number(item.revenue || 0),
        collected: Number(item.collected ?? item.revenue ?? 0),
    }));

    if (timescale === 1 || timescale === 7) {
        return normalized.map((item) => ({
            name: formatDateLabel(item.date, true),
            Billed: item.billed,
            Collected: item.collected,
        }));
    }

    if (timescale === 30) {
        const weeklyBuckets: RevenueChartPoint[] = [];
        for (let i = 0; i < normalized.length; i += 7) {
            const chunk = normalized.slice(i, i + 7);
            if (chunk.length === 0) continue;
            weeklyBuckets.push({
                name: `${formatDateLabel(chunk[0].date, true)} - ${formatDateLabel(chunk[chunk.length - 1].date, true)}`,
                Billed: chunk.reduce((sum, item) => sum + item.billed, 0),
                Collected: chunk.reduce((sum, item) => sum + item.collected, 0),
            });
        }
        return weeklyBuckets;
    }

    const monthMap = new Map<string, { billed: number; collected: number; date: string }>();
    normalized.forEach((item) => {
        const monthKey = item.date.substring(0, 7);
        const existing = monthMap.get(monthKey);
        if (existing) {
            existing.billed += item.billed;
            existing.collected += item.collected;
        } else {
            monthMap.set(monthKey, {
                billed: item.billed,
                collected: item.collected,
                date: `${monthKey}-01`,
            });
        }
    });

    return Array.from(monthMap.values()).map((entry) => ({
        name: formatDateLabel(entry.date, false),
        Billed: entry.billed,
        Collected: entry.collected,
    }));
};

export const calculatePeriodTrendText = (
    periodRevenue: DashboardWeeklyRevenueItem[],
    timescale: DashboardTimescale
): string => {
    if (timescale === 1) {
        const todayItem = periodRevenue[0];
        const billed = Number(todayItem?.revenue || 0);
        const collected = Number(todayItem?.collected ?? billed);
        if (billed <= 0) return 'No billing recorded yet today.';
        const rate = Math.round((collected / billed) * 100);
        return `Today's collection rate is ${rate}% (${formatCurrency(collected)} collected of ${formatCurrency(billed)} billed).`;
    }

    if (periodRevenue.length < 2) {
        return 'Not enough data to compute period trend.';
    }

    const midpoint = Math.floor(periodRevenue.length / 2);
    const firstHalfSum = periodRevenue
        .slice(0, midpoint)
        .reduce((sum, item) => sum + Number(item.revenue || 0), 0);
    const secondHalfSum = periodRevenue
        .slice(midpoint)
        .reduce((sum, item) => sum + Number(item.revenue || 0), 0);

    if (firstHalfSum <= 0 && secondHalfSum <= 0) {
        return `No billing activity recorded in the last ${timescale} days.`;
    }
    if (firstHalfSum <= 0 && secondHalfSum > 0) {
        return `Billing ramped up to ${formatCurrency(secondHalfSum)} in the second half of this ${timescale}d window.`;
    }

    const changePct = ((secondHalfSum - firstHalfSum) / firstHalfSum) * 100;
    const direction = changePct >= 0 ? 'up' : 'down';
    return `Billing is ${direction} ${Math.abs(changePct).toFixed(1)}% in the recent half vs. the prior half (${timescale}d).`;
};

export const exportDashboardCsv = (data: DashboardData, timescale: DashboardTimescale): void => {
    const rows: (string | number)[][] = [
        ['Metric', 'Value'],
        ['Timescale (Days)', timescale],
        ['New Patients Today', data.newPatientsToday],
        ['Total Registered Patients', data.totalPatients ?? 0],
        ['Revenue Billed Today (INR)', data.revenueToday],
        ['Cash Collected Today (INR)', data.collectedToday ?? 0],
        ['Pending Service Requests', data.pendingServiceRequests],
        ['Urgent Pending Requests', data.urgentPendingCount ?? 0],
        ['Completed Today', data.completedToday ?? 0],
        ['Average TAT (Hours)', Number(data.averageTat || 0).toFixed(1)],
        ['Period Billed (INR)', data.totalBilled ?? 0],
        ['Period Collected (INR)', data.totalCollected ?? 0],
        ['Pending Dues (INR)', data.pendingDues ?? 0],
        ['Collection Efficiency (%)', data.collectionEfficiencyPct ?? 0],
        [],
        ['Date', 'Billed (INR)', 'Collected (INR)', 'Bills'],
        ...(data.weeklyRevenue || []).map((d) => [
            d.date,
            Number(d.revenue || 0),
            Number(d.collected ?? d.revenue ?? 0),
            d.billCount ?? 0,
        ]),
    ];

    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Vaidya_LIMS_Dashboard_${timescale}d_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
