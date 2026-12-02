import React, { useState, useEffect, useMemo } from 'react';
import {
    getAllOrganizationTestsForLab,
    getAnalytesForOrganization,
    getAllMasterTests,
    getOrganizationById,
    getUsersByOrganization,
    updateUser,
    addOrUpdateAnalyteForOrganization,
    createOrUpdateOrganizationTest,
    setAnalytesForOrganizationTest,
    bulkUpdateOrganizationTestPrices,
    updateOrganizationReportBranding,
    uploadFile,
    getAllSpecimenTypes,
} from '../services/api';
import type { OrganizationTest, Analyte, MasterTest, User, SpecimenType } from '../types';
import { useNotifications } from '../services/NotificationContext';
import { useAuth } from '../services/AuthContext';
import TestFormModal from '../components/TestFormModal';
import AnalyteFormModal from '../components/AnalyteFormModal';
import DataTable, { DataTableColumn } from '../components/common/DataTable';


type BannerKind = 'header' | 'footer';

const getBannerTarget = (kind: BannerKind) => {
    return kind === 'header'
        ? { width: 2200, height: 360 }
        : { width: 2200, height: 260 };
};

const MAX_BANNER_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_SIGNATURE_DATA_URL_LENGTH = 900000;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const BANNER_RULES: Record<BannerKind, {
    minWidth: number;
    minHeight: number;
    maxWidth: number;
    maxHeight: number;
    ratioMin: number;
    ratioMax: number;
    recommendedWidth: number;
    recommendedHeight: number;
}> = {
    header: {
        minWidth: 1200,
        minHeight: 180,
        maxWidth: 5000,
        maxHeight: 1200,
        ratioMin: 4.5,
        ratioMax: 8.0,
        recommendedWidth: 2200,
        recommendedHeight: 360,
    },
    footer: {
        minWidth: 1200,
        minHeight: 130,
        maxWidth: 5000,
        maxHeight: 1000,
        ratioMin: 6.0,
        ratioMax: 11.0,
        recommendedWidth: 2200,
        recommendedHeight: 260,
    },
};

const sanitizeGstinInput = (value: string): string => {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
};

const getGstinValidationMessage = (value: string): string => {
    if (!value) {
        return '';
    }

    if (value.length < 15) {
        return `GSTIN must be 15 characters (${value.length}/15).`;
    }

    if (!GSTIN_REGEX.test(value)) {
        return 'GSTIN format looks invalid. Example: 27ABCDE1234F1Z5';
    }

    return '';
};


