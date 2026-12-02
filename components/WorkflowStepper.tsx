import React from 'react';

export interface StepperProps {
    status: string;
    hasTests?: boolean;
    billStatus?: string;
    currentStep?: number;
    theme?: 'light' | 'dark';
    variant?: 'default' | 'compact';
}

const steps = [
    { id: 'registration', label: 'Registration' },
    { id: 'ordering', label: 'Ordering' },
    { id: 'billing', label: 'Billing' },
    { id: 'in-lab', label: 'In-Lab' },
    { id: 'verification', label: 'Verification' },
    { id: 'report', label: 'Report' }
];

export const WorkflowStepper: React.FC<StepperProps> = ({
    status,
    hasTests,
    billStatus,
    theme = 'dark',
    variant = 'default'
}) => {
    const normalizedStatus = String(status || '')
        .toUpperCase()
        .replace(/-/g, '_')
        .replace(/\s+/g, '_');

    const isWorkflowComplete = normalizedStatus === 'APPROVED' || normalizedStatus === 'COMPLETED';

    let activeStep = 0;
    if (hasTests) activeStep = 1;
    if (billStatus === 'DUE' || billStatus === 'PARTIALLY_PAID') activeStep = 2;
    if (billStatus === 'PAID') activeStep = 3;
    if (normalizedStatus === 'IN_PROGRESS') activeStep = 3;
    if (normalizedStatus === 'PENDING_VERIFICATION') activeStep = 4;
    if (normalizedStatus === 'APPROVED' || normalizedStatus === 'COMPLETED') activeStep = 5;

    const isDark = theme === 'dark';

    // Compact mode for dense table rows (PatientList, BillList)
    if (variant === 'compact') {
        const currentStepObj = steps[activeStep] || steps[0];
        return (
            <div className="flex items-center gap-2 py-1 max-w-[280px]">
                <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap uppercase tracking-wider ${
                        isWorkflowComplete
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : activeStep >= 3
                            ? 'bg-cyan-100 text-cyan-800 border border-cyan-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                >
                    {isWorkflowComplete ? 'Completed' : currentStepObj.label}
                </span>
                <div className="flex-1 flex items-center gap-1">
                    {steps.map((step, idx) => {
                        const isStepDone = isWorkflowComplete ? idx <= activeStep : idx < activeStep;
                        const isStepActive = !isWorkflowComplete && idx === activeStep;
                        return (
                            <div
                                key={step.id}
                                title={`Step ${idx + 1}: ${step.label}`}
                                className={`h-1.5 flex-1 rounded-full transition-all ${
                                    isStepDone
                                        ? 'bg-emerald-500'
                                        : isStepActive
                                        ? 'bg-cyan-600 ring-2 ring-cyan-200'
                                        : 'bg-slate-200'
                                }`}
                            />
                        );
                    })}
                </div>
                <span className="text-[10px] font-mono text-slate-500 font-semibold tabular-nums">
                    {isWorkflowComplete ? 6 : activeStep + 1}/6
                </span>
            </div>
        );
    }

    // Default rich banner view
    const progressPercent = Math.min(100, Math.max(0, (activeStep / (steps.length - 1)) * 100));

    return (
        <div className="w-full py-2 px-1 select-none">
            <div className="relative flex items-start justify-between w-full">
                {/* Connecting track aligned exactly with circle centers (center = 16px from top) */}
                <div
                    className={`absolute left-5 right-5 top-4 -translate-y-1/2 h-[3px] rounded-full overflow-hidden ${
                        isDark ? 'bg-white/20' : 'bg-slate-200'
                    }`}
                >
                    <div
                        className="h-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 transition-all duration-500"
                        style={{ width: `${isWorkflowComplete ? 100 : progressPercent}%` }}
                    />
                </div>

                {/* Steps with circles and non-overlapping labels */}
                {steps.map((step, index) => {
                    const isCompleted = isWorkflowComplete ? index <= activeStep : index < activeStep;
                    const isActive = !isWorkflowComplete && index === activeStep;

                    return (
                        <div key={step.id} className="relative z-10 flex flex-col items-center flex-1">
                            {/* Circle */}
                            <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 shadow-sm ${
                                    isCompleted
                                        ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                                        : isActive
                                        ? isDark
                                            ? 'bg-white text-cyan-900 ring-4 ring-white/30 scale-110 shadow-md font-extrabold'
                                            : 'bg-cyan-600 text-white ring-4 ring-cyan-100 scale-110 shadow-md font-extrabold'
                                        : isDark
                                        ? 'bg-cyan-950/70 text-cyan-200/60 border border-white/20'
                                        : 'bg-white text-slate-400 border-2 border-slate-200'
                                }`}
                            >
                                {isCompleted ? (
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                    </svg>
                                ) : (
                                    index + 1
                                )}
                            </div>

                            {/* Label: Normal flow layout, properly spaced, never clipped */}
                            <div className="mt-2 text-center px-1">
                                <span
                                    className={`inline-block text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                                        isActive
                                            ? isDark
                                                ? 'text-white font-extrabold drop-shadow-xs bg-white/20 px-2 py-0.5 rounded-full'
                                                : 'text-cyan-900 font-extrabold bg-cyan-100/80 px-2 py-0.5 rounded-full'
                                            : isCompleted
                                            ? isDark
                                                ? 'text-emerald-200 font-semibold'
                                                : 'text-emerald-700 font-semibold'
                                            : isDark
                                            ? 'text-cyan-100/60'
                                            : 'text-slate-400'
                                    }`}
                                >
                                    {step.label}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
