import React from 'react';

interface PhrFetchPanelProps {
    phrMobile: string;
    phrAccessCode: string;
    isPhrFetching: boolean;
    onPhrMobileChange: (value: string) => void;
    onPhrAccessCodeChange: (value: string) => void;
    onFetchFromPhr: () => void;
}

export const PhrFetchPanel: React.FC<PhrFetchPanelProps> = ({
    phrMobile,
    phrAccessCode,
    isPhrFetching,
    onPhrMobileChange,
    onPhrAccessCodeChange,
    onFetchFromPhr,
}) => {
    const canFetch = !isPhrFetching && phrMobile.length === 10 && phrAccessCode.length === 6;

    return (
        <div className="h-full bg-gradient-to-br from-cyan-50 to-teal-50 p-5 rounded-xl shadow-sm border border-cyan-200 flex flex-col justify-between">
            <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-cyan-700 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        <h3 className="text-sm font-bold text-cyan-950">Fetch from PHR</h3>
                    </div>
                    <span className="text-[10px] bg-cyan-200 text-cyan-900 font-bold px-2 py-0.5 rounded-full uppercase">
                        Consent Required
                    </span>
                </div>
                <p className="text-xs text-cyan-800 mb-3">
                    Autofill using patient's PHR mobile number and 6-digit access code.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-5">
                    <label htmlFor="phrMobile" className="block text-xs font-semibold text-gray-700 mb-1">
                        Mobile Number
                    </label>
                    <input
                        type="tel"
                        id="phrMobile"
                        value={phrMobile}
                        onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                            onPhrMobileChange(digits);
                        }}
                        placeholder="10-digit mobile"
                        maxLength={10}
                        className="w-full px-3 py-2 text-sm border border-cyan-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 bg-white"
                    />
                </div>
                <div className="sm:col-span-4">
                    <label htmlFor="phrAccessCode" className="block text-xs font-semibold text-gray-700 mb-1">
                        Access Code
                    </label>
                    <input
                        type="text"
                        id="phrAccessCode"
                        value={phrAccessCode}
                        onChange={(e) => onPhrAccessCodeChange(e.target.value.toUpperCase().slice(0, 6))}
                        placeholder="XY92B7"
                        maxLength={6}
                        className="w-full px-3 py-2 text-sm border border-cyan-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 font-mono uppercase bg-white"
                    />
                </div>
                <div className="sm:col-span-3">
                    <button
                        type="button"
                        onClick={onFetchFromPhr}
                        disabled={!canFetch}
                        className="w-full px-3 py-2 text-sm bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        {isPhrFetching ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <span>Fetch</span>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};
