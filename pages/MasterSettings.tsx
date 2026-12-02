import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    getOrganizationById,
    getSatelliteBranches,
    getUsersByOrganization,
    getAllOrganizationTestsForLab,
    getAllMasterTests,
    getPackages,
    getReferringDoctors,
    getAllOrganizations,
    getAnalytesForOrganization,
    getAllSpecimenTypes,
} from '../services/api';
import type {
    Organization,
    User,
    OrganizationTest,
    MasterTest,
    TestPackage,
    ReferringDoctor,
    Analyte,
    SpecimenType,
} from '../types';
import { useAuth } from '../services/AuthContext';
import { useNotifications } from '../services/NotificationContext';

// Modular Tab Subcomponents
import BranchesSettingsTab from '../components/master-settings/BranchesSettingsTab';
import UsersSettingsTab from '../components/master-settings/UsersSettingsTab';
import BrandingSettingsTab from '../components/master-settings/BrandingSettingsTab';
import CatalogSettingsTab from '../components/master-settings/CatalogSettingsTab';
import AnalytesSettingsTab from '../components/master-settings/AnalytesSettingsTab';
import PackagesSettingsTab from '../components/master-settings/PackagesSettingsTab';
import ReferringDoctorsSettingsTab from '../components/master-settings/ReferringDoctorsSettingsTab';
import RateCardsSettingsTab from '../components/master-settings/RateCardsSettingsTab';
import PatientData from './PatientData';

