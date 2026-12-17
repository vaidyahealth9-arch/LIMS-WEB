import React, { useState } from 'react';
import { MessageSquarePlus, Check } from 'lucide-react';
import type { OrganizationRemarkPreset } from '../../services/api';

interface PanelRemarkEditorProps {
    testId: number;
    testName: string;
    initialRemark: string;
    authorName?: string;
    presets: OrganizationRemarkPreset[];
    isLocked: boolean;
    onSaveRemark: (testId: number, remarkText: string) => Promise<void>;
}

/**
 * Compact pathologist/lab remark editor with 1-click preset chips shown below each test panel.
 */
export const PanelRemarkEditor: React.FC<PanelRemarkEditorProps> = ({
    testId,
    testName,
    initialRemark,
    authorName,
    presets,
    isLocked,
    onSaveRemark,
}) => {
    const [text, setText] = useState(initialRemark);
    const [saving, setSaving] = useState(false);
    const [savedFeedback, setSavedFeedback] = useState(false);
    const [isOpen, setIsOpen] = useState(Boolean(initialRemark));

    React.useEffect(() => {
        setText(initialRemark);
        if (initialRemark) setIsOpen(true);
    }, [initialRemark]);

    const handleApplyPreset = (presetText: string) => {
        if (isLocked) return;
        setText((prev) => {
            const trimmed = prev.trim();
            if (!trimmed) return presetText;
            if (trimmed.includes(presetText)) return trimmed;
            return `${trimmed} ${presetText}`;
        });
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await onSaveRemark(testId, text.trim());
            setSavedFeedback(true);
            setTimeout(() => setSavedFeedback(false), 2000);
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen && isLocked) {
        return null;
    }

    return (
        <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3">
            {!isOpen ? (
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-900 transition-colors"
                >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    Add Pathologist / Lab Remark for {testName}
                </button>
            ) : (
                <div className="space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                            Pathologist / Lab Remark
                            {authorName ? <span className="ml-1.5 font-normal normal-case text-slate-500">({authorName})</span> : null}
                        </span>
                        {!isLocked && (
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving || text.trim() === initialRemark.trim()}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-40 transition-colors"
                            >
                                {savedFeedback ? <Check className="w-3 h-3" /> : null}
                                {saving ? 'Saving...' : savedFeedback ? 'Saved' : 'Save Remark'}
                            </button>
                        )}
                    </div>

                    {!isLocked && presets.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {presets.map((preset) => (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handleApplyPreset(preset.remarkText)}
                                    title={preset.remarkText}
                                    className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-white border border-slate-300 text-slate-700 hover:border-cyan-500 hover:text-cyan-800 hover:bg-cyan-50 transition-colors"
                                >
                                    + {preset.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <textarea
                        rows={2}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        disabled={isLocked}
                        placeholder="Enter clinical correlation, sample quality note, or pathologist remark..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:bg-slate-100"
                    />
                </div>
            )}
        </div>
    );
};
