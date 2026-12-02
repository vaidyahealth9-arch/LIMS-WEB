import React, { useCallback, useEffect, useState } from 'react';
import { Building2, GitBranch, KeyRound, Plus, Power, UserCheck, X } from 'lucide-react';
import {
    createPlatformUser,
    getGroupedOrganizationUsers,
    GroupedOrganizationUsers,
    PlatformOrganizationSummary,
    PlatformUserSummary,
    resetAdminPassword,
    togglePlatformUserActive,
} from '../../services/platformAdminApi';

interface OrgUsersTabProps {
    organization: PlatformOrganizationSummary;
}

const ROLE_OPTIONS = ['ADMIN', 'RECEPTIONIST', 'TECHNICIAN', 'DOCTOR', 'PATHOLOGIST'];

export const OrgUsersTab: React.FC<OrgUsersTabProps> = ({ organization }) => {
    const [grouped, setGrouped] = useState<GroupedOrganizationUsers | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [resetTarget, setResetTarget] = useState<PlatformUserSummary | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [savingReset, setSavingReset] = useState(false);

    const [showAddUser, setShowAddUser] = useState(false);
    const [targetOrgId, setTargetOrgId] = useState<number>(organization.id);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [selectedRole, setSelectedRole] = useState('TECHNICIAN');
    const [creatingUser, setCreatingUser] = useState(false);

    const loadUsers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getGroupedOrganizationUsers(organization.id);
            setGrouped(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load organization users');
        } finally {
            setLoading(false);
        }
    }, [organization.id]);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const handleToggleActive = async (user: PlatformUserSummary) => {
        setError(null);
        setNotice(null);
        try {
            await togglePlatformUserActive(user.id, !user.isActive);
            setNotice(`User '${user.username}' ${user.isActive ? 'disabled' : 'enabled'}.`);
            await loadUsers();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update user status');
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!resetTarget) return;
        setSavingReset(true);
        setError(null);
        setNotice(null);
        try {
            await resetAdminPassword(organization.id, newPassword, resetTarget.id);
            setNotice(`Password reset for '${resetTarget.username}'.`);
            setResetTarget(null);
            setNewPassword('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to reset password');
        } finally {
            setSavingReset(false);
        }
    };

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreatingUser(true);
        setError(null);
        setNotice(null);
        try {
            await createPlatformUser(organization.id, {
                targetOrganizationId: targetOrgId,
                username,
                password,
                roles: [selectedRole],
                firstName,
                lastName: lastName || undefined,
            });
            setNotice(`User '${username}' created.`);
            setShowAddUser(false);
            setUsername('');
            setPassword('');
            setFirstName('');
            setLastName('');
            await loadUsers();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to create user');
        } finally {
            setCreatingUser(false);
        }
    };

    const renderUserRows = (users: PlatformUserSummary[]) => {
        if (users.length === 0) {
            return (
                <div className="px-4 py-4 text-xs text-slate-400 italic">
                    No users assigned to this unit yet.
                </div>
            );
        }
        return (
            <div className="divide-y divide-slate-100">
                {users.map((u) => {
                    const fullName = [u.practitionerFirstName, u.practitionerLastName].filter(Boolean).join(' ') || '—';
                    const isSuperAdmin = (u.roles || []).some((r) => r.toUpperCase() === 'SUPER_ADMIN');
                    return (
                        <div key={u.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-slate-50/70">
                            <div className="flex items-center gap-3">
                                <UserCheck className={`w-4 h-4 flex-shrink-0 ${u.isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-semibold text-sm text-slate-900">{u.username}</span>
                                        {(u.roles || []).map((role) => (
                                            <span
                                                key={role}
                                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                                    role === 'ADMIN'
                                                        ? 'bg-cyan-100 text-cyan-800'
                                                        : 'bg-slate-100 text-slate-700'
                                                }`}
                                            >
                                                {role}
                                            </span>
                                        ))}
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                                u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                            }`}
                                        >
                                            {u.isActive ? 'Active' : 'Disabled'}
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-0.5">{fullName}</div>
                                </div>
                            </div>

                            {!isSuperAdmin && (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setResetTarget(u);
                                            setNewPassword('');
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                    >
                                        <KeyRound className="w-3.5 h-3.5" />
                                        Reset Password
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleToggleActive(u)}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                                            u.isActive
                                                ? 'border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100'
                                                : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                        }`}
                                    >
                                        <Power className="w-3.5 h-3.5" />
                                        {u.isActive ? 'Disable' : 'Enable'}
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-xs text-slate-500">
                    Users are grouped by parent organization and satellite branches.
                </p>
                <button
                    type="button"
                    onClick={() => {
                        setTargetOrgId(organization.id);
                        setShowAddUser(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700"
                >
                    <Plus className="w-3.5 h-3.5" />
                    Add User
                </button>
            </div>

            {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>
            )}
            {notice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{notice}</div>
            )}

            {loading || !grouped ? (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                    Loading grouped users...
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Parent Organization Users */}
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-cyan-600" />
                                <span className="font-bold text-sm text-slate-900">{grouped.organizationName}</span>
                                <span className="text-xs font-mono text-slate-500">({grouped.localIdentifierValue})</span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-100 text-cyan-800 uppercase">
                                    Parent Org
                                </span>
                            </div>
                            <span className="text-xs text-slate-500">{grouped.parentUsers.length} users</span>
                        </div>
                        {renderUserRows(grouped.parentUsers)}
                    </div>

                    {/* Satellite Branch Groups — deferred from this release
                    {grouped.branches.map((branch) => (
                        <div key={branch.branchId} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <GitBranch className="w-4 h-4 text-teal-600" />
                                    <span className="font-bold text-sm text-slate-900">{branch.branchName}</span>
                                    <span className="text-xs font-mono text-slate-500">({branch.localIdentifierValue})</span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 uppercase">
                                        {branch.isCollectionCentre ? 'Collection Centre' : 'Satellite Branch'}
                                    </span>
                                </div>
                                <span className="text-xs text-slate-500">{branch.users.length} users</span>
                            </div>
                            {renderUserRows(branch.users)}
                        </div>
                    ))}
                    */}
                </div>
            )}

            {/* Reset Password Modal */}
            {resetTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
                            <h4 className="text-sm font-bold text-slate-900">
                                Reset Password — {resetTarget.username}
                            </h4>
                            <button type="button" onClick={() => setResetTarget(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <form onSubmit={handleResetPassword} className="p-5 space-y-4 text-sm">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    New Password (min 6 characters)
                                </label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setResetTarget(null)} className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100">
                                    Cancel
                                </button>
                                <button type="submit" disabled={savingReset} className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60">
                                    {savingReset ? 'Resetting...' : 'Save Password'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Add User Modal */}
            {showAddUser && grouped && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
                            <h4 className="text-sm font-bold text-slate-900">Add User to {organization.organizationName}</h4>
                            <button type="button" onClick={() => setShowAddUser(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateUser} className="p-5 space-y-3.5 text-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Assign to Org / Branch</label>
                                    <select
                                        value={targetOrgId}
                                        onChange={(e) => setTargetOrgId(Number(e.target.value))}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        <option value={organization.id}>{organization.organizationName} (Parent Org)</option>
                                        {/* Satellite branch options deferred from this release
                                        {grouped.branches.map((b) => (
                                            <option key={b.branchId} value={b.branchId}>
                                                {b.branchName} ({b.localIdentifierValue})
                                            </option>
                                        ))}
                                        */}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">First Name *</label>
                                    <input type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                                    <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Username *</label>
                                    <input type="text" required minLength={3} value={username} onChange={(e) => setUsername(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                                    <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
                                    <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                                        {ROLE_OPTIONS.map((r) => (
                                            <option key={r} value={r}>{r}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                                <button type="button" onClick={() => setShowAddUser(false)} className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100">
                                    Cancel
                                </button>
                                <button type="submit" disabled={creatingUser} className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60">
                                    {creatingUser ? 'Creating...' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