import {
    Building2,
    Users,
    Layers,
    FlaskConical,
    Beaker,
    FileText,
    Receipt,
    Shield,
    RefreshCw,
    Download,
    Tag,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

export type SettingsTabId =
    | 'hospital'
    | 'staff'
    | 'branding'
    | 'catalog'
    | 'analytes'
    | 'packages'
    | 'referrals'
    | 'rate-cards'
    | 'patient-export';

interface TabConfig {
    id: SettingsTabId;
    label: string;
    description: string;
    icon: React.ElementType;
    badgeCount?: number;
}

export const MasterSettings: React.FC = () => {
    const { user } = useAuth();
    const { addNotification } = useNotifications();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    // Active tab initialized from URL query params (default: 'hospital')
    const rawTab = (searchParams.get('tab') || 'hospital') as string;
    
    // Redirect if someone asks for subscription via tab
    useEffect(() => {
        if (rawTab === 'subscription') {
            navigate('/subscription', { replace: true });
        }
    }, [rawTab, navigate]);

    const initialTab: SettingsTabId =
        rawTab === 'users' ? 'staff' : (rawTab === 'branches' ? 'hospital' : (rawTab as SettingsTabId));
    
    const [activeTab, setActiveTab] = useState<SettingsTabId>(
        ['hospital', 'staff', 'branding', 'catalog', 'analytes', 'packages', 'referrals', 'rate-cards', 'patient-export'].includes(initialTab)
            ? initialTab
            : 'hospital'
    );
    const [isLoading, setIsLoading] = useState(false);
    const [isNavCollapsed, setIsNavCollapsed] = useState(false);

    // Master settings state
    const [currentLab, setCurrentLab] = useState<Organization | null>(null);
    const [branches, setBranches] = useState<Organization[]>([]);
    const [allOrganizations, setAllOrganizations] = useState<Organization[]>([]);
    const [staffList, setStaffList] = useState<User[]>([]);
    const [orgTests, setOrgTests] = useState<OrganizationTest[]>([]);
    const [masterTests, setMasterTests] = useState<MasterTest[]>([]);
    const [analytes, setAnalytes] = useState<Analyte[]>([]);
    const [specimenTypes, setSpecimenTypes] = useState<SpecimenType[]>([]);
    const [packages, setPackages] = useState<TestPackage[]>([]);
    const [referringDoctors, setReferringDoctors] = useState<ReferringDoctor[]>([]);

    const labOrgId = user?.organizationId?.toString() || '1';

    const handleTabChange = (tabId: SettingsTabId) => {
        setActiveTab(tabId);
        setSearchParams({ tab: tabId });
    };

    const loadMasterData = async () => {
        setIsLoading(true);
        try {
            const [
                orgDetails,
                allOrgs,
                branchList,
                usersData,
                testsData,
                mTestsData,
                analytesData,
                specimenTypesData,
                packagesData,
                doctorsData,
            ] = await Promise.all([
                getOrganizationById(labOrgId).catch(() => null),
                getAllOrganizations().catch(() => []),
                getSatelliteBranches(labOrgId).catch(() => []),
                getUsersByOrganization(labOrgId).catch(() => []),
                getAllOrganizationTestsForLab(labOrgId).catch(() => []),
                getAllMasterTests().catch(() => []),
                getAnalytesForOrganization(labOrgId).catch(() => []),
                getAllSpecimenTypes().catch(() => []),
                getPackages(labOrgId).catch(() => []),
                getReferringDoctors(labOrgId).catch(() => []),
            ]);

            if (orgDetails) setCurrentLab(orgDetails);
            setAllOrganizations(allOrgs);
            setBranches(branchList);
            setStaffList(usersData);
            setOrgTests(testsData);
            setMasterTests(mTestsData);
            setAnalytes(analytesData);
            setSpecimenTypes(specimenTypesData);
            setPackages(packagesData);
            setReferringDoctors(doctorsData);
        } catch (err: any) {
            console.error('Error loading master settings:', err);
            addNotification({
                type: 'error',
                title: 'Data Load Issue',
                message: 'Failed to refresh some master settings modules.',
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadMasterData();
    }, [labOrgId]);

    const doctorsList = useMemo(() => {
        return staffList.filter((u) => {
            const role = u.roles?.[0];
            return role === 'PATHOLOGIST' || role === 'DOCTOR' || role === 'ADMIN';
        });
    }, [staffList]);

    const tabs: TabConfig[] = [
        {
            id: 'hospital',
            label: 'Organization & Branches',
            description: 'Central hub & collection centres',
            icon: Building2,
            badgeCount: branches.length,
        },
        {
            id: 'staff',
            label: 'Staff & RBAC Access',
            description: 'User accounts, permissions & passwords',
            icon: Users,
            badgeCount: staffList.length,
        },
        {
            id: 'branding',
            label: 'Report Layout & Signatures',
            description: 'Header/footer banners & digital signatures',
            icon: FileText,
        },
        {
            id: 'catalog',
            label: 'Test Catalog & Tariffs',
            description: 'Add/edit lab tests, pricing & turnaround times',
            icon: FlaskConical,
            badgeCount: orgTests.length,
        },
        {
            id: 'analytes',
            label: 'Analytes & References',
            description: 'Add/edit analytes & biological reference ranges',
            icon: Beaker,
            badgeCount: analytes.length,
        },
        {
            id: 'packages',
            label: 'Packages & Health Bundles',
            description: 'Multi-test wellness profiles',
            icon: Layers,
            badgeCount: packages.length,
        },
        {
            id: 'referrals',
            label: 'Referring Doctors',
            description: 'Physician referral network & commission',
            icon: Receipt,
            badgeCount: referringDoctors.length,
        },
        // {
        //     id: 'rate-cards',
        //     label: 'Rate Cards & B2B',
        //     description: 'Walk-in, B2B, Corporate & Referral pricing tiers',
        //     icon: Tag,
        // },
        {
            id: 'patient-export',
            label: 'Patient Data & Export',
            description: 'Filter & export patient records to Excel',
            icon: Download,
        },
    ];

    return (
        <div className="space-y-6">
            {/* Executive Header Banner */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
                        <Shield className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                                Masters
                            </h2>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-100 text-cyan-800 border border-cyan-200">
                                VaidyaMD Core Architecture
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Central administrative console for organization profiles, collection centres, staff RBAC, test packages, and report branding.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={loadMasterData}
                        disabled={isLoading}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all shadow-xs"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-cyan-600' : ''}`} />
                        Refresh Settings
                    </button>
                </div>
            </div>

            {/* 2-Column Responsive Layout: Collapsible Left-Side Settings Rail + Main Panel */}
            <div className="flex flex-col lg:flex-row gap-5 items-start">
                {/* Left Collapsible Settings Rail */}
                <aside
                    className={`transition-all duration-200 shrink-0 bg-white border border-slate-200/80 rounded-2xl p-2.5 shadow-sm lg:sticky lg:top-4 z-10 ${
                        isNavCollapsed ? 'w-full lg:w-16' : 'w-full lg:w-64'
                    }`}
                >
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 mb-2">
                        {!isNavCollapsed && (
                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                Master Configuration
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => setIsNavCollapsed(!isNavCollapsed)}
                            className={`p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer ${
                                isNavCollapsed ? 'mx-auto' : ''
                            }`}
                            title={isNavCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
                            aria-label={isNavCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
                        >
                            {isNavCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                        </button>
                    </div>

                    <nav className="space-y-1">
                        {tabs.map((tab) => {
                            const TabIcon = tab.icon;
                            const isActive = activeTab === tab.id;

                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleTabChange(tab.id)}
                                    title={isNavCollapsed ? tab.label : tab.description}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                        isActive
                                            ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-xs'
                                            : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                                    } ${isNavCollapsed ? 'justify-center px-2' : 'justify-between'}`}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <TabIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                                        {!isNavCollapsed && <span className="truncate">{tab.label}</span>}
                                    </div>
                                    {!isNavCollapsed && tab.badgeCount !== undefined && tab.badgeCount > 0 && (
                                        <span
                                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ${
                                                isActive
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            {tab.badgeCount}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                {/* Right Content Area for Selected Tab */}
                <div className="flex-1 min-w-0 w-full space-y-6 transition-all duration-200">
                {activeTab === 'hospital' && (
                    <BranchesSettingsTab
                        currentLab={currentLab}
                        branches={branches}
                        onRefresh={loadMasterData}
                    />
                )}

                {activeTab === 'staff' && (
                    <UsersSettingsTab
                        users={staffList}
                        organizations={allOrganizations.length > 0 ? allOrganizations : (currentLab ? [currentLab] : [])}
                        onRefresh={loadMasterData}
                    />
                )}

                {activeTab === 'branding' && (
                    <BrandingSettingsTab
                        currentLab={currentLab}
                        doctors={doctorsList}
                        onRefresh={loadMasterData}
                    />
                )}

                {activeTab === 'catalog' && (
                    <CatalogSettingsTab
                        orgTests={orgTests}
                        masterTests={masterTests}
                        analytes={analytes}
                        specimenTypes={specimenTypes}
                        organizationId={Number(labOrgId)}
                        onRefresh={loadMasterData}
                    />
                )}

                {activeTab === 'analytes' && (
                    <AnalytesSettingsTab
                        analytes={analytes}
                        organizationId={Number(labOrgId)}
                        onRefresh={loadMasterData}
                    />
                )}

                {activeTab === 'packages' && (
                    <PackagesSettingsTab
                        packages={packages}
                        orgTests={orgTests}
                        organizationId={Number(labOrgId)}
                        onRefresh={loadMasterData}
                    />
                )}

                {activeTab === 'referrals' && (
                    <ReferringDoctorsSettingsTab
                        doctors={referringDoctors}
                        organizationId={Number(labOrgId)}
                        onRefresh={loadMasterData}
                    />
                )}

                {/* Rate Cards & B2B tab deferred from this release
                {activeTab === 'rate-cards' && (
                    <RateCardsSettingsTab organizationId={labOrgId} />
                )}
                */}

                {activeTab === 'patient-export' && (
                    <PatientData />
                )}
                </div>
            </div>
        </div>
    );
};

export default MasterSettings;
