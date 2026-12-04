import type { Organization } from '../../types';

export interface NormalizedInvoiceItem {
    description: string;
    sampleType?: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    total: number;
}

export interface NormalizedPaymentEntry {
    receiptNumber: string;
    amount: number;
    paymentMethod: string;
    formattedDate: string;
    formattedTime: string;
}

export interface NormalizedInvoiceData {
    orgName: string;
    orgType: string;
    orgAddress: string;
    orgPhone: string;
    orgEmail: string;
    orgGstin: string;
    headerBanner?: string;
    invoiceNumber: string;
    formattedDate: string;
    formattedTime: string;
    patientName: string;
    patientMrn: string;
    patientAge: string;
    patientGender: string;
    patientPhone: string;
    encounterNo: string;
    referringDoctor: string;
    items: NormalizedInvoiceItem[];
    totalGross: number;
    discountAmount: number;
    netPayable: number;
    paidAmount: number;
    dueAmount: number;
    paymentMode: string;
    billStatus: string;
    payments: NormalizedPaymentEntry[];
}

export const roundTo2 = (value: number): number =>
    Math.round((value + Number.EPSILON) * 100) / 100;

export const formatINR = (amount: number): string =>
    `₹${Number(amount || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

/**
 * Normalizes heterogeneous bill payloads (from BillList, createBill, or encounter lookups)
 * into a single consistent structure for A4 and Thermal invoice renderers.
 */
export function normalizeInvoiceBill(
    bill: any,
    organization?: Organization | null
): NormalizedInvoiceData {
    const orgName =
        organization?.organizationName ||
        (organization as any)?.name ||
        'VAIDYA DIAGNOSTIC LABORATORY';
    const orgType =
        organization?.orgType || 'Advanced Clinical Pathology & Diagnostic Services';
    const orgAddress = organization?.addressLine1
        ? `${organization.addressLine1}, ${organization.city || ''}, ${organization.state || ''} ${organization.postalCode || ''}`.trim()
        : (organization as any)?.address || 'Healthcare City, Main Diagnostic Campus, Mumbai';
    const orgPhone =
        organization?.contactPhone || (organization as any)?.phone || '+91 98765 43210';
    const orgEmail =
        organization?.contactEmail || (organization as any)?.email || 'billing@vaidyahealth.in';
    const orgGstin =
        organization?.gstin || (organization as any)?.gstNumber || '29AAAAA0000A1Z5';
    const headerBanner = organization?.reportHeaderImage;

    const invoiceNumber =
        bill.invoiceNumber || (bill.billId ? `INV-${bill.billId}` : `INV-${bill.id || '0001'}`);
    const rawDate = bill.invoiceDate || bill.createdAt || new Date().toISOString();
    const parsedDate = new Date(rawDate);
    const formattedDate = parsedDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
    const formattedTime = parsedDate.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
    });

    const patientName = bill.patientName || 'Walk-in Patient';
    const patientMrn = bill.patientMrn || bill.mrnId || bill.patientVid || 'MRN-000';
    const patientAge = bill.patientAge || (bill.age ? `${bill.age} Y` : '');
    const patientGender = bill.patientGender || bill.gender || '';
    const patientPhone = bill.patientPhone || bill.phone || '';
    const encounterNo =
        bill.localEncounterId || bill.localEncounterValue || bill.encounterId || '—';
    const referringDoctor =
        bill.referenceDoctor || bill.referringDoctor || bill.doctorName || 'Self / Direct Walk-in';

    let items: NormalizedInvoiceItem[] = [];

    if (bill.testItems && Array.isArray(bill.testItems) && bill.testItems.length > 0) {
        items = bill.testItems.map((item: any) => ({
            description: item.testName || item.name || 'Diagnostic Test',
            sampleType: item.sampleType || item.specimenTypeName,
            quantity: item.quantity || 1,
            unitPrice: Number(item.price || item.rate || 0),
            discount: Number(item.discount || 0),
            total: Number(item.total || item.netPrice || item.price || 0),
        }));
    } else if (bill.serviceRequests && Array.isArray(bill.serviceRequests) && bill.serviceRequests.length > 0) {
        items = bill.serviceRequests.flatMap((sr: any) =>
            (sr.requestedTests || sr.tests || []).map((t: any) => ({
                description: t.testName || t.name || 'Diagnostic Test',
                sampleType: sr.specimenTypeName || t.specimenTypeName,
                quantity: 1,
                unitPrice: Number(t.price || 0),
                discount: 0,
                total: Number(t.price || 0),
            }))
        );
    } else if (bill.tests && Array.isArray(bill.tests) && bill.tests.length > 0) {
        const count = bill.tests.length;
        const totalNet = Number(bill.netAmount || bill.totalAmount || 0);
        const perItem = count > 0 ? totalNet / count : totalNet;
        items = bill.tests.map((t: any) => ({
            description: typeof t === 'string' ? t : t.testName || t.name || 'Diagnostic Test',
            quantity: 1,
            unitPrice: perItem,
            discount: 0,
            total: perItem,
        }));
    }

    if (items.length === 0) {
        items = [
            {
                description: 'Consolidated Diagnostic Laboratory Services',
                quantity: 1,
                unitPrice: Number(bill.totalAmount || bill.netAmount || 0),
                discount: Number(bill.discountAmount || 0),
                total: Number(bill.netAmount || bill.totalAmount || 0),
            },
        ];
    }

    const totalGross = Number(
        bill.totalAmount ||
            bill.grossAmount ||
            items.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0)
    );
    const discountAmount = Number(
        bill.discountAmount || items.reduce((acc, it) => acc + it.discount, 0)
    );
    const netPayable = Number(bill.netAmount || totalGross - discountAmount);
    const paidAmount = Number(bill.paidAmount || 0);
    const dueAmount = Math.max(0, netPayable - paidAmount);
    const rawPayments: any[] = Array.isArray(bill.payments) ? bill.payments : [];
    const payments: NormalizedPaymentEntry[] = rawPayments.map((p: any, idx: number) => {
        const pDate = p?.paymentDate ? new Date(p.paymentDate) : parsedDate;
        return {
            receiptNumber: p?.receiptNumber || `${invoiceNumber}-P${idx + 1}`,
            amount: Number(p?.amount || 0),
            paymentMethod: String(p?.paymentMethod || 'CASH').toUpperCase(),
            formattedDate: pDate.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            }),
            formattedTime: pDate.toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
            }),
        };
    });

    const distinctModes = Array.from(new Set(payments.map((p) => p.paymentMethod).filter(Boolean)));
    const paymentMode =
        distinctModes.length > 1
            ? distinctModes.join(' + ')
            : distinctModes[0] || (bill.paymentMethod || bill.mode || 'CASH').toUpperCase();
    const billStatus =
        bill.status || (dueAmount <= 0 ? 'PAID' : paidAmount > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

    return {
        orgName,
        orgType,
        orgAddress,
        orgPhone,
        orgEmail,
        orgGstin,
        headerBanner,
        invoiceNumber,
        formattedDate,
        formattedTime,
        patientName,
        patientMrn,
        patientAge,
        patientGender,
        patientPhone,
        encounterNo,
        referringDoctor,
        items,
        totalGross,
        discountAmount,
        netPayable,
        paidAmount,
        dueAmount,
        paymentMode,
        billStatus,
        payments,
    };
}
