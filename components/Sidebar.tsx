import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { navLinks } from '../constants';
import { useAuth } from '../services/AuthContext';
import { canAccessPathForRoles } from '../services/roleAccess';
import { getTodayWalkInQueue } from '../services/api';
import {
    Home,
    UserPlus,
    Users,
    FlaskConical,
    Receipt,
    Truck,
    Settings,
    CreditCard,
    ChevronLeft,
    ChevronRight,
    Shield,
    QrCode,
} from 'lucide-react';

const Icon: React.FC<{ name: string; className?: string }> = ({ name, className = 'w-5 h-5 flex-shrink-0' }) => {
    switch (name) {
        case 'home':
            return <Home className={className} />;
        case 'user-plus':
            return <UserPlus className={className} />;
        case 'users':
            return <Users className={className} />;
        case 'beaker':
        case 'flask':
            return <FlaskConical className={className} />;
        case 'billing':
            return <Receipt className={className} />;
        case 'truck':
            return <Truck className={className} />;
        case 'settings':
            return <Settings className={className} />;
        case 'credit-card':
            return <CreditCard className={className} />;
        case 'qr-code':
            return <QrCode className={className} />;
        default:
            return <Shield className={className} />;
    }
};

export const Sidebar: React.FC = () => {
    const { user } = useAuth();
    const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
        return localStorage.getItem('lims_sidebar_collapsed') === 'true';
    });

    const toggleCollapse = () => {
        const next = !isCollapsed;
        setIsCollapsed(next);
        localStorage.setItem('lims_sidebar_collapsed', String(next));
    };

    const currentRoles = Array.isArray(user?.roles) ? user.roles : [];
    const allowedLinks = navLinks.filter((link) => canAccessPathForRoles(link.path, currentRoles));
    const canViewQueue = canAccessPathForRoles('/walkin-queue', currentRoles);
    const [queueCount, setQueueCount] = useState<number>(0);

    useEffect(() => {
        if (!canViewQueue || !user) return;
        let cancelled = false;
        const fetchCount = () => {
            getTodayWalkInQueue()
                .then((list) => {
                    if (!cancelled && Array.isArray(list)) {
                        setQueueCount(list.length);
                    }
                })
                .catch(() => {
                    // Silent on sidebar poll
                });
        };
        fetchCount();
        const timer = setInterval(fetchCount, 15000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [canViewQueue, user]);

    return (
        <aside
            className={`flex-shrink-0 flex flex-col justify-between bg-white border-r border-slate-200 shadow-sm transition-all duration-300 ease-in-out z-30 select-none ${
                isCollapsed ? 'w-20' : 'w-64'
            }`}
        >
            <div>
                {/* Brand Header */}
                <div
                    className={`flex items-center h-16 border-b border-cyan-800/20 bg-gradient-to-r from-cyan-700 to-teal-800 text-white relative transition-all duration-300 ${
                        isCollapsed ? 'px-3 justify-center' : 'px-4 justify-between'
                    }`}
                >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                        <img
                            src="/images/haleonelogo.png"
                            alt="Vaidya Labs"
                            className="h-9 w-9 object-contain flex-shrink-0 rounded-lg bg-white/10 p-0.5"
                        />
                        {!isCollapsed && (
                            <div className="flex flex-col overflow-hidden">
                                <span className="text-sm font-extrabold tracking-tight truncate leading-tight">
                                    Vaidya Health
                                </span>
                                <span className="text-[10px] font-semibold text-cyan-200 tracking-wider uppercase">
                                    LIMS Diagnostics
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Toggle Button in Header (Desktop) */}
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        className={`p-1.5 rounded-lg text-cyan-100 hover:text-white hover:bg-white/10 transition-colors ${
                            isCollapsed ? 'hidden' : 'block'
                        }`}
                        title="Collapse sidebar"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                </div>

                {/* Navigation Links */}
                <nav className="mt-4 px-2 space-y-1">
                    {allowedLinks.map((link) => (
                        <NavLink
                            key={link.name}
                            to={link.path}
                            title={isCollapsed ? link.name : undefined}
                            className={({ isActive }) =>
                                `flex items-center rounded-xl transition-all duration-150 text-xs font-semibold group ${
                                    isCollapsed
                                        ? 'justify-center p-3'
                                        : 'px-3 py-2.5 gap-3'
                                } ${
                                    isActive
                                        ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`
                            }
                        >
                            <Icon
                                name={link.icon}
                                className={`w-4 h-4 transition-transform group-hover:scale-110 flex-shrink-0`}
                            />
                            {!isCollapsed && (
                                <span className="truncate flex-1">{link.name}</span>
                            )}
                            {!isCollapsed && link.path === '/walkin-queue' && queueCount > 0 && (
                                <span className="ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-600 text-white">
                                    {queueCount}
                                </span>
                            )}
                        </NavLink>
                    ))}
                </nav>
            </div>

            {/* Bottom Collapse Toggle & User Info */}
            <div className="p-3 border-t border-slate-100 bg-slate-50/50">
                {isCollapsed ? (
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        className="w-full flex justify-center p-2 rounded-xl text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 transition-colors"
                        title="Expand sidebar"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                ) : (
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 overflow-hidden">
                            <div className="w-7 h-7 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                                {(user?.username || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div className="overflow-hidden">
                                <span className="text-xs font-bold text-slate-800 block truncate">
                                    {user?.username || 'User'}
                                </span>
                                <span className="text-[10px] text-cyan-700 font-semibold uppercase block truncate">
                                    {user?.roles?.[0] || 'Staff'}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={toggleCollapse}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                            title="Collapse sidebar"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
};

export default Sidebar;
