import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
    Receipt,
    X,
    User,
    Calendar,
    Layers,
    Clock,
    Banknote,
    QrCode,
    CreditCard,
} from 'lucide-react';
import type { BillableTest, Encounter, ServiceRequest } from '../../types';
import {
    createBill,
    getBillableDetailsForEncounter,
    getServiceRequestById,
    getBillsByEncounter,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import { UnifiedPrintModal } from '../actions/UnifiedPrintModal';
import { BillCreatedSuccessView } from './BillCreatedSuccessView';
import { BillSettlementCard } from './BillSettlementCard';
import { formatINR } from './billingUtils';

export interface CreateBillModalProps {
    isOpen: boolean;
    onClose: () => void;
    encounter: Encounter | null;
    onBillCreated?: (createdBill?: any) => void;
}

const PAYMENT_METHODS = [
    { id: 'CASH', label: 'Cash', icon: Banknote },
    { id: 'UPI', label: 'UPI / QR', icon: QrCode },
    { id: 'CARD', label: 'Card', icon: CreditCard },
] as const;

export const CreateBillModal: React.FC<CreateBillModalProps> = ({
    isOpen,
    onClose,
    encounter,
    onBillCreated,
}) => {
    const { addNotification } = useNotifications();

    const [billedTests, setBilledTests] = useState<BillableTest[]>([]);
    const [resolvedEncounterNumber, setResolvedEncounterNumber] = useState<string>('');
    const [serviceRequestIds, setServiceRequestIds] = useState<number[]>([]);
    const [fullServiceRequests, setFullServiceRequests] = useState<ServiceRequest[]>([]);
    const [createdBill, setCreatedBill] = useState<any | null>(null);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

    const [isDuePayment, setIsDuePayment] = useState(true);
    const [alreadyPaid, setAlreadyPaid] = useState(0);
    const [discount, setDiscount] = useState(0);
    const [discountMode, setDiscountMode] = useState<'PERCENT' | 'AMOUNT'>('PERCENT');
    const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD'>('CASH');
    const [paidAmount, setPaidAmount] = useState<number | string>(0);
    const [notes, setNotes] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen || !encounter) return;

        const fetchDetails = async () => {
            try {
                const details = await getBillableDetailsForEncounter(encounter.id.toString());
                if (details?.localEncounterId) {
                    setResolvedEncounterNumber(details.localEncounterId);
                }
                const allTests = details.serviceRequests.flatMap((sr) => sr.tests);
                const ids = details.serviceRequests.map((sr) => sr.serviceRequestId);
                setBilledTests(allTests);
                setServiceRequestIds(ids);

                const fetchedServiceRequests = await Promise.all(
                    ids.map((id) => getServiceRequestById(id.toString()))
                );
                setFullServiceRequests(fetchedServiceRequests);
            } catch (error) {
                console.error('Failed to fetch billable details:', error);
            }
        };

        const fetchExistingBills = async () => {
            try {
                const bills = await getBillsByEncounter(encounter.id.toString());
                const totalPaid = bills.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
                setAlreadyPaid(totalPaid);
            } catch (err) {
                console.error('Failed to fetch existing bills for encounter:', err);
                setAlreadyPaid(0);
            }
        };

        setResolvedEncounterNumber('');
        fetchDetails();
        fetchExistingBills();

        setDiscount(0);
        setDiscountMode('PERCENT');
        setPaymentMethod('CASH');
        setPaidAmount(0);
        setNotes('');
        setDueDate('');
        setCreatedBill(null);
        setIsPrintModalOpen(false);
        setIsDuePayment(true);
    }, [isOpen, encounter]);

    if (!isOpen || !encounter) return null;

    const totalAmount = billedTests.reduce((sum, test) => sum + test.price, 0);
    const safeDiscount = Number.isFinite(discount) ? Math.max(0, discount) : 0;
    const discountAmountValue =
        discountMode === 'PERCENT'
            ? Math.min(totalAmount, totalAmount * (Math.min(100, safeDiscount) / 100))
            : Math.min(totalAmount, safeDiscount);
    const discountPercentageValue =
        totalAmount > 0 ? Math.min(100, (discountAmountValue / totalAmount) * 100) : 0;
    const netPayable = Math.max(0, totalAmount - discountAmountValue - alreadyPaid);
    const handleDiscountModeChange = (nextMode: 'PERCENT' | 'AMOUNT') => {
        if (nextMode === discountMode) return;
        if (nextMode === 'AMOUNT') {
            setDiscount(Number(discountAmountValue.toFixed(2)));
        } else {
            setDiscount(Number(discountPercentageValue.toFixed(2)));
        }
        setDiscountMode(nextMode);
    };
    const currentPaidNum = isDuePayment ? Number(paidAmount || 0) : netPayable;
    const remainingBalance = Math.max(0, netPayable - currentPaidNum);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (serviceRequestIds.length === 0) {
            addNotification({
                type: 'warning',
                title: 'No Service Requests',
                message: 'This encounter has no service requests to bill.',
            });
            return;
        }

        if (isDuePayment) {
            if (isNaN(currentPaidNum) || currentPaidNum <= 0) {
                addNotification({
                    type: 'warning',
                    title: 'Invalid Payment Amount',
                    message: 'Amount paying now is mandatory and must be greater than zero.',
                });
                return;
            }
            if (currentPaidNum > netPayable) {
                addNotification({
                    type: 'warning',
                    title: 'Amount Exceeds Total',
                    message: `Amount paying now cannot exceed net payable (${formatINR(netPayable)}).`,
                });
                return;
            }
        }

        const billData = {
            encounterId: encounter.id,
            serviceRequestIds,
            discountType: discountMode,
            discountPercentage: Number(discountPercentageValue.toFixed(2)),
            discountAmount: Number(discountAmountValue.toFixed(2)),
            initialPaymentMethod: paymentMethod,
            initialPaidAmount: currentPaidNum,
            notes,
            dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
            testItems: billedTests.map((t) => ({ testName: t.testName, price: t.price })),
        };

        setIsSubmitting(true);
        try {
            const responseBill = await createBill(billData);
            const enrichedBill = {
                ...responseBill,
                patientName: responseBill?.patientName || encounter.patientName,
                patientMrn: responseBill?.patientMrn || encounter.mrnId,
                localEncounterId: responseBill?.localEncounterId || encounter.localEncounterValue,
                referenceDoctor: responseBill?.referenceDoctor || encounter.referenceDoctor,
                testItems: responseBill?.testItems || billData.testItems,
                totalAmount: responseBill?.totalAmount ?? totalAmount,
                netAmount: responseBill?.netAmount ?? netPayable,
                paidAmount: responseBill?.paidAmount ?? currentPaidNum,
                paymentMethod: responseBill?.paymentMethod || paymentMethod,
            };
            setCreatedBill(enrichedBill);
            addNotification({
                type: 'success',
                title: 'Bill Created',
                message: `Bill generated for ${encounter.patientName} (${formatINR(netPayable)}).`,
            });
            onBillCreated?.(enrichedBill);
        } catch (error) {
            console.error('Failed to create bill:', error);
            addNotification({
                type: 'error',
                title: 'Bill Creation Failed',
                message: error instanceof Error ? error.message : 'Failed to create bill.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (createdBill) {
        return (
            <>
                <BillCreatedSuccessView
                    encounter={encounter}
                    encounterNumber={encounter.localEncounterValue || resolvedEncounterNumber || `ENC-${encounter.id.toString().padStart(6, '0')}`}
                    fullServiceRequests={fullServiceRequests}
                    netPayable={netPayable}
                    paidAmount={currentPaidNum}
                    remainingBalance={remainingBalance}
                    paymentMethod={paymentMethod}
                    onClose={onClose}
                    onPrintInvoice={() => setIsPrintModalOpen(true)}
                />
                {isPrintModalOpen && (
                    <UnifiedPrintModal
                        isOpen={isPrintModalOpen}
                        onClose={() => setIsPrintModalOpen(false)}
                        printType="bill"
                        bill={createdBill}
                    />
                )}
            </>
        );
    }

    return createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs overflow-y-auto h-full w-full z-[9000] flex items-center justify-center p-4">
            <div className="relative mx-auto bg-white w-full max-w-5xl shadow-2xl rounded-2xl border border-slate-200 overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-cyan-600 to-teal-600 px-6 py-4 flex justify-between items-center text-white">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
                            <Receipt className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight">Create Billing Statement</h2>
                            <p className="text-cyan-100 text-xs font-mono">
                                Encounter #{encounter.localEncounterValue || resolvedEncounterNumber || `ENC-${encounter.id.toString().padStart(6, '0')}`}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-cyan-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Patient Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-cyan-700 shrink-0">
                                <User className="w-6 h-6" />
                            </div>
                            <div className="flex-1 grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Patient Name</p>
                                    <p className="text-sm font-bold text-slate-900">{encounter.patientName}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">UHID / MRN</p>
                                    <p className="text-sm font-bold text-cyan-700 font-mono uppercase">{encounter.mrnId}</p>
                                </div>
                            </div>
                        </div>
                        <div className="p-4 rounded-xl bg-cyan-50/70 border border-cyan-100 flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-cyan-700 shrink-0" />
                            <div>
                                <p className="text-[10px] font-bold text-cyan-700 uppercase tracking-wider">Encounter Date</p>
                                <p className="text-sm font-bold text-slate-900">
                                    {new Date(encounter.date).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                    })}
                                </p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Billed Items Table */}
                        <div className="rounded-xl border border-slate-200 overflow-hidden">
                            <table className="min-w-full divide-y divide-slate-200 text-sm">
                                <thead className="bg-slate-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider w-12">#</th>
                                        <th className="px-4 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider">Test / Diagnostic Package</th>
                                        <th className="px-4 py-3 text-right text-[11px] font-bold text-slate-500 uppercase tracking-wider">Standard Price</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-100">
                                    {billedTests.map((item, index) => {
                                        const isPackage = item.sourceType === 'PACKAGE';
                                        const rowKey = isPackage
                                            ? `pkg-${item.packageId ?? index}`
                                            : `test-${item.testId ?? index}`;
                                        return (
                                            <tr key={rowKey} className="hover:bg-slate-50/70 transition-colors">
                                                <td className="px-4 py-3 text-xs font-mono text-slate-400 align-top">{index + 1}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center flex-wrap gap-2">
                                                        <span className="font-semibold text-slate-800">{item.testName}</span>
                                                        {isPackage && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-700 border border-teal-200 rounded-full">
                                                                <Layers className="w-3 h-3" />
                                                                Package
                                                            </span>
                                                        )}
                                                    </div>
                                                    {isPackage && item.includedTests && item.includedTests.length > 0 && (
                                                        <p className="text-xs text-slate-500 mt-1">
                                                            Includes: {item.includedTests.join(', ')}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 align-top">
                                                    {formatINR(item.price)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                            {/* Payment Configuration */}
                            <div className="lg:col-span-3 space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Payment Method</label>
                                    <div className="grid grid-cols-3 gap-2.5">
                                        {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => {
                                            const selected = paymentMethod === id;
                                            return (
                                                <button
                                                    key={id}
                                                    type="button"
                                                    onClick={() => setPaymentMethod(id)}
                                                    className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs transition-all cursor-pointer ${
                                                        selected
                                                            ? 'bg-cyan-50 border-cyan-500 text-cyan-900 ring-2 ring-cyan-200 font-bold'
                                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 font-medium'
                                                    }`}
                                                >
                                                    <Icon className={`w-4 h-4 ${selected ? 'text-cyan-700' : 'text-slate-400'}`} />
                                                    <span>{label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Reference Notes</label>
                                    <input
                                        type="text"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Optional billing remarks..."
                                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3.5 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                                    />
                                </div>

                                <div className="p-4 rounded-xl bg-cyan-50/50 border border-cyan-200 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-7 h-7 rounded-lg bg-cyan-600 flex items-center justify-center text-white">
                                                <Clock className="w-4 h-4" />
                                            </div>
                                            <h4 className="text-xs font-bold text-cyan-950">Payment Schedule</h4>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={isDuePayment}
                                                onChange={() => setIsDuePayment(!isDuePayment)}
                                                className="sr-only peer"
                                            />
                                            <div className="w-10 h-5 bg-slate-300 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-600" />
                                            <span className="ml-2.5 text-xs font-semibold text-slate-700">Partial / Due Payment</span>
                                        </label>
                                    </div>

                                    {isDuePayment && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                                            <div>
                                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                    Amount Paying Now <span className="text-rose-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        value={paidAmount === 0 ? '' : paidAmount}
                                                        onChange={(e) => setPaidAmount(Number(e.target.value))}
                                                        placeholder="0.00"
                                                        className="w-full bg-white border border-cyan-200 rounded-xl py-2 pl-7 pr-3 text-sm font-bold text-slate-900 font-mono focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tentative Due Date</label>
                                                <input
                                                    type="date"
                                                    value={dueDate}
                                                    onChange={(e) => setDueDate(e.target.value)}
                                                    className="w-full bg-white border border-cyan-200 rounded-xl py-2 px-3 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-cyan-500"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="lg:col-span-2">
                                <BillSettlementCard
                                    totalAmount={totalAmount}
                                    alreadyPaid={alreadyPaid}
                                    discount={discount}
                                    discountMode={discountMode}
                                    onDiscountChange={setDiscount}
                                    onDiscountModeChange={handleDiscountModeChange}
                                    discountAmountValue={discountAmountValue}
                                    discountPercentageValue={discountPercentageValue}
                                    netPayable={netPayable}
                                    isDuePayment={isDuePayment}
                                    remainingBalance={remainingBalance}
                                    isSubmitting={isSubmitting}
                                    onClose={onClose}
                                />
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>,
        document.body
    );
};
