export const normalizeRole = (role: string): string => String(role || '').toUpperCase().replace(/^ROLE_/, '');

export const normalizeRoles = (roles: string[] = []): string[] => roles.map(normalizeRole);

const isDoctorLikeRole = (roles: string[] = []): boolean => {
    const normalized = normalizeRoles(roles);
    return normalized.includes('DOCTOR') || normalized.includes('PATHOLOGIST');
};

const isAdminRole = (roles: string[] = []): boolean => normalizeRoles(roles).includes('ADMIN');

export const isSuperAdminRole = (roles: string[] = []): boolean => normalizeRoles(roles).includes('SUPER_ADMIN');

const STAFF_COMMON_PATHS = new Set([
    '/register-patient',
    '/walkin-queue',
    '/patient-list',
    '/billing',
    '/entry-verify',
    '/encounter',
    '/create-tests',
    '/view-observations',
    '/patient-data',
]);

export const canAccessPathForRoles = (path: string, roles: string[] = []): boolean => {
    const normalizedPath = path === '' ? '/' : path;
    const normalized = normalizeRoles(roles);

    if (normalizedPath === '/platform-admin') {
        return isSuperAdminRole(roles);
    }

    if (isSuperAdminRole(roles) && !isAdminRole(roles)) {
        return false;
    }

    if (isAdminRole(roles)) {
        return true;
    }

    if (isDoctorLikeRole(roles)) {
        return normalizedPath === '/entry-verify' || normalizedPath === '/view-observations';
    }

    if (normalized.includes('RECEPTIONIST') || normalized.includes('TECHNICIAN') || normalized.includes('LAB_TECHNICIAN')) {
        return STAFF_COMMON_PATHS.has(normalizedPath);
    }

    if (normalized.includes('ACCOUNTANT')) {
        return normalizedPath === '/billing' || normalizedPath === '/patient-list';
    }

    return false;
};

export const getDefaultPathForRoles = (roles: string[] = []): string => {
    if (isSuperAdminRole(roles) && !isAdminRole(roles)) {
        return '/platform-admin';
    }

    if (isAdminRole(roles)) {
        return '/';
    }

    if (isDoctorLikeRole(roles)) {
        return '/entry-verify';
    }

    return '/patient-list';
};