const LabManagement: React.FC = () => {
    const { addNotification } = useNotifications();
    const { user } = useAuth();
    const [orgTests, setOrgTests] = useState<OrganizationTest[]>([]);
    const [masterTests, setMasterTests] = useState<MasterTest[]>([]);
    const [specimenTypes, setSpecimenTypes] = useState<SpecimenType[]>([]);
    const [analytes, setAnalytes] = useState<Analyte[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [organizationId, setOrganizationId] = useState<string | null>(null);
    const [selectedTestIds, setSelectedTestIds] = useState<Set<number>>(new Set());
    const [bulkPrice, setBulkPrice] = useState('');
    const [reportHeaderImage, setReportHeaderImage] = useState('');
    const [reportFooterImage, setReportFooterImage] = useState('');
    const [reportHeaderMarginMm, setReportHeaderMarginMm] = useState('0');
    const [reportFooterMarginMm, setReportFooterMarginMm] = useState('0');
    const [reportHeaderHeightMm, setReportHeaderHeightMm] = useState('34');
    const [reportFooterHeightMm, setReportFooterHeightMm] = useState('24');
    const [gstin, setGstin] = useState('');
    const [isBrandingSaving, setIsBrandingSaving] = useState(false);
    const [doctorUsers, setDoctorUsers] = useState<User[]>([]);
    const [selectedDoctorUserId, setSelectedDoctorUserId] = useState('');
    const [selectedDoctorSignatureImage, setSelectedDoctorSignatureImage] = useState('');
    const [isDoctorSignatureSaving, setIsDoctorSignatureSaving] = useState(false);
    const [brandingSnapshot, setBrandingSnapshot] = useState<{
        reportHeaderImage: string;
        reportFooterImage: string;
        reportHeaderMarginMm: number;
        reportFooterMarginMm: number;
        reportHeaderHeightMm: number;
        reportFooterHeightMm: number;
        gstin: string;
    } | null>(null);

    const [isTestModalOpen, setIsTestModalOpen] = useState(false);
    const [sortBy, setSortBy] = useState('name');
    const [sortDir, setSortDir] = useState('ASC');
    const [isAnalyteModalOpen, setIsAnalyteModalOpen] = useState(false);

    const [editingTest, setEditingTest] = useState<OrganizationTest | null>(null);
    const [editingAnalyte, setEditingAnalyte] = useState<Analyte | null>(null);

    const isAdminUser = useMemo(() => {
        const normalizedRole = (role: string) => role.toUpperCase().replace(/^ROLE_/, '');

        const sessionRoles = user?.roles && user.roles.length > 0
            ? user.roles
            : (() => {
                const storedUser = localStorage.getItem('user');
                if (!storedUser) {
                    return [] as string[];
                }

                try {
                    const parsed = JSON.parse(storedUser);
                    return Array.isArray(parsed?.roles) ? parsed.roles : [];
                } catch {
                    return [] as string[];
                }
            })();

        return sessionRoles.some((role) => normalizedRole(role) === 'ADMIN');
    }, [user]);

    const sortedOrgTests = useMemo(() => {
        const tests = [...orgTests];
        tests.sort((a, b) => {
            let valA: any = a.testName || '';
            let valB: any = b.testName || '';
            if (sortBy === 'price') {
                valA = Number(a.price || 0);
                valB = Number(b.price || 0);
            } else if (sortBy === 'analytes') {
                valA = Array.isArray(a.analyteIds) ? a.analyteIds.length : 0;
                valB = Array.isArray(b.analyteIds) ? b.analyteIds.length : 0;
            }

            if (typeof valA === 'string') {
                return sortDir === 'ASC' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            } else {
                return sortDir === 'ASC' ? valA - valB : valB - valA;
            }
        });
        return tests;
    }, [orgTests, sortBy, sortDir]);

    const hasDoctorRole = (roles: string[] = []) => {
        return roles.some((role) => {
            const normalized = String(role || '').toUpperCase().replace(/^ROLE_/, '');
            return normalized === 'PATHOLOGIST' || normalized === 'DOCTOR';
        });
    };

    useEffect(() => {
        const orgId = localStorage.getItem('organizationId');
        if (orgId) {
            setOrganizationId(orgId);
        } else {
            addNotification({ type: 'error', title: 'Error', message: 'Organization ID not found.' });
            setIsLoading(false);
        }
    }, [addNotification]);

    const fetchData = async () => {
        if (!organizationId) return;
        try {
            setIsLoading(true);
            const [testsData, analytesData, specimenTypesData] = await Promise.all([
                getAllOrganizationTestsForLab(organizationId),
                getAnalytesForOrganization(organizationId),
                getAllSpecimenTypes(),
            ]);
            setOrgTests(testsData);
            setAnalytes(analytesData);
            setSpecimenTypes(specimenTypesData);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'An unknown error occurred';
            addNotification({ type: 'error', title: 'Failed to Fetch Data', message, persist: true });
        } finally {
            setIsLoading(false);
        }
    };

    const fetchDoctorUsers = async () => {
        if (!organizationId) return;
        try {
            const users = await getUsersByOrganization(organizationId);
            const doctors = users.filter((user) => hasDoctorRole(user.roles));
            setDoctorUsers(doctors);

            if (doctors.length === 0) {
                setSelectedDoctorUserId('');
                setSelectedDoctorSignatureImage('');
                return;
            }

            setSelectedDoctorUserId((previousUserId) => {
                const stillExists = doctors.some((doctor) => String(doctor.id) === previousUserId);
                return stillExists ? previousUserId : String(doctors[0].id);
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to fetch doctors for signature management';
            addNotification({ type: 'error', title: 'Doctor List Load Failed', message, persist: true });
        }
    };

    useEffect(() => {
        if(organizationId) {
            fetchData();
            fetchDoctorUsers();
            getAllMasterTests()
                .then((tests) => {
                    setMasterTests(
                        [...tests].sort((a, b) => a.testName.localeCompare(b.testName))
                    );
                })
                .catch((error) => {
                    const message = error instanceof Error ? error.message : 'Failed to fetch master tests';
                    addNotification({ type: 'error', title: 'Master Test Load Failed', message, persist: true });
                });

            getOrganizationById(organizationId)
                .then((organization) => {
                    const nextHeaderImage = organization.reportHeaderImage || '';
                    const nextFooterImage = organization.reportFooterImage || '';
                    const nextHeaderMargin = organization.reportHeaderMarginMm ?? 0;
                    const nextFooterMargin = organization.reportFooterMarginMm ?? 0;
                    const nextHeaderHeight = organization.reportHeaderHeightMm ?? 34;
                    const nextFooterHeight = organization.reportFooterHeightMm ?? 24;
                    const nextGstin = organization.gstin || '';

                    setReportHeaderImage(nextHeaderImage);
                    setReportFooterImage(nextFooterImage);
                    setReportHeaderMarginMm(String(nextHeaderMargin));
                    setReportFooterMarginMm(String(nextFooterMargin));
                    setReportHeaderHeightMm(String(nextHeaderHeight));
                    setReportFooterHeightMm(String(nextFooterHeight));
                    setGstin(nextGstin);
                    setBrandingSnapshot({
                        reportHeaderImage: nextHeaderImage,
                        reportFooterImage: nextFooterImage,
                        reportHeaderMarginMm: nextHeaderMargin,
                        reportFooterMarginMm: nextFooterMargin,
                        reportHeaderHeightMm: nextHeaderHeight,
                        reportFooterHeightMm: nextFooterHeight,
                        gstin: nextGstin,
                    });
                })
                .catch((error) => {
                    const message = error instanceof Error ? error.message : 'Failed to fetch organization branding settings';
                    addNotification({ type: 'error', title: 'Branding Load Failed', message, persist: true });
                });
        }
    }, [organizationId, addNotification]);

    useEffect(() => {
        const selectedDoctor = doctorUsers.find((doctor) => String(doctor.id) === selectedDoctorUserId);
        setSelectedDoctorSignatureImage(selectedDoctor?.practitionerSignatureImage || '');
    }, [selectedDoctorUserId, doctorUsers]);

    const fileToDataUrl = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Failed to read selected image'));
            reader.readAsDataURL(file);
        });
    };

    const getImageDimensions = (dataUrl: string): Promise<{ width: number; height: number }> => {
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve({ width: image.width, height: image.height });
            image.onerror = () => reject(new Error('Unable to read image dimensions.'));
            image.src = dataUrl;
        });
    };

    const validateBannerFile = async (file: File, dataUrl: string, kind: BannerKind) => {
        if (file.size > MAX_BANNER_FILE_SIZE_BYTES) {
            throw new Error('Image size must be 2 MB or less. Please upload a smaller image.');
        }

        const { width, height } = await getImageDimensions(dataUrl);
        const rule = BANNER_RULES[kind];

        if (width < rule.minWidth || height < rule.minHeight) {
            throw new Error(
                `Image is too small. Minimum required for ${kind} is ${rule.minWidth}x${rule.minHeight}px.`
            );
        }

        if (width > rule.maxWidth || height > rule.maxHeight) {
            throw new Error(
                `Image is too large. Maximum allowed for ${kind} is ${rule.maxWidth}x${rule.maxHeight}px.`
            );
        }

        const ratio = width / height;
        if (ratio < rule.ratioMin || ratio > rule.ratioMax) {
            throw new Error(
                `Image aspect ratio is not suitable for ${kind}. Please use a wide banner close to ${rule.recommendedWidth}x${rule.recommendedHeight}px.`
            );
        }
    };

    const renderBannerToDataUrl = async (
        dataUrl: string,
        kind: BannerKind,
    ): Promise<string> => {
        const target = getBannerTarget(kind);
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = target.width;
                canvas.height = target.height;

                const context = canvas.getContext('2d');
                if (!context) {
                    reject(new Error('Failed to prepare image canvas'));
                    return;
                }

                context.fillStyle = '#FFFFFF';
                context.fillRect(0, 0, canvas.width, canvas.height);

                const fitScale = Math.min(canvas.width / image.width, canvas.height / image.height);
                const drawWidth = image.width * fitScale;
                const drawHeight = image.height * fitScale;
                const x = (canvas.width - drawWidth) / 2;
                const y = (canvas.height - drawHeight) / 2;

                context.drawImage(image, x, y, drawWidth, drawHeight);

                resolve(canvas.toDataURL('image/jpeg', 0.92));
            };
            image.onerror = () => reject(new Error('Failed to process selected image'));
            image.src = dataUrl;
        });
    };


    const dataUrlToBlob = (dataUrl: string): Blob => {
        const arr = dataUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        return new Blob([u8arr], { type: mime });
    };

    const normalizeBannerImage = async (

        file: File,
        kind: BannerKind
    ): Promise<string> => {
        const dataUrl = await fileToDataUrl(file);
        await validateBannerFile(file, dataUrl, kind);
        return renderBannerToDataUrl(dataUrl, kind);
    };

    const normalizeSignatureImage = async (file: File): Promise<string> => {
        const dataUrl = await fileToDataUrl(file);
        const { width, height } = await getImageDimensions(dataUrl);

        if (width < 120 || height < 50) {
            throw new Error('Signature image is too small. Use at least 120x50 pixels for clarity.');
        }

        const targetWidth = 900;
        const targetHeight = 220;

        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = targetWidth;
                canvas.height = targetHeight;

                const context = canvas.getContext('2d');
                if (!context) {
                    reject(new Error('Failed to prepare signature image canvas'));
                    return;
                }

                context.fillStyle = '#FFFFFF';
                context.fillRect(0, 0, canvas.width, canvas.height);

                const fitScale = Math.min(canvas.width / image.width, canvas.height / image.height);
                const drawWidth = image.width * fitScale;
                const drawHeight = image.height * fitScale;
                const x = (canvas.width - drawWidth) / 2;
                const y = (canvas.height - drawHeight) / 2;

                context.drawImage(image, x, y, drawWidth, drawHeight);

                let quality = 0.9;
                let normalizedDataUrl = canvas.toDataURL('image/jpeg', quality);

                while (normalizedDataUrl.length > MAX_SIGNATURE_DATA_URL_LENGTH && quality > 0.45) {
                    quality -= 0.1;
                    normalizedDataUrl = canvas.toDataURL('image/jpeg', quality);
                }

                if (normalizedDataUrl.length > MAX_SIGNATURE_DATA_URL_LENGTH) {
                    reject(new Error('Signature image is too large after processing. Please upload a smaller image.'));
                    return;
                }

                resolve(normalizedDataUrl);
            };
            image.onerror = () => reject(new Error('Failed to process signature image'));
            image.src = dataUrl;
        });
    };

    const handleHeaderImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            const dataUrl = await normalizeBannerImage(file, 'header');
            const blob = dataUrlToBlob(dataUrl);
            const uploadRes = await uploadFile(new File([blob], 'header.jpg', { type: 'image/jpeg' }));
            setReportHeaderImage(uploadRes.url);
            addNotification({ type: 'success', title: 'Header Ready', message: 'Header image processed and uploaded.' });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to upload header image';
            addNotification({ type: 'error', title: 'Header Upload Failed', message, persist: true });
        }
    };

    const handleFooterImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            const dataUrl = await normalizeBannerImage(file, 'footer');
            const blob = dataUrlToBlob(dataUrl);
            const uploadRes = await uploadFile(new File([blob], 'footer.jpg', { type: 'image/jpeg' }));
            setReportFooterImage(uploadRes.url);
            addNotification({ type: 'success', title: 'Footer Ready', message: 'Footer image processed and uploaded.' });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to upload footer image';
            addNotification({ type: 'error', title: 'Footer Upload Failed', message, persist: true });
        }
    };

    const handleSaveReportBranding = async () => {
        if (!organizationId) return;

        const headerMargin = Number(reportHeaderMarginMm || '0');
        const footerMargin = Number(reportFooterMarginMm || '0');
        const headerHeight = Number(reportHeaderHeightMm || '34');
        const footerHeight = Number(reportFooterHeightMm || '24');

        if (Number.isNaN(headerMargin) || headerMargin < 0 || Number.isNaN(footerMargin) || footerMargin < 0) {
            addNotification({ type: 'error', title: 'Invalid Margins', message: 'Header/Footer margins must be non-negative numbers.' });
            return;
        }

        if (Number.isNaN(headerHeight) || headerHeight < 0 || Number.isNaN(footerHeight) || footerHeight < 0) {
            addNotification({ type: 'error', title: 'Invalid Heights', message: 'Header/Footer heights must be non-negative numbers.' });
            return;
        }

        if (!isGstinValid) {
            addNotification({ type: 'error', title: 'Invalid GSTIN', message: gstinValidationMessage || 'Please enter a valid GSTIN.' });
            return;
        }

        try {
            setIsBrandingSaving(true);
            const updated = await updateOrganizationReportBranding(organizationId, {
                reportHeaderImage,
                reportFooterImage,
                reportHeaderMarginMm: headerMargin,
                reportFooterMarginMm: footerMargin,
                reportHeaderHeightMm: headerHeight,
                reportFooterHeightMm: footerHeight,
                gstin: normalizedGstin,
            });

            setReportHeaderImage(updated.reportHeaderImage || '');
            setReportFooterImage(updated.reportFooterImage || '');
            setReportHeaderMarginMm(String(updated.reportHeaderMarginMm ?? 0));
            setReportFooterMarginMm(String(updated.reportFooterMarginMm ?? 0));
            setReportHeaderHeightMm(String(updated.reportHeaderHeightMm ?? 34));
            setReportFooterHeightMm(String(updated.reportFooterHeightMm ?? 24));
            setGstin(updated.gstin || '');
            setBrandingSnapshot({
                reportHeaderImage: updated.reportHeaderImage || '',
                reportFooterImage: updated.reportFooterImage || '',
                reportHeaderMarginMm: updated.reportHeaderMarginMm ?? 0,
                reportFooterMarginMm: updated.reportFooterMarginMm ?? 0,
                reportHeaderHeightMm: updated.reportHeaderHeightMm ?? 34,
                reportFooterHeightMm: updated.reportFooterHeightMm ?? 24,
                gstin: updated.gstin || '',
            });

            addNotification({ type: 'success', title: 'Report Branding Saved', message: 'Header/footer images and margins updated successfully.' });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to save report branding settings';
            addNotification({ type: 'error', title: 'Save Failed', message, persist: true });
        } finally {
            setIsBrandingSaving(false);
        }
    };

    const handleDoctorSignatureUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            if (file.size > MAX_BANNER_FILE_SIZE_BYTES) {
                throw new Error('Signature image size must be 2 MB or less.');
            }

            const dataUrl = await normalizeSignatureImage(file);
            const blob = dataUrlToBlob(dataUrl);
            const uploadRes = await uploadFile(new File([blob], 'signature.jpg', { type: 'image/jpeg' }));
            setSelectedDoctorSignatureImage(uploadRes.url);
            addNotification({ type: 'success', title: 'Signature Ready', message: 'Signature processed and uploaded.' });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to upload doctor signature image';
            addNotification({ type: 'error', title: 'Signature Upload Failed', message, persist: true });
        }
    };

    const handleSaveDoctorSignature = async () => {
        if (!selectedDoctorUserId) {
            addNotification({ type: 'error', title: 'No Doctor Selected', message: 'Select a doctor before saving signature.' });
            return;
        }

        try {
            setIsDoctorSignatureSaving(true);
            const updatedUser = await updateUser(Number(selectedDoctorUserId), {
                practitionerSignatureImage: selectedDoctorSignatureImage || '',
            });

            setDoctorUsers((previousDoctors) =>
                previousDoctors.map((doctor) =>
                    doctor.id === updatedUser.id
                        ? { ...doctor, practitionerSignatureImage: updatedUser.practitionerSignatureImage || '' }
                        : doctor
                )
            );

            await fetchDoctorUsers();
            setSelectedDoctorUserId(String(updatedUser.id));

            addNotification({ type: 'success', title: 'Signature Saved', message: 'Doctor signature updated successfully.' });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to save doctor signature';
            addNotification({ type: 'error', title: 'Save Failed', message, persist: true });
        } finally {
            setIsDoctorSignatureSaving(false);
        }
    };

    // Modal Openers
    const handleAddTest = () => {
        setEditingTest(null);
        setIsTestModalOpen(true);
    };

    const handleEditTest = (test: OrganizationTest) => {
        setEditingTest(test);
        setIsTestModalOpen(true);
    };

    const handleAddAnalyte = () => {
        setEditingAnalyte(null);
        setIsAnalyteModalOpen(true);
    };

    const handleEditAnalyte = (analyte: Analyte) => {
        setEditingAnalyte(analyte);
        setIsAnalyteModalOpen(true);
    };

    // Save Handlers
    const handleSaveTest = async (testData: any, analyteIds?: number[]) => {
        if (!organizationId) return;
        try {
            await createOrUpdateOrganizationTest(organizationId, testData);
            if (analyteIds) {
                await setAnalytesForOrganizationTest(organizationId, testData.testId.toString(), analyteIds.map(String));
            }
            addNotification({ type: 'success', title: 'Test Saved', message: `Test ${testData.testId} has been saved.` });
            setIsTestModalOpen(false);
            fetchData();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'An unknown error occurred';
            addNotification({ type: 'error', title: 'Failed to Save Test', message, persist: true });
        }
    };

    const handleSaveAnalyte = async (analyteData: any) => {
        if (!organizationId) return;
        try {
            await addOrUpdateAnalyteForOrganization(organizationId, analyteData);
            const matchedAnalyte = analytes.find((candidate) => candidate.id === analyteData.analyteId);
            const analyteLabel = matchedAnalyte?.name || `ID ${analyteData.analyteId}`;
            addNotification({ type: 'success', title: 'Analyte Saved', message: `Analyte ${analyteLabel} has been saved.` });
            setIsAnalyteModalOpen(false);
            fetchData();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'An unknown error occurred';
            addNotification({ type: 'error', title: 'Failed to Save Analyte', message, persist: true });
        }
    };

    const handleToggleTestSelection = (testId: number) => {
        setSelectedTestIds(prev => {
            const next = new Set(prev);
            if (next.has(testId)) {
                next.delete(testId);
            } else {
                next.add(testId);
            }
            return next;
        });
    };

    const handleToggleSelectAll = () => {
        if (selectedTestIds.size === orgTests.length) {
            setSelectedTestIds(new Set());
            return;
        }
        setSelectedTestIds(new Set(orgTests.map(test => test.testId)));
    };

    const handleBulkPriceUpdate = async () => {
        if (!organizationId) return;

        const parsedPrice = Number(bulkPrice);
        if (selectedTestIds.size === 0) {
            addNotification({ type: 'error', title: 'No Tests Selected', message: 'Select at least one test to apply bulk pricing.' });
            return;
        }
        if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
            addNotification({ type: 'error', title: 'Invalid Price', message: 'Enter a valid non-negative price for bulk update.' });
            return;
        }

        try {
            await bulkUpdateOrganizationTestPrices(organizationId, Array.from(selectedTestIds), parsedPrice);
            addNotification({
                type: 'success',
                title: 'Bulk Price Updated',
                message: `Updated ${selectedTestIds.size} selected test(s) to ₹${parsedPrice.toFixed(2)}.`
            });
            setSelectedTestIds(new Set());
            setBulkPrice('');
            fetchData();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'An unknown error occurred';
            addNotification({ type: 'error', title: 'Failed Bulk Update', message, persist: true });
        }
    };

    if (isLoading) {
        return <div className="p-8">Loading lab management data...</div>;
    }

    const buttonClass = "px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-cyan-500";
    const thClass = "px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase";
    const tdClass = "px-4 py-4 whitespace-nowrap text-gray-500";

    const toNonNegativeNumber = (value: string, fallback: number) => {
        const parsed = Number(value);
        if (Number.isNaN(parsed) || parsed < 0) {
            return fallback;
        }
        return parsed;
    };

    const previewHeaderHeightMm = toNonNegativeNumber(reportHeaderHeightMm, 34);
    const previewFooterHeightMm = toNonNegativeNumber(reportFooterHeightMm, 24);
    const previewTopMarginMm = toNonNegativeNumber(reportHeaderMarginMm, 0);
    const previewBottomMarginMm = toNonNegativeNumber(reportFooterMarginMm, 0);

    const a4WidthMm = 210;
    const a4HeightMm = 297;
    const previewScale = 1.25; // px per mm
    const previewWidthPx = Math.round(a4WidthMm * previewScale);
    const previewHeightPx = Math.round(a4HeightMm * previewScale);

    const toPx = (mm: number) => Math.round(mm * previewScale);
    const previewHeaderPx = toPx(previewHeaderHeightMm);
    const previewFooterPx = toPx(previewFooterHeightMm);
    const previewTopMarginPx = toPx(previewTopMarginMm);
    const previewBottomMarginPx = toPx(previewBottomMarginMm);
    const normalizedGstin = sanitizeGstinInput(gstin);
    const gstinValidationMessage = getGstinValidationMessage(normalizedGstin);
    const isGstinValid = gstinValidationMessage.length === 0;
    const hasUnsavedBrandingChanges = brandingSnapshot === null || (
        reportHeaderImage !== brandingSnapshot.reportHeaderImage ||
        reportFooterImage !== brandingSnapshot.reportFooterImage ||
        previewTopMarginMm !== brandingSnapshot.reportHeaderMarginMm ||
        previewBottomMarginMm !== brandingSnapshot.reportFooterMarginMm ||
        previewHeaderHeightMm !== brandingSnapshot.reportHeaderHeightMm ||
        previewFooterHeightMm !== brandingSnapshot.reportFooterHeightMm ||
        normalizedGstin !== sanitizeGstinInput(brandingSnapshot.gstin)
    );

    return (
        <div className="w-full max-w-full space-y-6">
            <div className="bg-white p-8 rounded-xl shadow-lg">
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Doctor Signature Management</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Upload and manage doctor signatures used on approved diagnostic reports.
                    </p>
                    {!isAdminUser && (
                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3 inline-block">
                            View-only mode: only Admin can upload or update doctor signatures.
                        </p>
                    )}
                </div>

                {doctorUsers.length === 0 ? (
                    <div className="text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded px-4 py-3">
                        No doctor/pathologist users found in this organization.
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Select Doctor</label>
                                <select
                                    value={selectedDoctorUserId}
                                    onChange={(e) => setSelectedDoctorUserId(e.target.value)}
                                    disabled={!isAdminUser}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md disabled:bg-gray-100"
                                >
                                    {doctorUsers.map((doctor) => {
                                        const doctorName = `${doctor.practitionerFirstName || ''} ${doctor.practitionerLastName || ''}`.trim() || doctor.username;
                                        return (
                                            <option key={doctor.id} value={doctor.id}>
                                                {doctorName} ({doctor.roles.join(', ')})
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Upload Signature</label>
                                {isAdminUser && (
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleDoctorSignatureUpload}
                                        className="block w-full text-sm text-gray-700 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100"
                                    />
                                )}
                                <p className="text-[11px] text-gray-500 mt-1">Recommended transparent PNG. Max size 2MB.</p>
                            </div>
                        </div>

                        <div className="mt-4">
                            {selectedDoctorSignatureImage ? (
                                <div className="inline-block border border-gray-200 rounded-lg px-4 py-3 bg-gray-50">
                                    <p className="text-xs font-semibold text-gray-700 mb-2">Signature Preview</p>
                                    <img src={selectedDoctorSignatureImage} alt="Doctor signature preview" className="max-h-20 object-contain" />
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500">No signature uploaded for selected doctor.</p>
                            )}
                        </div>

                        <div className="mt-4 flex justify-end">
                            {isAdminUser ? (
                                <button
                                    onClick={handleSaveDoctorSignature}
                                    disabled={isDoctorSignatureSaving || !selectedDoctorUserId}
                                    className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    {isDoctorSignatureSaving ? 'Saving...' : 'Save Doctor Signature'}
                                </button>
                            ) : (
                                <div className="text-xs text-gray-600 bg-gray-100 border border-gray-200 rounded px-3 py-2">
                                    Doctor signatures are managed by Admin users.
                                </div>
                            )}
                        </div>

                        <DataTable
                            className="mt-6"
                            columns={[
                                {
                                    key: 'doctor',
                                    header: 'Doctor',
                                    cellClassName: tdClass,
                                    filterValue: (doctor) =>
                                        `${doctor.practitionerFirstName || ''} ${doctor.practitionerLastName || ''}`.trim() || doctor.username,
                                    render: (doctor) =>
                                        `${doctor.practitionerFirstName || ''} ${doctor.practitionerLastName || ''}`.trim() || doctor.username,
                                },
                                {
                                    key: 'roles',
                                    header: 'Role(s)',
                                    cellClassName: tdClass,
                                    filterValue: (doctor) => doctor.roles,
                                    sortValue: (doctor) => doctor.roles.join(', '),
                                    render: (doctor) => doctor.roles.join(', '),
                                },
                                {
                                    key: 'signature',
                                    header: 'Saved Signature',
                                    cellClassName: tdClass,
                                    filterValue: (doctor) => (doctor.practitionerSignatureImage ? 'Uploaded' : 'Not uploaded'),
                                    render: (doctor) => {
                                        const doctorName =
                                            `${doctor.practitionerFirstName || ''} ${doctor.practitionerLastName || ''}`.trim() || doctor.username;
                                        return doctor.practitionerSignatureImage ? (
                                            <img
                                                src={doctor.practitionerSignatureImage}
                                                alt={`${doctorName} signature`}
                                                className="h-12 max-w-[200px] object-contain border border-gray-200 rounded bg-white"
                                            />
                                        ) : (
                                            <span className="text-xs text-gray-500">Not uploaded</span>
                                        );
                                    },
                                },
                                {
                                    key: 'updated',
                                    header: 'Updated',
                                    cellClassName: tdClass,
                                    filterValue: (doctor) => (doctor.updatedAt ? new Date(doctor.updatedAt).toLocaleString() : '—'),
                                    sortValue: (doctor) => (doctor.updatedAt ? new Date(doctor.updatedAt).getTime() : 0),
                                    render: (doctor) => (doctor.updatedAt ? new Date(doctor.updatedAt).toLocaleString() : '—'),
                                },
                            ] as DataTableColumn<User>[]}
                            rows={doctorUsers}
                            rowKey={(doctor) => `doctor-signature-${doctor.id}`}
                        />
                    </>
                )}
            </div>

            <div className="bg-white p-8 rounded-xl shadow-lg">
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Report Header/Footer Branding</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Upload organization-specific header/footer images for reports with header. For reports without header, define top/bottom margins (mm) so content stays within printable area.
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                        Keep it simple: upload ready banner images and set heights. The preview below shows exactly what will be saved.
                    </p>
                    {!isAdminUser && (
                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3 inline-block">
                            View-only mode: only Admin can upload or modify header/footer branding.
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <label className="block text-sm font-semibold text-gray-700">Header Image</label>
                        {isAdminUser && (
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleHeaderImageUpload}
                                className="block w-full text-sm text-gray-700 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100"
                            />
                        )}
                        {reportHeaderImage && (
                            <img src={reportHeaderImage} alt="Header preview" className="w-full max-h-32 object-contain border rounded-md p-2 bg-gray-50" />
                        )}
                        {isAdminUser && reportHeaderImage && (
                            <button
                                onClick={() => setReportHeaderImage('')}
                                className="text-xs text-red-600 hover:text-red-700"
                            >
                                Remove header image
                            </button>
                        )}
                        <p className="text-[11px] text-gray-500">
                            Validation: max 2MB, minimum 1200x180px, recommended 2200x360px, wide aspect ratio.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <label className="block text-sm font-semibold text-gray-700">Footer Image</label>
                        {isAdminUser && (
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFooterImageUpload}
                                className="block w-full text-sm text-gray-700 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100"
                            />
                        )}
                        {reportFooterImage && (
                            <img src={reportFooterImage} alt="Footer preview" className="w-full max-h-32 object-contain border rounded-md p-2 bg-gray-50" />
                        )}
                        {isAdminUser && reportFooterImage && (
                            <button
                                onClick={() => setReportFooterImage('')}
                                className="text-xs text-red-600 hover:text-red-700"
                            >
                                Remove footer image
                            </button>
                        )}
                        <p className="text-[11px] text-gray-500">
                            Validation: max 2MB, minimum 1200x130px, recommended 2200x260px, wide aspect ratio.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Header Margin (mm) for report without header</label>
                        <input
                            type="number"
                            min={0}
                            value={reportHeaderMarginMm}
                            onChange={(e) => setReportHeaderMarginMm(e.target.value)}
                            disabled={!isAdminUser}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Footer Margin (mm) for report without header</label>
                        <input
                            type="number"
                            min={0}
                            value={reportFooterMarginMm}
                            onChange={(e) => setReportFooterMarginMm(e.target.value)}
                            disabled={!isAdminUser}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Header Height (mm) for report with header</label>
                        <input
                            type="number"
                            min={0}
                            value={reportHeaderHeightMm}
                            onChange={(e) => setReportHeaderHeightMm(e.target.value)}
                            disabled={!isAdminUser}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Footer Height (mm) for report with header</label>
                        <input
                            type="number"
                            min={0}
                            value={reportFooterHeightMm}
                            onChange={(e) => setReportFooterHeightMm(e.target.value)}
                            disabled={!isAdminUser}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">GSTIN (for Billing Invoice)</label>
                        <input
                            type="text"
                            value={gstin}
                            onChange={(e) => setGstin(sanitizeGstinInput(e.target.value))}
                            disabled={!isAdminUser}
                            maxLength={15}
                            placeholder="27ABCDE1234F1Z5"
                            className={`w-full px-3 py-2 border rounded-md ${!isGstinValid ? 'border-red-400 bg-red-50 focus:outline-none focus:ring-1 focus:ring-red-400' : 'border-gray-300'}`}
                        />
                        <p className="text-[11px] text-gray-500 mt-1">Optional. Used on invoice print/PDF. Format: 15-char GSTIN (e.g., 27ABCDE1234F1Z5).</p>
                        {!isGstinValid && (
                            <p className="text-[11px] text-red-600 mt-1 font-medium">{gstinValidationMessage}</p>
                        )}
                    </div>
                </div>

                <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <h3 className="text-sm font-semibold text-gray-800 mb-1">Live A4 Ruler Preview</h3>
                    <p className="text-xs text-gray-600 mb-3">
                        Adjust height/margin values above and watch this A4 preview update in real-time before saving.
                    </p>

                    <div className="flex flex-col xl:flex-row gap-6">
                        <div>
                            <div
                                className="relative border border-gray-300 bg-white shadow-sm overflow-hidden"
                                style={{ width: previewWidthPx, height: previewHeightPx }}
                            >
                                {/* Horizontal ruler */}
                                <div className="absolute top-0 left-0 right-0 h-5 bg-gray-100 border-b border-gray-300 z-20">
                                    {Array.from({ length: Math.floor(a4WidthMm / 10) + 1 }, (_, i) => {
                                        const mm = i * 10;
                                        const left = toPx(mm);
                                        return (
                                            <div key={`hr-${mm}`} className="absolute" style={{ left }}>
                                                <div className="w-px h-3 bg-gray-500" />
                                                {mm % 50 === 0 && (
                                                    <span className="absolute top-3 -translate-x-1/2 text-[9px] text-gray-600">{mm}</span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Vertical ruler */}
                                <div className="absolute top-0 left-0 bottom-0 w-5 bg-gray-100 border-r border-gray-300 z-20">
                                    {Array.from({ length: Math.floor(a4HeightMm / 10) + 1 }, (_, i) => {
                                        const mm = i * 10;
                                        const top = toPx(mm);
                                        return (
                                            <div key={`vr-${mm}`} className="absolute" style={{ top }}>
                                                <div className="h-px w-3 bg-gray-500" />
                                                {mm % 50 === 0 && (
                                                    <span className="absolute left-3 -translate-y-1/2 text-[9px] text-gray-600">{mm}</span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* A4 content area offset from rulers */}
                                <div className="absolute" style={{ left: 20, top: 20, width: previewWidthPx - 20, height: previewHeightPx - 20 }}>
                                    {/* Header band (with header mode) */}
                                    <div
                                        className="absolute left-0 right-0 bg-cyan-100/80 border-b border-cyan-300 overflow-hidden"
                                        style={{ top: 0, height: previewHeaderPx }}
                                    >
                                        {reportHeaderImage && (
                                            <img
                                                src={reportHeaderImage}
                                                alt="Header overlay preview"
                                                className="absolute inset-0 w-full h-full object-contain"
                                            />
                                        )}
                                        <span className="absolute right-2 top-1 text-[10px] font-semibold text-cyan-800">
                                            Header {previewHeaderHeightMm}mm
                                        </span>
                                    </div>

                                    {/* Footer band (with header mode) */}
                                    <div
                                        className="absolute left-0 right-0 bg-teal-100/80 border-t border-teal-300 overflow-hidden"
                                        style={{ bottom: 0, height: previewFooterPx }}
                                    >
                                        {reportFooterImage && (
                                            <img
                                                src={reportFooterImage}
                                                alt="Footer overlay preview"
                                                className="absolute inset-0 w-full h-full object-contain"
                                            />
                                        )}
                                        <span className="absolute right-2 bottom-1 text-[10px] font-semibold text-teal-800">
                                            Footer {previewFooterHeightMm}mm
                                        </span>
                                    </div>

                                    {/* Content zone (with header mode) */}
                                    <div
                                        className="absolute left-0 right-0 border-2 border-dashed border-amber-400 bg-amber-50/40"
                                        style={{ top: previewHeaderPx, bottom: previewFooterPx }}
                                    >
                                        <span className="absolute left-2 top-1 text-[10px] font-semibold text-amber-700">Content Zone (with header)</span>
                                    </div>

                                    {/* Content zone (without header mode) */}
                                    <div
                                        className="absolute left-3 right-3 border-2 border-dotted border-indigo-400"
                                        style={{ top: previewTopMarginPx, bottom: previewBottomMarginPx }}
                                    >
                                        <span className="absolute left-2 top-1 text-[10px] font-semibold text-indigo-700">
                                            Content Zone (without header)
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="text-xs text-gray-700 space-y-2">
                            <p className="font-semibold text-gray-800">Preview legend</p>
                            <p><span className="inline-block w-3 h-3 mr-1 align-middle bg-cyan-100 border border-cyan-300" /> Header strip (with header)</p>
                            <p><span className="inline-block w-3 h-3 mr-1 align-middle bg-teal-100 border border-teal-300" /> Footer strip (with header)</p>
                            <p><span className="inline-block w-3 h-3 mr-1 align-middle bg-amber-50 border border-amber-400" /> Data area between header & footer</p>
                            <p><span className="inline-block w-3 h-3 mr-1 align-middle border-2 border-dotted border-indigo-400" /> Data area using top/bottom margins (without header)</p>
                            <div className="pt-2 border-t border-gray-200 mt-2 space-y-1">
                                <p>Current header height: <strong>{previewHeaderHeightMm}mm</strong></p>
                                <p>Current footer height: <strong>{previewFooterHeightMm}mm</strong></p>
                                <p>Top margin (without header): <strong>{previewTopMarginMm}mm</strong></p>
                                <p>Bottom margin (without header): <strong>{previewBottomMarginMm}mm</strong></p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-6 flex justify-end">
                    {isAdminUser ? (
                        <>
                            {hasUnsavedBrandingChanges && (
                                <div className="mr-4 self-center text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-1.5">
                                    Preview is updated. Click Save Branding Settings to apply.
                                </div>
                            )}
                            <button
                                onClick={handleSaveReportBranding}
                                disabled={isBrandingSaving || !hasUnsavedBrandingChanges || !isGstinValid}
                                className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                            >
                                {isBrandingSaving ? 'Saving...' : 'Save Branding Settings'}
                            </button>
                        </>
                    ) : (
                        <div className="text-xs text-gray-600 bg-gray-100 border border-gray-200 rounded px-3 py-2">
                            Branding settings are managed by Admin users.
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Available Organization Tests</h2>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">Sort:</span>
                            <select
                                value={`${sortBy}:${sortDir}`}
                                onChange={(e) => {
                                    const [by, dir] = e.target.value.split(':');
                                    setSortBy(by);
                                    setSortDir(dir);
                                }}
                                className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg shadow-sm font-semibold text-gray-600 bg-white cursor-pointer transition-all"
                            >
                                <option value="name:ASC">Name A-Z</option>
                                <option value="name:DESC">Name Z-A</option>
                                <option value="price:DESC">Price (High to Low)</option>
                                <option value="price:ASC">Price (Low to High)</option>
                                <option value="analytes:DESC">Analytes Count</option>
                            </select>
                        </div>
                        <button onClick={handleAddTest} className={buttonClass}>Add New Test</button>
                    </div>
                </div>
                <div className="mb-4 flex flex-col md:flex-row md:items-center gap-3">
                    <div className="text-sm text-gray-600">
                        {selectedTestIds.size} selected for bulk price update
                    </div>
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={bulkPrice}
                        onChange={(e) => setBulkPrice(e.target.value)}
                        placeholder="Bulk price (e.g. 299.00)"
                        className="px-3 py-2 border border-gray-300 rounded-md"
                    />
                    <button
                        onClick={handleBulkPriceUpdate}
                        className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                        disabled={selectedTestIds.size === 0 || !bulkPrice}
                    >
                        Apply to Selected
                    </button>
                </div>
                <DataTable
                    columns={[
                        {
                            key: 'select',
                            header: '',
                            filterable: false,
                            sortable: false,
                            cellClassName: tdClass,
                            render: (test) => (
                                <input
                                    type="checkbox"
                                    checked={selectedTestIds.has(test.testId)}
                                    onChange={() => handleToggleTestSelection(test.testId)}
                                    aria-label={`Select ${test.testName}`}
                                />
                            ),
                        },
                        {
                            key: 'name',
                            header: 'Name',
                            cellClassName: `font-medium text-gray-900 ${tdClass}`,
                            filterValue: (test) => test.testName,
                            render: (test) => test.testName,
                        },
                        {
                            key: 'localCode',
                            header: 'Local Code',
                            cellClassName: tdClass,
                            filterValue: (test) => test.testLocalCode,
                            render: (test) => test.testLocalCode,
                        },
                        {
                            key: 'price',
                            header: 'Price',
                            cellClassName: tdClass,
                            filterValue: (test) => (test.price !== null ? `₹${test.price.toFixed(2)}` : '—'),
                            sortValue: (test) => test.price ?? 0,
                            render: (test) => (test.price !== null ? `₹${test.price.toFixed(2)}` : '—'),
                        },
                        {
                            key: 'specimenType',
                            header: 'Specimen Type',
                            cellClassName: tdClass,
                            filterValue: (test) => test.specimenTypeName || 'None',
                            render: (test) => test.specimenTypeName || 'None',
                        },
                        {
                            key: 'status',
                            header: 'Status',
                            cellClassName: tdClass,
                            filterValue: (test) => (test.isEnabled ? 'Enabled' : 'Disabled'),
                            render: (test) => (test.isEnabled ? 'Enabled' : 'Disabled'),
                        },
                        {
                            key: 'analytes',
                            header: 'Analytes',
                            cellClassName: tdClass,
                            filterValue: (test) => test.analyteIds?.length ?? 0,
                            sortValue: (test) => test.analyteIds?.length ?? 0,
                            render: (test) => test.analyteIds?.length ?? 0,
                        },
                        {
                            key: 'actions',
                            header: 'Actions',
                            filterable: false,
                            sortable: false,
                            cellClassName: `${tdClass} space-x-2`,
                            render: (test) => (
                                <button onClick={() => handleEditTest(test)} className="text-indigo-600 hover:text-indigo-900 font-semibold">
                                    Edit / Manage
                                </button>
                            ),
                        },
                    ] as DataTableColumn<OrganizationTest>[]}
                    rows={sortedOrgTests}
                    rowKey={(test) => String(test.testId)}
                />
            </div>

            <div className="bg-white p-8 rounded-xl shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Available Organization Analytes</h2>
                    <button onClick={handleAddAnalyte} className={buttonClass}>Add New Analyte</button>
                </div>
                <DataTable
                    columns={[
                        {
                            key: 'name',
                            header: 'Name',
                            cellClassName: `font-medium text-gray-900 ${tdClass}`,
                            filterValue: (analyte) => analyte.name,
                            render: (analyte) => analyte.name,
                        },
                        {
                            key: 'code',
                            header: 'Code',
                            cellClassName: tdClass,
                            filterValue: (analyte) => analyte.code,
                            render: (analyte) => analyte.code,
                        },
                        {
                            key: 'bioReference',
                            header: 'Bio. Reference',
                            cellClassName: tdClass,
                            filterValue: (analyte) => analyte.bioReference,
                            render: (analyte) => analyte.bioReference,
                        },
                        {
                            key: 'source',
                            header: 'Source',
                            cellClassName: tdClass,
                            filterValue: (analyte) => (analyte.isOrgSpecific ? 'Organization' : 'Common'),
                            render: (analyte) => (analyte.isOrgSpecific ? 'Organization' : 'Common'),
                        },
                        {
                            key: 'actions',
                            header: 'Actions',
                            filterable: false,
                            sortable: false,
                            cellClassName: tdClass,
                            render: (analyte) => (
                                <button onClick={() => handleEditAnalyte(analyte)} className="text-indigo-600 hover:text-indigo-900 font-semibold">
                                    Edit
                                </button>
                            ),
                        },
                    ] as DataTableColumn<Analyte>[]}
                    rows={analytes}
                    rowKey={(analyte) => String(analyte.id)}
                />
            </div>

            <TestFormModal
                isOpen={isTestModalOpen}
                onClose={() => setIsTestModalOpen(false)}
                onSave={handleSaveTest}
                test={editingTest}
                availableTests={masterTests}
                specimenTypes={specimenTypes}
                allAnalytes={analytes}
            />
            <AnalyteFormModal
                isOpen={isAnalyteModalOpen}
                onClose={() => setIsAnalyteModalOpen(false)}
                onSave={handleSaveAnalyte}
                analyte={editingAnalyte}
                analyteOptions={
                    editingAnalyte
                        ? analytes
                        : analytes
                            .sort((a, b) => a.name.localeCompare(b.name))
                }
            />
        </div>
    );
};

export default LabManagement;
