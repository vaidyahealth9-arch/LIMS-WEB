import React from 'react';
import { Calendar } from 'lucide-react';

export interface DateRangePickerProps {
    startDate: string;
    endDate: string;
    onStartDateChange: (date: string) => void;
    onEndDateChange: (date: string) => void;
    onPresetSelect?: (preset: '7d' | '30d' | '3m' | 'all') => void;
    className?: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
    startDate,
    endDate,
    onStartDateChange,
    onEndDateChange,
    onPresetSelect,
    className = '',
}) => {
    const handlePreset = (preset: '7d' | '30d' | '3m' | 'all') => {
        if (onPresetSelect) {
            onPresetSelect(preset);
            return;
        }

        const today = new Date();
        const past = new Date();

        switch (preset) {
            case '7d':
                past.setDate(today.getDate() - 7);
                onStartDateChange(past.toISOString().split('T')[0]);
                onEndDateChange(today.toISOString().split('T')[0]);
                break;
            case '30d':
                past.setDate(today.getDate() - 30);
                onStartDateChange(past.toISOString().split('T')[0]);
                onEndDateChange(today.toISOString().split('T')[0]);
                break;
            case '3m':
                past.setMonth(today.getMonth() - 3);
                onStartDateChange(past.toISOString().split('T')[0]);
                onEndDateChange(today.toISOString().split('T')[0]);
                break;
            case 'all':
                onStartDateChange('');
                onEndDateChange('');
                break;
        }
    };

    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`}>
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
                <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <input
                    type="date"
                    value={startDate}
                    onChange={(e) => onStartDateChange(e.target.value)}
                    className="text-xs text-slate-700 bg-transparent outline-none cursor-pointer"
                />
                <span className="text-[11px] text-slate-400 font-semibold px-0.5">to</span>
                <input
                    type="date"
                    value={endDate}
                    onChange={(e) => onEndDateChange(e.target.value)}
                    className="text-xs text-slate-700 bg-transparent outline-none cursor-pointer"
                />
            </div>

            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => handlePreset('7d')}
                    className="px-2.5 py-1.5 text-xs text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-lg border border-cyan-200 font-medium transition-colors"
                >
                    7d
                </button>
                <button
                    type="button"
                    onClick={() => handlePreset('30d')}
                    className="px-2.5 py-1.5 text-xs text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-lg border border-cyan-200 font-medium transition-colors"
                >
                    30d
                </button>
                <button
                    type="button"
                    onClick={() => handlePreset('3m')}
                    className="px-2.5 py-1.5 text-xs text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-lg border border-cyan-200 font-medium transition-colors"
                >
                    3m
                </button>
                <button
                    type="button"
                    onClick={() => handlePreset('all')}
                    className="px-2.5 py-1.5 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 font-semibold transition-colors"
                >
                    All Time
                </button>
            </div>
        </div>
    );
};

export default DateRangePicker;
