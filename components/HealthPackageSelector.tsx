import React from 'react';
import { Check, Layers } from 'lucide-react';
import type { OrganizationTest, TestPackage } from '../types';
import { getPackageAccent } from '../utils/packageColors';

export interface SelectedTestEntry {
    numberOfSpecimens: number;
    specimenTypeId: number;
    testName: string;
    packageId?: number;
    packageName?: string;
}

interface HealthPackageSelectorProps {
    packages: TestPackage[];
    selectedTests: Record<string, SelectedTestEntry>;
    availableTests: OrganizationTest[];
    disabled?: boolean;
    onTogglePackage: (pkg: TestPackage) => void;
}

export const HealthPackageSelector: React.FC<HealthPackageSelectorProps> = ({
    packages,
    selectedTests,
    availableTests,
    disabled = false,
    onTogglePackage,
}) => {
    if (packages.length === 0) return null;

    const availableTestIds = new Set(availableTests.map((t) => t.testId));

    const isPackageActive = (pkg: TestPackage): boolean => {
        const matchingTests = (pkg.tests || []).filter((pt) => availableTestIds.has(pt.testId));
        if (matchingTests.length === 0) return false;
        return matchingTests.every((pt) => selectedTests[String(pt.testId)]?.packageId === pkg.id);
    };

    return (
        <div className="mb-6 p-4 bg-gradient-to-r from-teal-50/90 via-cyan-50/70 to-emerald-50/60 border border-teal-200/80 rounded-2xl shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h4 className="text-xs font-bold text-teal-900 flex items-center gap-1.5 uppercase tracking-wide">
                    <Layers className="w-4 h-4 text-teal-600" />
                    Health Checkup Packages ({packages.length})
                </h4>
                <span className="text-[11px] text-teal-700 font-medium">
                    Click a package to select or deselect its tests
                </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
                {packages.map((pkg) => {
                    const active = isPackageActive(pkg);
                    const testCount = pkg.tests?.length || 0;
                    const accent = getPackageAccent(pkg.highlightColor);

                    const buttonStyle: React.CSSProperties | undefined = disabled
                        ? undefined
                        : active
                        ? {
                              backgroundColor: accent.hex,
                              borderColor: accent.hex,
                              color: accent.textOnAccent,
                              boxShadow: accent.ringShadow,
                          }
                        : {
                              borderColor: accent.softBorder,
                          };

                    return (
                        <button
                            key={pkg.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => onTogglePackage(pkg)}
                            style={buttonStyle}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all duration-200 ${
                                disabled
                                    ? 'opacity-50 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400'
                                    : active
                                    ? 'shadow-md hover:brightness-95'
                                    : 'bg-white text-slate-800 shadow-xs hover:bg-slate-50'
                            }`}
                        >
                            {active ? (
                                <Check
                                    className="w-3.5 h-3.5 shrink-0"
                                    style={{ color: accent.textOnAccent }}
                                />
                            ) : (
                                <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: disabled ? '#94A3B8' : accent.hex }}
                                />
                            )}
                            <span>{pkg.packageName}</span>
                            <span
                                style={
                                    disabled
                                        ? undefined
                                        : active
                                        ? {
                                              backgroundColor: accent.badgeBg,
                                              color: accent.textOnAccent,
                                          }
                                        : undefined
                                }
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium ${
                                    disabled || !active ? 'bg-slate-100 text-slate-600' : ''
                                }`}
                            >
                                {testCount} {testCount === 1 ? 'test' : 'tests'}
                            </span>
                            <span
                                style={
                                    disabled
                                        ? undefined
                                        : active
                                        ? {
                                              backgroundColor: '#FFFFFF',
                                              color: accent.textOnAccent === '#0F172A' ? '#0F172A' : accent.hex,
                                          }
                                        : {
                                              backgroundColor: accent.softBg,
                                              color: accent.hex,
                                          }
                                }
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                                    disabled ? 'bg-slate-200 text-slate-500' : ''
                                }`}
                            >
                                ₹{pkg.price}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
