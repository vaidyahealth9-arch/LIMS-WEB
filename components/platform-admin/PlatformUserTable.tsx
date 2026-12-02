import React from 'react';
import { PlatformUserSummary } from '../../services/platformAdminApi';

interface PlatformUserTableProps {
    users: PlatformUserSummary[];
    loading: boolean;
    onToggleActive: (user: PlatformUserSummary) => void;
}

export const PlatformUserTable: React.FC<PlatformUserTableProps> = ({
    users,
    loading,
    onToggleActive,
}) => {
    if (loading) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                Loading users...
            </div>
        );
    }

    if (users.length === 0) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No users match the current filters.
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        <tr>
                            <th className="px-4 py-3 text-left">User</th>
                            <th className="px-4 py-3 text-left">Organization</th>
                            <th className="px-4 py-3 text-left">Roles</th>
                            <th className="px-4 py-3 text-left">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {users.map((u) => {
                            const fullName = [u.practitionerFirstName, u.practitionerLastName].filter(Boolean).join(' ') || '—';
                            const isSuperAdmin = (u.roles || []).some((r) => r.toUpperCase() === 'SUPER_ADMIN');
                            return (
                                <tr key={u.id} className="hover:bg-slate-50/70">
                                    <td className="px-4 py-3">
                                        <div className="font-semibold text-slate-900">{u.username}</div>
                                        <div className="text-xs text-slate-500">{fullName}</div>
                                    </td>
                                    <td className="px-4 py-3 text-slate-700">
                                        {u.organizationName || `Org #${u.organizationId ?? '—'}`}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-1">
                                            {(u.roles || []).map((role) => (
                                                <span
                                                    key={role}
                                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                                        role === 'SUPER_ADMIN'
                                                            ? 'bg-purple-100 text-purple-800'
                                                            : role === 'ADMIN'
                                                            ? 'bg-cyan-100 text-cyan-800'
                                                            : 'bg-slate-100 text-slate-700'
                                                    }`}
                                                >
                                                    {role}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                                                u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                            }`}
                                        >
                                            {u.isActive ? 'Active' : 'Disabled'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {!isSuperAdmin && (
                                            <button
                                                type="button"
                                                onClick={() => onToggleActive(u)}
                                                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                            >
                                                {u.isActive ? 'Disable' : 'Enable'}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
