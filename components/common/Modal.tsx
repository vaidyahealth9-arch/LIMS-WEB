import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    maxWidthClass?: string;
    zIndexClass?: string;
    closeOnBackdropClick?: boolean;
    closeOnEscape?: boolean;
    className?: string;
}

/**
 * Shared portal modal backdrop + container shell.
 */
export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    children,
    maxWidthClass = 'max-w-lg',
    zIndexClass = 'z-50',
    closeOnBackdropClick = true,
    closeOnEscape = true,
    className = '',
}) => {
    useEffect(() => {
        if (!isOpen || !closeOnEscape) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, closeOnEscape, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div
            className={`fixed inset-0 ${zIndexClass} bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4`}
            onClick={closeOnBackdropClick ? onClose : undefined}
        >
            <div
                className={`w-full ${maxWidthClass} bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden ${className}`}
                onClick={(e) => e.stopPropagation()}
            >
                {children}
            </div>
        </div>,
        document.body
    );
};

export default Modal;
