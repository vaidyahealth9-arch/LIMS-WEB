import React from 'react';

interface BillingWorkflowStepperProps {
    hasBill: boolean;
    hasPayment: boolean;
    isSettled: boolean;
    onCreateOrEditBill: () => void;
    onRecordPayment?: () => void;
    onViewBill?: () => void;
}

export const BillingWorkflowStepper: React.FC<BillingWorkflowStepperProps> = ({
    hasBill,
    hasPayment,
    isSettled,
    onCreateOrEditBill,
    onRecordPayment,
    onViewBill,
}) => {
    const steps = [
        {
            label: hasBill ? 'Generated' : 'Generate',
            active: !hasBill,
            completed: hasBill,
            onClick: onCreateOrEditBill,
        },
        {
            label: 'Payment',
            active: hasBill && !isSettled,
            completed: hasPayment || isSettled,
            onClick: onRecordPayment,
        },
        {
            label: 'Settled',
            active: isSettled,
            completed: isSettled,
            onClick: onViewBill,
        },
    ] as const;

    return (
        <div className="flex flex-col justify-between flex-1 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    Billing Lifecycle
                </p>
                <div className="flex items-start w-full">
                    {steps.map((step, index) => {
                        const isClickable = Boolean(step.onClick) && (step.active || step.completed);
                        return (
                            <React.Fragment key={step.label}>
                                <div className="flex flex-col items-center gap-1.5 min-w-[60px]">
                                    <button
                                        type="button"
                                        onClick={step.onClick}
                                        disabled={!isClickable}
                                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                            step.completed
                                                ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-200'
                                                : step.active
                                                    ? 'bg-white border-2 border-cyan-600 text-cyan-700 ring-4 ring-cyan-50'
                                                    : 'bg-slate-100 border border-slate-200 text-slate-400'
                                        } ${isClickable ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-not-allowed'}`}
                                    >
                                        {step.completed ? (
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                            </svg>
                                        ) : (
                                            index + 1
                                        )}
                                    </button>
                                    <span
                                        className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                                            step.completed || step.active ? 'text-slate-700' : 'text-slate-400'
                                        }`}
                                    >
                                        {step.label}
                                    </span>
                                </div>
                                {index < steps.length - 1 && (
                                    <div
                                        className={`flex-1 h-[2px] mt-4 mx-1.5 transition-colors ${
                                            step.completed ? 'bg-emerald-300' : 'bg-slate-200'
                                        }`}
                                    />
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            {/* Explicit Primary Action CTA */}
            <div className="flex flex-col gap-2">
                {!hasBill ? (
                    <button
                        type="button"
                        onClick={onCreateOrEditBill}
                        className="w-full rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-all cursor-pointer"
                    >
                        Generate Bill
                    </button>
                ) : !isSettled ? (
                    <div className="grid grid-cols-2 gap-2">
                        {onRecordPayment && (
                            <button
                                type="button"
                                onClick={onRecordPayment}
                                className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-3 py-2.5 text-xs font-bold shadow-sm transition-all cursor-pointer"
                            >
                                Record Payment
                            </button>
                        )}
                        {onViewBill && (
                            <button
                                type="button"
                                onClick={onViewBill}
                                className="rounded-xl border border-cyan-300 bg-white hover:bg-cyan-50 text-cyan-800 px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer"
                            >
                                View Bill
                            </button>
                        )}
                    </div>
                ) : (
                    onViewBill && (
                        <button
                            type="button"
                            onClick={onViewBill}
                            className="w-full rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 px-4 py-2.5 text-xs font-bold shadow-2xs transition-all cursor-pointer"
                        >
                            View & Print Settled Bill
                        </button>
                    )
                )}
            </div>
        </div>
    );
};
