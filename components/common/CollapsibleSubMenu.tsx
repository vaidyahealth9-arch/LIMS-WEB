import React, { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';

export interface SubMenuItem {
    id: string;
    label: string;
    icon: React.ElementType;
    description?: string;
    badgeCount?: number;
}

export interface CollapsibleSubMenuProps {
    title: string;
    items: SubMenuItem[];
    activeId: string;
    onSelect: (id: string) => void;
    onBack?: () => void;
    backLabel?: string;
    storageKey?: string;
    defaultCollapsed?: boolean;
}

/**
 * Reusable collapsible left-side sub-menu rail with optional Back navigation.
 */
export const CollapsibleSubMenu: React.FC<CollapsibleSubMenuProps> = ({
    title,
    items,
    activeId,
    onSelect,
    onBack,
    backLabel = 'Back',
    storageKey,
    defaultCollapsed = false,
}) => {
    const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
        if (!storageKey) return defaultCollapsed;
        const saved = localStorage.getItem(storageKey);
        return saved !== null ? saved === 'true' : defaultCollapsed;
    });

    const toggleCollapse = () => {
        const next = !isCollapsed;
        setIsCollapsed(next);
        if (storageKey) {
            localStorage.setItem(storageKey, String(next));
        }
    };

    return (
        <aside
            className={`transition-all duration-200 shrink-0 bg-white border border-slate-200/80 rounded-2xl p-2.5 shadow-sm lg:sticky lg:top-4 z-10 ${
                isCollapsed ? 'w-full lg:w-16' : 'w-full lg:w-64'
            }`}
        >
            {onBack && (
                <div className="pb-2 mb-2 border-b border-slate-100">
                    <button
                        type="button"
                        onClick={onBack}
                        title={isCollapsed ? backLabel : undefined}
                        aria-label={backLabel}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer ${
                            isCollapsed ? 'justify-center px-2' : ''
                        }`}
                    >
                        <ArrowLeft className="w-4 h-4 shrink-0 text-slate-500" />
                        {!isCollapsed && <span className="truncate">{backLabel}</span>}
                    </button>
                </div>
            )}

            <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 mb-2">
                {!isCollapsed && (
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
                        {title}
                    </span>
                )}
                <button
                    type="button"
                    onClick={toggleCollapse}
                    className={`p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer ${
                        isCollapsed ? 'mx-auto' : ''
                    }`}
                    title={isCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
                    aria-label={isCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
                >
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
            </div>

            <nav className="space-y-1">
                {items.map((item) => {
                    const ItemIcon = item.icon;
                    const isActive = activeId === item.id;

                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelect(item.id)}
                            title={isCollapsed ? item.label : item.description}
                            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                isActive
                                    ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-xs'
                                    : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                            } ${isCollapsed ? 'justify-center px-2' : 'justify-between'}`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <ItemIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                                {!isCollapsed && <span className="truncate">{item.label}</span>}
                            </div>
                            {!isCollapsed && item.badgeCount !== undefined && item.badgeCount > 0 && (
                                <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ${
                                        isActive
                                            ? 'bg-white/20 text-white'
                                            : 'bg-slate-100 text-slate-600'
                                    }`}
                                >
                                    {item.badgeCount}
                                </span>
                            )}
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
};

export default CollapsibleSubMenu;
