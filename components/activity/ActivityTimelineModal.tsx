import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { History, X } from 'lucide-react';
import { ActivityTimeline } from './ActivityTimeline';

interface ActivityTimelineModalProps {
    isOpen: boolean;
    onClose: () => void;
    entityType: string;
    entityId: string | number;
    title?: string;
}

export const ActivityTimelineModal: React.FC<ActivityTimelineModalProps> = ({
    isOpen,
    onClose,
    entityType,
    entityId,
    title,
}) => {
    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl shadow-xl border border-slate-200 flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-cyan-600/10 text-cyan-700 flex items-center justify-center">
                            <History className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">
                                {title || `${entityType} Activity`}
                            </h3>
                            <p className="text-[11px] text-slate-500">
                                Full audit timeline for {entityType} #{entityId}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                        aria-label="Close activity timeline"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-5 overflow-y-auto flex-1">
                    <ActivityTimeline entityType={entityType} entityId={entityId} />
                </div>
            </div>
        </div>,
        document.body
    );
};
