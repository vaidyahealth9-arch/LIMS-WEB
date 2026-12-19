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
import RemarkPresetsSettingsTab from '../components/master-settings/RemarkPresetsSettingsTab';
import QrBannerSettingsTab from '../components/master-settings/QrBannerSettingsTab';
import AuditLogPanel from '../components/master-settings/AuditLogPanel';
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
    History,
    QrCode,
} from 'lucide-react';
import { CollapsibleSubMenu } from '../components/common';

export type SettingsTabId =
    | 'hospital'
    | 'staff'
    | 'branding'
    | 'catalog'
    | 'analytes'
    | 'packages'
    | 'referrals'
    | 'rate-cards'
    | 'patient-export'
    | 'remark-presets'
    | 'qr-banner'
    | 'audit-log';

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
        ['hospital', 'staff', 'branding', 'catalog', 'analytes', 'packages', 'referrals', 'rate-cards', 'patient-export', 'remark-presets', 'qr-banner', 'audit-log'].includes(initialTab)
            ? initialTab
            : 'hospital'
    );
    const [isLoading, setIsLoading] = useState(false);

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
        return staffList.filter((u) =>
            (u.roles || []).some((r) => {
                const role = r?.toUpperCase();
                return role === 'PATHOLOGIST' || role === 'DOCTOR' || role === 'ADMIN';
            })
        );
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
            id: 'qr-banner',
            label: 'Reception QR Banner',
            description: 'Printable walk-in check-in & PHR onboarding poster',
            icon: QrCode,
        },
        {
            id: 'remark-presets',
            label: 'Report Preset Remarks',
            description: '1-click pathologist & lab remark chips',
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
        {
            id: 'audit-log',
            label: 'Activity & Audit Log',
            description: 'NABL audit trail of clinical, billing & admin activity',
            icon: History,
        },
    ];

    return (
        <div className="w-full max-w-full space-y-6">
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
                <CollapsibleSubMenu
                    title="Master Configuration"
                    items={tabs}
                    activeId={activeTab}
                    onSelect={(id) => handleTabChange(id as SettingsTabId)}
                    storageKey="lims_master_settings_submenu_collapsed"
                />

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
                {activeTab === 'remark-presets' && <RemarkPresetsSettingsTab />}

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

                {activeTab === 'qr-banner' && (
                    <QrBannerSettingsTab
                        currentLab={currentLab}
                        branches={branches}
                    />
                )}

                {activeTab === 'audit-log' && (
                    <AuditLogPanel />
                )}
                </div>
            </div>
        </div>
    );
};

export default MasterSettings;
