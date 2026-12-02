import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, CreditCard, Banknote, QrCode, Building, CheckCircle2, AlertCircle, Printer } from 'lucide-react';
import { recordPayment } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';

export interface PaymentRecordModalProps {
    isOpen: boolean;
    onClose: () => void;
    bill: any;
    onSuccess?: (updatedBill: any) => void;
    onPrintReceipt?: (bill: any) => void;
}

export const PaymentRecordModal: React.FC<PaymentRecordModalProps> = ({
    isOpen,
    onClose,
    bill,
    onSuccess,
    onPrintReceipt,
}) => {
    const { addNotification } = useNotifications();

    const netAmount = Number(bill?.netAmount || bill?.totalAmount || 0);
    const paidAmount = Number(bill?.paidAmount || 0);
    const initialDue = Math.max(0, netAmount - paidAmount);

    const [amountToPay, setAmountToPay] = useState<number>(initialDue);
    const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD' | 'NET_BANKING'>('CASH');
    const [referenceNumber, setReferenceNumber] = useState('');
    const [notes, setNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [recordedBill, setRecordedBill] = useState<any | null>(null);

    useEffect(() => {
        if (isOpen && bill) {
            const due = Math.max(0, Number(bill.netAmount || bill.totalAmount || 0) - Number(bill.paidAmount || 0));
            setAmountToPay(due);
            setPaymentMethod('CASH');
            setReferenceNumber('');
            setNotes('');
            setRecordedBill(null);
        }
    }, [isOpen, bill]);

    if (!isOpen || !bill) return null;

    const invoiceNo = bill.invoiceNumber || (bill.billId ? `INV-${bill.billId}` : `INV-${bill.id}`);
    const patientName = bill.patientName || 'Patient';
    const billId = String(bill.billId || bill.id);

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (amountToPay <= 0) {
            addNotification({ type: 'warning', title: 'Invalid Amount', message: 'Payment amount must be greater than zero.' });
            return;
        }

        setIsSubmitting(true);
        try {
            const paymentPayload = {
                amountPaid: amountToPay,
                paymentMethod,
                transactionReference: referenceNumber.trim() || undefined,
                notes: notes.trim() || undefined,
            };

            const updatedBill = await recordPayment(billId, paymentPayload);
            setRecordedBill(updatedBill);
            addNotification({
                type: 'success',
                title: 'Payment Recorded',
                message: `Successfully received ₹${amountToPay.toFixed(2)} via ${paymentMethod} for ${invoiceNo}.`,
            });

            if (onSuccess) {
                onSuccess(updatedBill);
            }
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Failed to record payment.';
            addNotification({ type: 'error', title: 'Payment Failed', message: msg });
            console.error('Payment record error:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[9000] overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 bg-gradient-to-r from-cyan-600 to-teal-600 text-white flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold">Record Payment</h3>
                        <p className="text-xs text-cyan-100 font-mono mt-0.5">
                            {invoiceNo} • {patientName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded-lg text-cyan-100 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                {recordedBill ? (
                    // Success View
                    <div className="p-6 text-center space-y-4">
                        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                            <CheckCircle2 className="w-10 h-10" />
                        </div>
                        <div>
                            <h4 className="text-xl font-bold text-slate-900">Payment Recorded Successfully!</h4>
                            <p className="text-sm text-slate-600 mt-1">
                                Received <span className="font-bold text-emerald-700">₹{amountToPay.toFixed(2)}</span> via {paymentMethod}
                            </p>
                            <p className="text-xs text-slate-500 font-mono mt-0.5">
                                Invoice: {invoiceNo}
                            </p>
                        </div>

                        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5 max-w-sm mx-auto">
                            <div className="flex justify-between text-slate-600">
                                <span>Total Bill:</span>
                                <span className="font-mono tabular-nums font-semibold">₹{netAmount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Total Received:</span>
                                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                                    ₹{(paidAmount + amountToPay).toFixed(2)}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-900 font-bold border-t pt-1">
                                <span>Remaining Due:</span>
                                <span className="font-mono tabular-nums text-rose-600">
                                    ₹{Math.max(0, initialDue - amountToPay).toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center justify-center gap-3 pt-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors"
                            >
                                Done
                            </button>
                            {onPrintReceipt && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onClose();
                                        onPrintReceipt(recordedBill);
                                    }}
                                    className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-2 transition-all"
                                >
                                    <Printer className="w-4 h-4" />
                                    <span>Print Receipt</span>
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    // Payment Entry Form
                    <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
                        {/* Financial Snapshot */}
                        <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-center">
                            <div>
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Bill</span>
                                <span className="text-sm font-bold text-slate-900 font-mono tabular-nums">₹{netAmount.toFixed(2)}</span>
                            </div>
                            <div>
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">Paid So Far</span>
                                <span className="text-sm font-bold text-emerald-700 font-mono tabular-nums">₹{paidAmount.toFixed(2)}</span>
                            </div>
                            <div>
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">Balance Due</span>
                                <span className="text-sm font-bold text-rose-600 font-mono tabular-nums">₹{initialDue.toFixed(2)}</span>
                            </div>
                        </div>

                        {/* Amount Input & Quick Presets */}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Payment Amount (₹) <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    max={initialDue > 0 ? initialDue : undefined}
                                    value={amountToPay}
                                    onChange={(e) => setAmountToPay(parseFloat(e.target.value) || 0)}
                                    className="w-full pl-8 pr-4 py-2 border-2 border-slate-200 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 font-mono tabular-nums"
                                    required
                                />
                            </div>

                            {initialDue > 0 && (
                                <div className="flex gap-2 mt-2">
                                    <button
                                        type="button"
                                        onClick={() => setAmountToPay(initialDue)}
                                        className="px-2.5 py-1 text-[11px] font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 rounded-md border border-cyan-200 transition-colors"
                                    >
                                        Full Balance (₹{initialDue.toFixed(2)})
                                    </button>
                                    {initialDue > 100 && (
                                        <button
                                            type="button"
                                            onClick={() => setAmountToPay(Number((initialDue / 2).toFixed(2)))}
                                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-300 transition-colors"
                                        >
                                            50% (₹{(initialDue / 2).toFixed(2)})
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Payment Method Selector */}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">Payment Method</label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {([
                                    { id: 'CASH', label: 'Cash', icon: Banknote },
                                    { id: 'UPI', label: 'UPI / QR', icon: QrCode },
                                    { id: 'CARD', label: 'Card', icon: CreditCard },
                                    { id: 'NET_BANKING', label: 'NetBanking', icon: Building },
                                ] as const).map((method) => {
                                    const Icon = method.icon;
                                    const isSelected = paymentMethod === method.id;
                                    return (
                                        <button
                                            key={method.id}
                                            type="button"
                                            onClick={() => setPaymentMethod(method.id)}
                                            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'bg-cyan-50 border-cyan-500 text-cyan-900 shadow-xs ring-2 ring-cyan-200 font-bold'
                                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                            }`}
                                        >
                                            <Icon className={`w-4 h-4 ${isSelected ? 'text-cyan-700' : 'text-slate-400'}`} />
                                            <span className="text-[11px]">{method.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Reference Number (conditional on electronic payment) */}
                        {paymentMethod !== 'CASH' && (
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    {paymentMethod === 'UPI' ? 'UPI Reference / UTR Number' : 'Transaction / Card Auth Number'}
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. 331409823451"
                                    value={referenceNumber}
                                    onChange={(e) => setReferenceNumber(e.target.value)}
                                    className="w-full px-3 py-1.5 text-xs border-2 border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 font-mono"
                                />
                            </div>
                        )}

                        {/* Notes */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Notes (Optional)</label>
                            <input
                                type="text"
                                placeholder="e.g. Received by receptionist / Cheque clearance pending"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
                            />
                        </div>

                        {/* Footer Buttons */}
                        <div className="pt-3 border-t border-slate-100 flex justify-end items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting || amountToPay <= 0}
                                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer active:scale-95"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>{isSubmitting ? 'Recording...' : `Confirm ₹${amountToPay.toFixed(2)}`}</span>
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>,
        document.body
    );
};
