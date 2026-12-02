import React, { useState, useMemo } from 'react';
import type { User, Organization, UserCreateRequest, UserUpdateRequest, UserRole } from '../../types';
import { addUser, updateUser, deleteUser, toggleUserActiveStatus } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import DataTable, { DataTableColumn } from '../common/DataTable';
import {
    Users,
    UserPlus,
    Search,
    Shield,
    CheckCircle2,
    XCircle,
    Edit2,
    Trash2,
    Download,
    Key,
    Lock,
    UserCheck,
    Filter,
} from 'lucide-react';

interface UsersSettingsTabProps {
    users: User[];
    organizations: Organization[];
    onRefresh: () => void;
}

const roleBadgeStyles: Record<string, string> = {
    ADMIN: 'bg-rose-50 text-rose-700 border-rose-200',
    PATHOLOGIST: 'bg-purple-50 text-purple-700 border-purple-200',
    DOCTOR: 'bg-purple-50 text-purple-700 border-purple-200',
    TECHNICIAN: 'bg-amber-50 text-amber-700 border-amber-200',
    RECEPTIONIST: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const escapeCsv = (value: string | number | boolean | null | undefined): string => {
    if (value === null || value === undefined) return '';
    const normalized = String(value).replace(/"/g, '""');
    return /[",\n]/.test(normalized) ? `"${normalized}"` : normalized;
};

export const UsersSettingsTab: React.FC<UsersSettingsTabProps> = ({
    users,
    organizations,
    onRefresh,
}) => {
    const { addNotification } = useNotifications();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRole, setFilterRole] = useState<string>('all');
    const [filterStatus, setFilterStatus] = useState<string>('all');

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [form, setForm] = useState({
        practitionerFirstName: '',
        practitionerLastName: '',
        practitionerGender: 'male' as 'male' | 'female' | 'other' | 'unknown',
        practitionerDateOfBirth: '',
        username: '',
        password: '',
        role: 'TECHNICIAN',
        organizationId: organizations[0]?.id ? String(organizations[0].id) : '',
        isActive: true,
    });

    const filteredUsers = useMemo(() => {
        return users.filter((u) => {
            const matchesSearch =
                u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (u.practitionerFirstName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (u.practitionerLastName || '').toLowerCase().includes(searchTerm.toLowerCase());

            const userRoles = u.roles || [];
            const matchesRole =
                filterRole === 'all' ||
                userRoles.some((r) => r.toUpperCase() === filterRole.toUpperCase());

            const matchesStatus =
                filterStatus === 'all' ||
                (filterStatus === 'active' && u.isActive) ||
                (filterStatus === 'inactive' && !u.isActive);

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, searchTerm, filterRole, filterStatus]);

    const handleOpenAddModal = () => {
        setIsEditMode(false);
        setSelectedUser(null);
        setForm({
            practitionerFirstName: '',
            practitionerLastName: '',
            practitionerGender: 'male',
            practitionerDateOfBirth: '',
            username: '',
            password: '',
            role: 'TECHNICIAN',
            organizationId: organizations[0]?.id ? String(organizations[0].id) : '',
            isActive: true,
        });
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (user: User) => {
        setIsEditMode(true);
        setSelectedUser(user);
        setForm({
            practitionerFirstName: user.practitionerFirstName || '',
            practitionerLastName: user.practitionerLastName || '',
            practitionerGender: user.practitionerGender || 'unknown',
            practitionerDateOfBirth: user.practitionerDateOfBirth ? String(user.practitionerDateOfBirth).slice(0, 10) : '',
            username: user.username,
            password: '',
            role: user.roles?.[0] || 'TECHNICIAN',
            organizationId: user.organizationId ? String(user.organizationId) : (organizations[0]?.id ? String(organizations[0].id) : ''),
            isActive: user.isActive ?? true,
        });
        setIsModalOpen(true);
    };

    const handleSaveUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            if (isEditMode && selectedUser) {
                const updatePayload: UserUpdateRequest = {
                    roles: [form.role],
                    isActive: form.isActive,
                    practitionerFirstName: form.practitionerFirstName.trim() || undefined,
                    practitionerLastName: form.practitionerLastName.trim() || undefined,
                    practitionerGender: form.practitionerGender,
                    practitionerDateOfBirth: form.practitionerDateOfBirth || undefined,
                };
                if (form.password.trim()) {
                    updatePayload.newPassword = form.password.trim();
                }
                await updateUser(selectedUser.id, updatePayload);
                addNotification({
                    type: 'success',
                    title: 'User Updated',
                    message: `User ${selectedUser.username} updated successfully.`,
                });
            } else {
                if (!form.username.trim() || !form.password.trim()) {
                    addNotification({
                        type: 'error',
                        title: 'Validation Error',
                        message: 'Username and password are required for new users.',
                    });
                    setIsSubmitting(false);
                    return;
                }
                const createPayload: UserCreateRequest = {
                    practitionerFirstName: form.practitionerFirstName.trim() || form.username.trim(),
                    practitionerLastName: form.practitionerLastName.trim() || undefined,
                    practitionerGender: form.practitionerGender,
                    practitionerDateOfBirth: form.practitionerDateOfBirth || undefined,
                    username: form.username.trim(),
                    password: form.password.trim(),
                    roles: [form.role],
                    organizationId: Number(form.organizationId) || (organizations[0]?.id ?? 1),
                    isActive: form.isActive,
                };
                await addUser(createPayload);
                addNotification({
                    type: 'success',
                    title: 'User Created',
                    message: `User ${form.username} created successfully.`,
                });
            }

            setIsModalOpen(false);
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Operation Failed',
                message: err.message || 'Failed to save user.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleToggleActive = async (user: User) => {
        if (user.roles?.includes('ADMIN')) {
            addNotification({
                type: 'error',
                title: 'Action Prohibited',
                message: 'Administrator accounts cannot be deactivated.',
            });
            return;
        }

        try {
            await toggleUserActiveStatus(user.id);
            addNotification({
                type: 'success',
                title: 'Status Updated',
                message: `User ${user.username} is now ${user.isActive ? 'Inactive' : 'Active'}.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Toggle Failed',
                message: err.message || 'Failed to update user status.',
            });
        }
    };

    const handleDeleteUser = async (user: User) => {
        if (user.roles?.includes('ADMIN')) {
            addNotification({
                type: 'error',
                title: 'Action Prohibited',
                message: 'Administrator accounts cannot be deleted.',
            });
            return;
        }

        if (!window.confirm(`Are you sure you want to permanently delete user "${user.username}"?`)) {
            return;
        }

        try {
            await deleteUser(user.id);
            addNotification({
                type: 'success',
                title: 'User Deleted',
                message: `User "${user.username}" deleted successfully.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Delete Failed',
                message: err.message || 'Failed to delete user.',
            });
        }
    };

    const handleExportCsv = () => {
        const headers = ['User ID', 'Username', 'Full Name', 'Role', 'Organization', 'Status'];
        const rows = filteredUsers.map((u) => [
            escapeCsv(u.id),
            escapeCsv(u.username),
            escapeCsv([u.practitionerFirstName, u.practitionerLastName].filter(Boolean).join(' ') || u.username),
            escapeCsv(u.roles?.join(', ') || 'NONE'),
            escapeCsv(u.organizationName || 'N/A'),
            escapeCsv(u.isActive ? 'Active' : 'Inactive'),
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `vaidya_lims_staff_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">Staff & Role-Based Access Control</h3>
                            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 text-cyan-800">
                                {users.length} Total Users
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Manage laboratory personnel accounts, credentials, and functional security roles (Admin, Pathologist, Technician, Receptionist).
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs"
                        >
                            <Download className="w-4 h-4 text-slate-500" />
                            Export CSV
                        </button>
                        <button
                            type="button"
                            onClick={handleOpenAddModal}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-cyan-600 to-teal-600 rounded-xl hover:from-cyan-700 hover:to-teal-700 shadow-sm transition-all"
                        >
                            <UserPlus className="w-4 h-4" />
                            Add Staff Member
                        </button>
                    </div>
                </div>

                {/* Search & Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Search staff by username or practitioner name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none transition-colors"
                        />
                    </div>

                    <div className="flex gap-2">
                        <select
                            value={filterRole}
                            onChange={(e) => setFilterRole(e.target.value)}
                            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-cyan-500 outline-none"
                        >
                            <option value="all">All Roles</option>
                            <option value="ADMIN">Admin</option>
                            <option value="PATHOLOGIST">Pathologist / Doctor</option>
                            <option value="TECHNICIAN">Technician</option>
                            <option value="RECEPTIONIST">Receptionist</option>
                        </select>

                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-cyan-500 outline-none"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active Only</option>
                            <option value="inactive">Inactive Only</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Users Table */}
            <DataTable
                className="rounded-2xl border-slate-200/80 shadow-xs"
                columns={[
                    {
                        key: 'staffMember',
                        header: 'Staff Member',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 text-xs',
                        filterValue: (u) =>
                            [u.practitionerFirstName, u.practitionerLastName].filter(Boolean).join(' ') || u.username,
                        render: (u) => {
                            const fullName =
                                [u.practitionerFirstName, u.practitionerLastName].filter(Boolean).join(' ') || u.username;
                            return (
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-cyan-100 text-cyan-800 font-bold flex items-center justify-center text-xs">
                                        {fullName.substring(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                        <span className="font-semibold text-slate-900 block">{fullName}</span>
                                        <span className="text-[11px] text-slate-400">ID: #{u.id}</span>
                                    </div>
                                </div>
                            );
                        },
                    },
                    {
                        key: 'username',
                        header: 'Username',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 font-mono text-slate-600 text-xs',
                        filterValue: (u) => u.username,
                        render: (u) => u.username,
                    },
                    {
                        key: 'role',
                        header: 'Assigned Role',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (u) => (u.roles?.[0] || 'TECHNICIAN').toUpperCase(),
                        render: (u) => {
                            const primaryRole = (u.roles?.[0] || 'TECHNICIAN').toUpperCase();
                            return (
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${roleBadgeStyles[primaryRole] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                                    {primaryRole}
                                </span>
                            );
                        },
                    },
                    {
                        key: 'organization',
                        header: 'Organization / Branch',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 text-slate-600 text-xs',
                        filterValue: (u) => u.organizationName || 'Central Lab',
                        render: (u) => u.organizationName || 'Central Lab',
                    },
                    {
                        key: 'loginAccess',
                        header: 'Login Access',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (u) => (u.isActive ? 'Active' : 'Disabled'),
                        render: (u) => {
                            const isAdmin = u.roles?.includes('ADMIN');
                            return (
                                <button
                                    type="button"
                                    disabled={isAdmin}
                                    onClick={() => handleToggleActive(u)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                                        u.isActive
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                    } ${isAdmin ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                                >
                                    {u.isActive ? (
                                        <>
                                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                            Active
                                        </>
                                    ) : (
                                        <>
                                            <XCircle className="w-3 h-3 text-rose-600" />
                                            Disabled
                                        </>
                                    )}
                                </button>
                            );
                        },
                    },
                    {
                        key: 'actions',
                        header: 'Actions',
                        align: 'right',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterable: false,
                        sortable: false,
                        render: (u) => {
                            const isAdmin = u.roles?.includes('ADMIN');
                            return (
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleOpenEditModal(u)}
                                        className="p-1.5 text-slate-500 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                                        title="Edit User / Change Password"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    {!isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteUser(u)}
                                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                            title="Delete User"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            );
                        },
                    },
                ] as DataTableColumn<User>[]}
                rows={filteredUsers}
                rowKey={(u) => String(u.id)}
                emptyState={
                    <div className="text-center py-12 text-slate-400 text-xs">
                        <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        No staff members match the selected criteria.
                    </div>
                }
            />

            {/* Add / Edit User Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
                    <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                            <div className="flex items-center gap-2">
                                <Users className="w-5 h-5 text-cyan-600" />
                                <h4 className="text-sm font-bold text-slate-900">
                                    {isEditMode ? `Edit Staff Member (${selectedUser?.username})` : 'Register New Staff Member'}
                                </h4>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSaveUser} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                                    <input
                                        type="text"
                                        placeholder="Dr. Rajesh"
                                        value={form.practitionerFirstName}
                                        onChange={(e) => setForm({ ...form, practitionerFirstName: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                                    <input
                                        type="text"
                                        placeholder="Sharma"
                                        value={form.practitionerLastName}
                                        onChange={(e) => setForm({ ...form, practitionerLastName: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Username <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        required
                                        disabled={isEditMode}
                                        placeholder="dr.rajesh"
                                        value={form.username}
                                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        {isEditMode ? 'New Password (leave blank to keep)' : 'Password *'}
                                    </label>
                                    <input
                                        type="password"
                                        required={!isEditMode}
                                        placeholder="••••••••"
                                        value={form.password}
                                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Functional Role <span className="text-red-500">*</span></label>
                                    <select
                                        disabled={isEditMode && selectedUser?.roles?.includes('ADMIN')}
                                        value={form.role}
                                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                    >
                                        <option value="ADMIN">ADMIN (Full Admin Access)</option>
                                        <option value="PATHOLOGIST">PATHOLOGIST (Sign & Approve Reports)</option>
                                        <option value="TECHNICIAN">TECHNICIAN (Result Entry & Accessioning)</option>
                                        <option value="RECEPTIONIST">RECEPTIONIST (Billing & Registration)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Organization / Branch</label>
                                    <select
                                        value={form.organizationId}
                                        onChange={(e) => setForm({ ...form, organizationId: e.target.value })}
                                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                                    >
                                        {organizations.map((org) => (
                                            <option key={org.id} value={org.id}>
                                                {org.organizationName} {org.parentLab ? '(Collection Centre)' : '(Main Lab)'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                                    <input
                                        type="checkbox"
                                        checked={form.isActive}
                                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                                        disabled={isEditMode && selectedUser?.roles?.includes('ADMIN')}
                                        className="rounded text-cyan-600 focus:ring-cyan-500"
                                    />
                                    Allow login access to LIMS
                                </label>

                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="px-5 py-2 text-xs font-semibold text-white bg-cyan-600 rounded-xl hover:bg-cyan-700 disabled:opacity-50 transition-colors shadow-sm"
                                    >
                                        {isSubmitting ? 'Saving...' : isEditMode ? 'Update Staff Member' : 'Create Account'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersSettingsTab;
