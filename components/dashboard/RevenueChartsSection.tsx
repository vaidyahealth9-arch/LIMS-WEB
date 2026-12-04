import React from 'react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from 'recharts';
import { TrendingUp, FlaskConical } from 'lucide-react';
import type { DashboardTimescale, DashboardTopTest } from '../../types';
import { formatCompactCurrency, formatCurrency, type RevenueChartPoint } from './dashboardUtils';

interface RevenueChartsSectionProps {
    revenueData: RevenueChartPoint[];
    topTests: DashboardTopTest[];
    timescale: DashboardTimescale;
    trendText: string;
    isLoading: boolean;
}

export const RevenueChartsSection: React.FC<RevenueChartsSectionProps> = ({
    revenueData,
    topTests,
    timescale,
    trendText,
    isLoading,
}) => {
    const periodLabel = timescale === 1 ? 'Today' : `${timescale} Days`;

    return (
        <div className="space-y-4">
            {!isLoading && (
                <div className="rounded-xl border border-cyan-200/80 bg-gradient-to-r from-cyan-50/80 to-teal-50/70 px-4 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0">
                        <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-[11px] uppercase tracking-wider text-cyan-800 font-semibold">
                            Revenue Insight
                        </p>
                        <p className="text-xs font-medium text-cyan-950">{trendText}</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">
                                Billed vs. Collected Trajectory ({periodLabel})
                            </h3>
                            <p className="text-xs text-slate-500">
                                Comparing gross invoiced amount against actual collections
                            </p>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="h-[290px] bg-slate-100 animate-pulse rounded-lg" />
                    ) : revenueData.length === 0 ? (
                        <div className="h-[290px] flex items-center justify-center text-xs text-slate-400">
                            No billing data recorded for this period.
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height={290}>
                            <AreaChart data={revenueData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="limsBilledGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0891b2" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#0891b2" stopOpacity={0.02} />
                                    </linearGradient>
                                    <linearGradient id="limsCollectedGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="name"
                                    stroke="#94a3b8"
                                    style={{ fontSize: '11px' }}
                                    interval={timescale <= 7 ? 0 : 'preserveStartEnd'}
                                    minTickGap={16}
                                />
                                <YAxis
                                    stroke="#94a3b8"
                                    style={{ fontSize: '11px' }}
                                    width={74}
                                    tickFormatter={formatCompactCurrency}
                                />
                                <Tooltip
                                    formatter={(value: number, name: string) => [formatCurrency(value), name]}
                                    contentStyle={{
                                        backgroundColor: 'white',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '8px',
                                        fontSize: '12px',
                                    }}
                                />
                                <Legend wrapperStyle={{ fontSize: '12px' }} />
                                <Area
                                    type="monotone"
                                    dataKey="Billed"
                                    stroke="#0891b2"
                                    strokeWidth={2.5}
                                    fill="url(#limsBilledGrad)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="Collected"
                                    stroke="#10b981"
                                    strokeWidth={2.5}
                                    fill="url(#limsCollectedGrad)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </div>

                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                    <div className="mb-4">
                        <h3 className="text-sm font-bold text-slate-900">
                            Top Ordered Tests ({periodLabel})
                        </h3>
                        <p className="text-xs text-slate-500">
                            Most frequently requested diagnostic tests
                        </p>
                    </div>

                    {isLoading ? (
                        <div className="h-[290px] bg-slate-100 animate-pulse rounded-lg" />
                    ) : topTests.length === 0 ? (
                        <div className="h-[290px] flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                            <FlaskConical className="w-7 h-7 text-slate-300" />
                            <span>No test orders in this period</span>
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height={290}>
                            <BarChart
                                data={topTests}
                                layout="vertical"
                                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                                <XAxis type="number" allowDecimals={false} stroke="#94a3b8" style={{ fontSize: '11px' }} />
                                <YAxis
                                    type="category"
                                    dataKey="testName"
                                    width={118}
                                    stroke="#64748b"
                                    style={{ fontSize: '11px' }}
                                    tickFormatter={(val: string) => (val.length > 16 ? `${val.slice(0, 15)}…` : val)}
                                />
                                <Tooltip
                                    formatter={(value: number) => [`${value} orders`, 'Volume']}
                                    contentStyle={{
                                        backgroundColor: 'white',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '8px',
                                        fontSize: '12px',
                                    }}
                                />
                                <Bar dataKey="orderCount" fill="#0d9488" radius={[0, 6, 6, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>
        </div>
    );
};
