import React from 'react';
import { formatINR } from './billingUtils';

export type DiscountMode = 'PERCENT' | 'AMOUNT';

export interface BillSettlementCardProps {
    totalAmount: number;
    alreadyPaid: number;
    discount: number;
    discountMode: DiscountMode;
    onDiscountChange: (value: number) => void;
    onDiscountModeChange: (mode: DiscountMode) => void;
    discountAmountValue: number;
    discountPercentageValue: number;
    netPayable: number;
    isDuePayment: boolean;
    remainingBalance: number;
    isSubmitting: boolean;
    onClose: () => void;
}

export const BillSettlementCard: React.FC<BillSettlementCardProps> = ({
    totalAmount,
    alreadyPaid,
    discount,
    discountMode,
    onDiscountChange,
    onDiscountModeChange,
    discountAmountValue,
    discountPercentageValue,
    netPayable,
    isDuePayment,
    remainingBalance,
    isSubmitting,
    onClose,
}) => {
    const maxInput = discountMode === 'PERCENT' ? 100 : Math.max(0, totalAmount);
    return (
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-3">
                <h3 className="text-[11px] font-bold text-cyan-800 uppercase tracking-wider">
                    Final Settlement
                </h3>

                <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between items-center">
                        <span className="text-slate-600 font-medium">Subtotal Amount</span>
                        <span className="font-mono font-bold text-slate-900">{formatINR(totalAmount)}</span>
                    </div>
                    {alreadyPaid > 0 && (
                        <div className="flex justify-between items-center">
                            <span className="text-emerald-700 font-medium">Already Settled</span>
                            <span className="font-mono font-bold text-emerald-700">- {formatINR(alreadyPaid)}</span>
                        </div>
                    )}
                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center gap-2">
                            <div className="flex items-center gap-2">
                                <span className="text-slate-600 font-medium">Discount</span>
                                <div className="inline-flex rounded-lg border border-slate-300 bg-white overflow-hidden">
                                    <button
                                        type="button"
                                        onClick={() => onDiscountModeChange('PERCENT')}
                                        className={`px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                                            discountMode === 'PERCENT'
                                                ? 'bg-cyan-600 text-white'
                                                : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                        aria-label="Discount by percentage"
                                    >
                                        %
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDiscountModeChange('AMOUNT')}
                                        className={`px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                                            discountMode === 'AMOUNT'
                                                ? 'bg-cyan-600 text-white'
                                                : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                        aria-label="Discount by amount"
                                    >
                                        ₹
                                    </button>
                                </div>
                            </div>
                            <input
                                type="number"
                                min={0}
                                max={maxInput}
                                step="any"
                                value={discount}
                                onChange={(e) => onDiscountChange(Number(e.target.value))}
                                className="w-24 bg-white border border-slate-300 rounded-lg py-1 px-2.5 text-right text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-cyan-500"
                            />
                        </div>
                        {discountAmountValue > 0 && (
                            <div className="flex justify-end text-[10px] font-mono text-emerald-700">
                                {discountMode === 'PERCENT'
                                    ? `= -${formatINR(discountAmountValue)}`
                                    : `= ${discountPercentageValue.toFixed(2)}% off`}
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-2">
                    <div className="flex justify-between items-end">
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Net Payable</span>
                        <span className="text-2xl font-extrabold font-mono text-cyan-900">
                            {formatINR(netPayable)}
                        </span>
                    </div>
                    {isDuePayment && (
                        <div className="flex justify-between items-center pt-2 border-t border-dashed border-slate-300">
                            <span className="text-xs font-semibold text-rose-700">Remaining Balance</span>
                            <span className="text-sm font-bold font-mono text-rose-600">
                                {formatINR(remainingBalance)}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 transition-colors cursor-pointer"
                >
                    Discard
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer"
                >
                    {isSubmitting ? 'Finalizing...' : 'Finalize Bill'}
                </button>
            </div>
        </div>
    );
};
