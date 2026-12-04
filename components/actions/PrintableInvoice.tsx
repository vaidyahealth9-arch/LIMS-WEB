import React from 'react';
import type { Organization } from '../../types';
import { normalizeInvoiceBill } from '../billing/billingUtils';
import { ThermalReceiptView } from './invoice/ThermalReceiptView';
import { A4InvoiceView } from './invoice/A4InvoiceView';

export interface PrintableInvoiceProps {
    bill: any;
    organization?: Organization | null;
    format: 'a4' | 'thermal';
    includeHeader: boolean;
    topMarginMm?: number;
    bottomMarginMm?: number;
}

export const PrintableInvoice: React.FC<PrintableInvoiceProps> = ({
    bill,
    organization,
    format,
    includeHeader,
    topMarginMm = 35,
    bottomMarginMm = 25,
}) => {
    if (!bill) return null;

    const data = normalizeInvoiceBill(bill, organization);

    if (format === 'thermal') {
        return (
            <ThermalReceiptView
                data={data}
                includeHeader={includeHeader}
                topMarginMm={topMarginMm}
            />
        );
    }

    return (
        <A4InvoiceView
            data={data}
            includeHeader={includeHeader}
            topMarginMm={topMarginMm}
            bottomMarginMm={bottomMarginMm}
        />
    );
};
