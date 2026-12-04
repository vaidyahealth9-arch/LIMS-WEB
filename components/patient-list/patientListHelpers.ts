import { formatINR } from '../../utils/formatters';
import { normalizeRole } from '../../services/roleAccess';

export const getDueAmount = (bill: any): number => {
    const explicitDue = Number(bill?.dueAmount);
    if (Number.isFinite(explicitDue)) {
        return Math.max(0, explicitDue);
    }
    const net = Number(bill?.netAmount ?? bill?.totalAmount ?? 0);
    const paid = Number(bill?.paidAmount ?? 0);
    return Math.max(0, net - paid);
};

export const formatCurrency = (amount: unknown): string => formatINR(amount as number);

export const isBillSettledForUpdates = (bill: any): boolean => {
    if (!bill) return false;
    if (getDueAmount(bill) <= 0.0001) return true;
    const net = Number(bill?.netAmount ?? bill?.totalAmount ?? 0);
    const paid = Number(bill?.paidAmount ?? 0);
    return net > 0 && paid >= net;
};

export const getStoredUserRoles = (): string[] => {
    try {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) return [];
        const parsed = JSON.parse(storedUser);
        return Array.isArray(parsed?.roles)
            ? parsed.roles.map((r: unknown) => normalizeRole(String(r)))
            : [];
    } catch {
        return [];
    }
};
