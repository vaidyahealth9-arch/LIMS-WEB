import React from 'react';
import Barcode from 'react-barcode';
import type { NormalizedInvoiceData } from '../../billing/billingUtils';
import { formatINR } from '../../billing/billingUtils';

export interface ThermalReceiptViewProps {
    data: NormalizedInvoiceData;
    includeHeader: boolean;
    topMarginMm: number;
}

export const ThermalReceiptView: React.FC<ThermalReceiptViewProps> = ({
    data,
    includeHeader,
    topMarginMm,
}) => {
    return (
        <div className="print-thermal-receipt bg-white w-[300px] p-3 text-slate-900 font-mono text-[11px] leading-tight select-text">
            {includeHeader ? (
                <div className="text-center pb-2 border-b border-dashed border-slate-800 space-y-0.5">
                    <h2 className="text-sm font-black tracking-tight uppercase">{data.orgName}</h2>
                    <p className="text-[10px]">{data.orgAddress}</p>
                    <p className="text-[10px]">Ph: {data.orgPhone}</p>
                    <p className="text-[10px] font-bold">GSTIN: {data.orgGstin}</p>
                </div>
            ) : (
                <div
                    style={{ height: `${Math.max(15, topMarginMm / 2)}mm` }}
                    className="border-b border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400"
                >
                    [Pre-printed Stationery Header Area]
                </div>
            )}

            <div className="text-center py-1.5 border-b border-dashed border-slate-800">
                <span className="font-bold uppercase text-xs">*** TAX INVOICE &amp; RECEIPT ***</span>
            </div>

            <div className="py-2 border-b border-dashed border-slate-800 space-y-1 text-[10px]">
                <div className="flex justify-between">
                    <span>Invoice #:</span>
                    <span className="font-bold">{data.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                    <span>Date/Time:</span>
                    <span>
                        {data.formattedDate} {data.formattedTime}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span>Patient:</span>
                    <span className="font-bold truncate max-w-[170px]">{data.patientName}</span>
                </div>
                <div className="flex justify-between">
                    <span>MRN / Age / Sex:</span>
                    <span>
                        {data.patientMrn} {data.patientAge ? `• ${data.patientAge}` : ''}{' '}
                        {data.patientGender ? `• ${data.patientGender}` : ''}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span>Encounter:</span>
                    <span>{data.encounterNo}</span>
                </div>
                <div className="flex justify-between">
                    <span>Ref Doctor:</span>
                    <span className="truncate max-w-[160px]">{data.referringDoctor}</span>
                </div>
            </div>

            <div className="py-2 border-b border-dashed border-slate-800">
                <div className="flex justify-between font-bold pb-1 text-[10px] uppercase">
                    <span>Item / Test</span>
                    <span>Amount</span>
                </div>
                {data.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between py-0.5 text-[10px]">
                        <span className="truncate max-w-[190px]">
                            {idx + 1}. {item.description}
                        </span>
                        <span>{formatINR(item.total)}</span>
                    </div>
                ))}
            </div>

            <div className="py-2 border-b border-dashed border-slate-800 space-y-1 text-[10px]">
                <div className="flex justify-between">
                    <span>Subtotal / Gross:</span>
                    <span>{formatINR(data.totalGross)}</span>
                </div>
                {data.discountAmount > 0 && (
                    <div className="flex justify-between font-semibold">
                        <span>Concession / Discount:</span>
                        <span>- {formatINR(data.discountAmount)}</span>
                    </div>
                )}
                <div className="flex justify-between text-[9px] text-slate-600">
                    <span>GST (Healthcare - Exempt):</span>
                    <span>₹0.00 (0%)</span>
                </div>
                <div className="flex justify-between font-bold text-xs pt-1 border-t border-slate-800">
                    <span>Net Payable:</span>
                    <span>{formatINR(data.netPayable)}</span>
                </div>
                <div className="flex justify-between font-bold">
                    <span>Paid ({data.paymentMode}):</span>
                    <span>{formatINR(data.paidAmount)}</span>
                </div>
                {data.payments.length > 1 && (
                    <div className="pl-2 border-l border-slate-400 space-y-0.5 text-[9px] text-slate-700">
                        {data.payments.map((p, idx) => (
                            <div key={idx} className="flex justify-between">
                                <span>
                                    {p.formattedDate} ({p.paymentMethod})
                                </span>
                                <span>{formatINR(p.amount)}</span>
                            </div>
                        ))}
                    </div>
                )}
                <div className="flex justify-between font-bold text-xs pt-0.5">
                    <span>Balance Due:</span>
                    <span>{formatINR(data.dueAmount)}</span>
                </div>
            </div>

            <div className="text-center pt-2 space-y-1">
                <div className="flex justify-center my-1">
                    <Barcode
                        value={data.invoiceNumber}
                        width={1.0}
                        height={26}
                        fontSize={8}
                        displayValue={false}
                    />
                </div>
                <p className="text-[10px] font-bold">Thank you! Wishing you good health.</p>
                <p className="text-[8px] text-slate-500">Computer generated invoice • Vaidya LIMS</p>
            </div>
        </div>
    );
};
