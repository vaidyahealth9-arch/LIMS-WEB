import React from 'react';
import { Printer, Sparkles } from 'lucide-react';
import type { Encounter, ReportApprovalStatus, User } from '../../types';
import { formatDateTime } from '../../utils/formatters';

interface ReportApprovalBarProps {
    reportApprovalStatus: ReportApprovalStatus | null;
    isApprovalChecking: boolean;
    isSubmittingForVerification: boolean;
    isApprovingAsDoctor: boolean;
    isBrandingLoading: boolean;
    canSendForVerification: boolean;
    canApproveAsDoctor: boolean;
    isAdminUser: boolean;
    observationsCount: number;
    doctorUsers: User[];
    selectedApprovingPractitionerId: string;
    encounter: Encounter | null;
    onChangeDoctorId: (id: string) => void;
    onRefreshStatus: () => void;
    onSendForVerification: () => void;
    onDoctorApprove: () => void;
    onBack: () => void;
    onPrint: (type: 'regular' | 'smart') => void;
}

export const ReportApprovalBar: React.FC<ReportApprovalBarProps> = ({
    reportApprovalStatus,
    isApprovalChecking,
    isSubmittingForVerification,
    isApprovingAsDoctor,
    isBrandingLoading,
    canSendForVerification,
    canApproveAsDoctor,
    isAdminUser,
    observationsCount,
    doctorUsers,
    selectedApprovingPractitionerId,
    encounter,
    onChangeDoctorId,
    onRefreshStatus,
    onSendForVerification,
    onDoctorApprove,
    onBack,
    onPrint,
}) => (
    <div className="mt-8 space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-semibold text-gray-800">Doctor Approval Status</p>
                    <p className="text-xs text-gray-600 mt-1">
                        Report generation is allowed only after doctor verification and approval.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onRefreshStatus}
                    disabled={isApprovalChecking}
                    className="px-3 py-1.5 text-xs rounded-md bg-gray-100 hover:bg-gray-200 disabled:opacity-60"
                >
                    {isApprovalChecking ? 'Checking...' : 'Refresh'}
                </button>
            </div>
            <div className="mt-3">
                {reportApprovalStatus ? (
                    <div
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                            reportApprovalStatus.ready
                                ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                    >
                        {reportApprovalStatus.ready ? 'Clinically Locked (Approved)' : 'Approval Pending'}
                    </div>
                ) : (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                        Status unavailable
                    </div>
                )}
                <p className="text-xs text-gray-600 mt-2">
                    {reportApprovalStatus?.message || 'Approval check has not been run yet.'}
                </p>
                {reportApprovalStatus?.approvedDoctorName && (
                    <p className="text-xs text-gray-700 mt-1">
                        Approved by: <span className="font-semibold">{reportApprovalStatus.approvedDoctorName}</span>
                        {reportApprovalStatus.approvedAt ? ` on ${formatDateTime(reportApprovalStatus.approvedAt)}` : ''}
                    </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                    {canSendForVerification && (
                        <button
                            type="button"
                            onClick={onSendForVerification}
                            disabled={isSubmittingForVerification || observationsCount === 0}
                            className="px-3 py-1.5 text-xs rounded-md bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60"
                        >
                            {isSubmittingForVerification ? 'Sending...' : 'Send for Doctor Verification'}
                        </button>
                    )}
                    {canApproveAsDoctor && (
                        <div className="flex flex-col gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 min-w-[280px]">
                            {isAdminUser && (
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-emerald-700 mb-1">
                                        Approve as Doctor
                                    </label>
                                    <select
                                        value={selectedApprovingPractitionerId}
                                        onChange={(e) => onChangeDoctorId(e.target.value)}
                                        className="w-full rounded-md border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none"
                                    >
                                        {doctorUsers.length === 0 ? (
                                            <option value="">No doctors available</option>
                                        ) : (
                                            doctorUsers.map((doctor) => {
                                                const doctorName =
                                                    `${doctor.practitionerFirstName || ''} ${doctor.practitionerLastName || ''}`.trim() ||
                                                    doctor.username;
                                                const doctorPractitionerId = String(doctor.practitionerId ?? doctor.id);
                                                return (
                                                    <option key={doctor.id} value={doctorPractitionerId}>
                                                        {doctorName}
                                                    </option>
                                                );
                                            })
                                        )}
                                    </select>
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={onDoctorApprove}
                                disabled={isApprovingAsDoctor || observationsCount === 0 || (isAdminUser && doctorUsers.length === 0)}
                                className="px-3 py-1.5 text-xs rounded-md bg-green-600 text-white hover:bg-green-700 disabled:opacity-60"
                            >
                                {isApprovingAsDoctor ? 'Approving...' : 'Approve as Doctor'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>

        <div className="text-center space-y-3 pt-2">
            <div className="flex flex-wrap gap-3 justify-center">
                <button
                    onClick={onBack}
                    className="px-8 py-3 bg-gray-500 text-white font-semibold rounded-lg shadow-md hover:bg-gray-600 transition-all hover:shadow-lg cursor-pointer"
                >
                    Back
                </button>
                <button
                    onClick={() => onPrint('regular')}
                    disabled={isBrandingLoading || !encounter || isApprovalChecking}
                    title={!encounter ? 'Encounter details are required for printing' : 'Open Regular Report print preview'}
                    className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:from-cyan-600 hover:to-teal-700 flex items-center gap-2 cursor-pointer"
                >
                    <Printer className="w-4 h-4" />
                    <span>{isBrandingLoading ? 'Preparing...' : 'Regular Report'}</span>
                </button>
                <button
                    onClick={() => onPrint('smart')}
                    disabled={isBrandingLoading || !encounter || isApprovalChecking}
                    title={!encounter ? 'Encounter details are required for printing' : 'Open AI Smart Report print preview'}
                    className="px-8 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:from-purple-600 hover:to-indigo-700 flex items-center gap-2 cursor-pointer"
                >
                    <Sparkles className="w-4 h-4" />
                    <span>{isBrandingLoading ? 'Preparing...' : 'Smart Report'}</span>
                </button>
            </div>
            <p className="text-xs text-slate-500">
                Both options open the unified print preview where you can switch between <strong>With Header</strong> and{' '}
                <strong>Pre-printed Pad</strong> before printing.
            </p>
        </div>
    </div>
);
