import React from 'react';

export interface StatusBadgeProps {
    status?: string | null;
    className?: string;
}

export const EncounterStatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
    const s = String(status || 'UNKNOWN').toUpperCase();

    switch (s) {
        case 'COMPLETED':
            return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 ${className}`}>
                    ● Completed
                </span>
            );
        case 'APPROVED':
            return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-200 ${className}`}>
                    ● Pathologist Approved
                </span>
            );
        case 'PENDING_VERIFICATION':
        case 'VERIFICATION':
            return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 ${className}`}>
                    ● Pending Verification
                </span>
            );
        case 'IN_PROGRESS':
            return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200 ${className}`}>
                    ● Processing / In Progress
                </span>
            );
        case 'ARRIVED':
            return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 ${className}`}>
                    ● Specimen Arrived
                </span>
            );
        case 'CANCELLED':
            return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200 ${className}`}>
                    ● Cancelled
                </span>
            );
        default:
            return (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 ${className}`}>
                    {status || 'Registered'}
                </span>
            );
    }
};

export const RoleBadge: React.FC<{ role?: string; className?: string }> = ({ role, className = '' }) => {
    const r = String(role || '').toUpperCase().replace(/^ROLE_/, '');

    switch (r) {
        case 'ADMIN':
            return (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200 ${className}`}>
                    Admin
                </span>
            );
        case 'PATHOLOGIST':
        case 'DOCTOR':
            return (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-100 text-cyan-800 border border-cyan-200 ${className}`}>
                    Pathologist / Doctor
                </span>
            );
        case 'TECHNICIAN':
            return (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 ${className}`}>
                    Lab Technician
                </span>
            );
        case 'RECEPTIONIST':
            return (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 ${className}`}>
                    Reception Desk
                </span>
            );
        default:
            return (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 ${className}`}>
                    {role || 'User'}
                </span>
            );
    }
};

export const PaymentBadge: React.FC<{ isSettled: boolean; dueAmount?: number; className?: string }> = ({
    isSettled,
    dueAmount = 0,
    className = '',
}) => {
    if (isSettled || dueAmount <= 0.001) {
        return (
            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}>
                Paid
            </span>
        );
    }

    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 ${className}`}>
            Due: ₹{dueAmount.toFixed(0)}
        </span>
    );
};
