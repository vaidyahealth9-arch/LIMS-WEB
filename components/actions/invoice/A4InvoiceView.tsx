import React from 'react';
import Barcode from 'react-barcode';
import type { NormalizedInvoiceData } from '../../billing/billingUtils';
import { formatINR } from '../../billing/billingUtils';
import { BillStatusBadge } from '../../billing/BillStatusBadge';

export interface A4InvoiceViewProps {
    data: NormalizedInvoiceData;
    includeHeader: boolean;
    topMarginMm: number;
    bottomMarginMm?: number;
}

export const A4InvoiceView: React.FC<A4InvoiceViewProps> = ({
    data,
    includeHeader,
    topMarginMm,
    bottomMarginMm = 25,
}) => {
    return (
        <div className="print-a4-invoice bg-white w-full max-w-[780px] p-8 sm:p-10 rounded-2xl shadow-xl border border-slate-200 text-slate-900 font-sans select-text relative flex flex-col">
            <div className="flex-1">
            {/* Top Clinic Header or Pre-printed Clearance */}
            {includeHeader ? (
                <div>
                    {data.headerBanner ? (
                        <div className="w-full mb-4 rounded-xl overflow-hidden border border-slate-200">
                            <img
                                src={data.headerBanner}
                                alt={data.orgName}
                                className="w-full max-h-32 object-contain bg-slate-50"
                            />
                        </div>
                    ) : (
                        <div className="flex justify-between items-start pb-4 border-b-2 border-cyan-600">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-full bg-cyan-600 inline-block" />
                                    <h1 className="text-2xl font-black text-cyan-900 tracking-tight">
                                        {data.orgName}
                                    </h1>
                                </div>
                                <p className="text-xs text-cyan-700 font-semibold">{data.orgType}</p>
                                <p className="text-xs text-slate-600 font-medium">{data.orgAddress}</p>
                                <p className="text-xs text-slate-600 font-medium">
                                    Tel: <strong className="text-slate-800">{data.orgPhone}</strong> | Email:{' '}
                                    <strong className="text-slate-800">{data.orgEmail}</strong>
                                </p>
                                <p className="text-xs font-mono font-bold text-slate-700">
                                    GSTIN: {data.orgGstin}
                                </p>
                            </div>

                            <div className="text-right shrink-0">
                                <span className="inline-block px-3 py-1 bg-gradient-to-r from-cyan-600 to-teal-600 text-white font-bold text-xs uppercase tracking-widest rounded-md shadow-xs">
                                    Tax Invoice / Receipt
                                </span>
                                <p className="text-base font-black text-slate-900 mt-2 font-mono tracking-tight">
                                    {data.invoiceNumber}
                                </p>
                                <p className="text-xs text-slate-500 font-mono">
                                    {data.formattedDate} {data.formattedTime}
                                </p>
                                <div className="mt-2">
                                    <BillStatusBadge status={data.billStatus} size="sm" />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <>
                    <div
                        style={{ minHeight: `${topMarginMm}mm`, height: `${topMarginMm}mm` }}
                        className="border-b-2 border-dashed border-cyan-200 bg-cyan-50/40 rounded-xl mb-4 p-3 flex items-center justify-center text-center print:border-none print:bg-transparent"
                    >
                        <span className="text-[10px] uppercase font-bold text-cyan-700 tracking-wider print:hidden">
                            Pre-Printed Letterhead Clearance Area ({topMarginMm}mm) — Configured in Master Settings
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Invoice #
                            </span>
                            <span className="font-mono font-bold text-slate-900 text-sm">
                                {data.invoiceNumber}
                            </span>
                            <BillStatusBadge status={data.billStatus} size="sm" />
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-slate-600">
                            <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">
                                Date:
                            </span>
                            <span>
                                {data.formattedDate} {data.formattedTime}
                            </span>
                        </div>
                    </div>
                </>
            )}

            {/* Patient Demographics & Encounter Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4 p-4 rounded-xl bg-cyan-50/40 border border-cyan-100 text-xs">
                <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-700">
                        Patient Details
                    </p>
                    <p className="text-base font-extrabold text-slate-900">{data.patientName}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-slate-600 font-mono text-[11px]">
                        <span>
                            <strong className="text-slate-800">MRN:</strong> {data.patientMrn}
                        </span>
                        {data.patientAge && (
                            <span>
                                <strong className="text-slate-800">Age:</strong> {data.patientAge}
                            </span>
                        )}
                        {data.patientGender && (
                            <span>
                                <strong className="text-slate-800">Gender:</strong> {data.patientGender}
                            </span>
                        )}
                    </div>
                    {data.patientPhone && (
                        <p className="text-slate-600 font-mono text-[11px]">
                            <strong className="text-slate-800">Phone:</strong> {data.patientPhone}
                        </p>
                    )}
                </div>

                <div className="space-y-1 sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-cyan-100">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-700">
                        Encounter &amp; Referral
                    </p>
                    <p className="text-xs font-semibold text-slate-800">
                        <span className="text-slate-500">Ref Doctor:</span> {data.referringDoctor}
                    </p>
                    <p className="text-xs font-mono text-slate-700">
                        <span className="text-slate-500">Encounter / Visit:</span>{' '}
                        <strong className="text-slate-900">{data.encounterNo}</strong>
                    </p>
                    <p className="text-xs font-mono text-slate-700">
                        <span className="text-slate-500">Payment Mode:</span>{' '}
                        <strong className="text-slate-900">{data.paymentMode}</strong>
                    </p>
                </div>
            </div>

            {/* Line Items Table */}
            <table className="w-full border-collapse my-4 text-xs">
                <thead>
                    <tr className="bg-gradient-to-r from-cyan-700 to-teal-700 text-white uppercase text-[10px] tracking-wider font-semibold">
                        <th className="py-2.5 px-3 text-left w-12 rounded-tl-lg">#</th>
                        <th className="py-2.5 px-3 text-left">Test / Service Description</th>
                        <th className="py-2.5 px-3 text-left">Sample Type</th>
                        <th className="py-2.5 px-3 text-right">Standard Tariff</th>
                        <th className="py-2.5 px-3 text-right">Discount</th>
                        <th className="py-2.5 px-3 text-right rounded-tr-lg">Net Total</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 border-x border-b border-slate-200">
                    {data.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-cyan-50/30 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{item.description}</td>
                            <td className="py-2.5 px-3 text-slate-600 font-medium uppercase text-[11px]">
                                {item.sampleType || 'Specimen'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {formatINR(item.unitPrice)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-rose-600">
                                {item.discount > 0 ? `- ${formatINR(item.discount)}` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                                {formatINR(item.total)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Financial Summary & Barcode */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-3 border-t border-slate-200">
                <div className="space-y-2 max-w-[300px]">
                    <div className="p-2 border border-slate-200 rounded-lg bg-white inline-block shadow-2xs">
                        <Barcode value={data.invoiceNumber} width={1.2} height={36} fontSize={10} />
                    </div>
                    <div className="text-[10px] text-slate-500 leading-normal space-y-0.5">
                        <p className="font-semibold text-slate-700">Terms &amp; Statutory Notice:</p>
                        <p>1. Healthcare diagnostic services are exempt from GST under Notification No. 12/2017-CT(R).</p>
                        <p>2. Reports are available via secure portal VaidyaOne, please login using registered mobile number.</p>
                        <p className="italic text-[9px] text-slate-400 mt-1">
                            This is a computer generated invoice and requires no physical stamp.
                        </p>
                    </div>
                </div>

                <div className="w-full sm:w-72 space-y-1.5 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="flex justify-between text-slate-600">
                        <span>Gross Bill Amount:</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-800">
                            {formatINR(data.totalGross)}
                        </span>
                    </div>
                    {data.discountAmount > 0 && (
                        <div className="flex justify-between text-rose-600 font-semibold">
                            <span>Concession / Discount:</span>
                            <span className="font-mono tabular-nums">- {formatINR(data.discountAmount)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-slate-400 text-[10px]">
                        <span>GST (Exempted):</span>
                        <span className="font-mono">₹0.00 (0%)</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-300">
                        <span>Net Payable:</span>
                        <span className="font-mono tabular-nums text-cyan-900">
                            {formatINR(data.netPayable)}
                        </span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-bold">
                        <span>Paid Amount:</span>
                        <span className="font-mono tabular-nums">{formatINR(data.paidAmount)}</span>
                    </div>
                    <div className="flex justify-between font-black text-sm pt-1.5 border-t border-dashed border-slate-300">
                        <span className={data.dueAmount > 0 ? 'text-rose-700' : 'text-slate-700'}>
                            Balance Due:
                        </span>
                        <span
                            className={`font-mono tabular-nums ${
                                data.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                        >
                            {formatINR(data.dueAmount)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Payment History Breakdown */}
            {data.payments.length > 0 && (
                <div className="mt-4 rounded-xl border border-slate-200 overflow-hidden text-xs">
                    <div className="bg-slate-50 px-3 py-1.5 border-b border-slate-200 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                            Payment History ({data.payments.length} {data.payments.length === 1 ? 'Transaction' : 'Transactions'})
                        </span>
                    </div>
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-100 bg-white">
                                <th className="py-1.5 px-3 text-left font-semibold">Receipt #</th>
                                <th className="py-1.5 px-3 text-left font-semibold">Date &amp; Time</th>
                                <th className="py-1.5 px-3 text-left font-semibold">Mode</th>
                                <th className="py-1.5 px-3 text-right font-semibold">Amount Paid</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {data.payments.map((p, idx) => (
                                <tr key={idx}>
                                    <td className="py-1.5 px-3 font-mono text-[11px] font-semibold text-slate-700">
                                        {p.receiptNumber}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono text-[11px] text-slate-600">
                                        {p.formattedDate} {p.formattedTime}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono text-[11px] font-semibold text-cyan-800">
                                        {p.paymentMethod}
                                    </td>
                                    <td className="py-1.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                                        {formatINR(p.amount)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            </div>

            {/* Footer Signoff */}
            <div className="print-a4-footer mt-8 pt-4 border-t border-slate-200 flex justify-between items-end text-xs text-slate-500">
                <div>
                    <p className="font-bold text-slate-800">
                        Thank you for placing your trust in {data.orgName}.
                    </p>
                    <p className="text-[10px] text-slate-500">
                        For patient support or inquiries, email {data.orgEmail}
                    </p>
                </div>
                <div className="text-right">
                    <div className="h-10" />
                    <div className="border-t border-slate-400 pt-1">
                        <p className="font-bold uppercase tracking-wider text-[10px] text-slate-800">
                            Authorized Signatory
                        </p>
                        <p className="text-[9px] text-slate-500">Billing &amp; Accounts Desk</p>
                    </div>
                </div>
            </div>

            {!includeHeader && bottomMarginMm > 0 && (
                <div
                    style={{ minHeight: `${bottomMarginMm}mm`, height: `${bottomMarginMm}mm` }}
                    className="mt-4 border-t-2 border-dashed border-cyan-200 bg-cyan-50/40 rounded-xl p-2 flex items-center justify-center text-center print:border-none print:bg-transparent"
                >
                    <span className="text-[10px] uppercase font-bold text-cyan-700 tracking-wider print:hidden">
                        Pre-Printed Footer Clearance Area ({bottomMarginMm}mm) — Configured in Master Settings
                    </span>
                </div>
            )}
        </div>
    );
};
