import React from 'react';
import { UnifiedPrintModal } from './actions/UnifiedPrintModal';
import type { Bill } from '../types';

interface InvoiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    bill: Bill | any;
    organizationGstin?: string;
    formatCurrency?: (amount: number) => string;
}

/**
 * Unified InvoiceModal — Delegates directly to UnifiedPrintModal to ensure
 * a consistent, high-fidelity VaidyaMD printing and billing preview across all tabs.
 */
export const InvoiceModal: React.FC<InvoiceModalProps> = ({
    isOpen,
    onClose,
    bill,
}) => {
    return (
        <UnifiedPrintModal
            isOpen={isOpen}
            onClose={onClose}
            printType="bill"
            bill={bill}
        />
    );
};

export default InvoiceModal;
