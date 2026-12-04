/**
 * Shared helpers for observation result entry, coded options, deduplication, and report naming.
 */

export const DEFAULT_CODED_OPTIONS = [
    'Negative',
    'Positive',
    'Trace',
    'Present',
    'Absent',
    'Normal',
    'Abnormal',
    'Nil',
    '1+',
    '2+',
    '3+',
    '4+',
];

export const URINALYSIS_CODED_OPTIONS = ['Negative', 'Trace', '1+', '2+', '3+', '4+', 'Positive'];

export const parseObservationId = (observationId: string | number): number => {
    const match = String(observationId || '').match(/(\d+)$/);
    return match ? Number(match[1]) : 0;
};

export const getObservationIds = (observations: Array<{ id: string | number }>): number[] =>
    observations
        .map((obs) => parseObservationId(obs?.id))
        .filter((id) => Number.isInteger(id) && id > 0);

export const parseAnalyteId = (analyteId: unknown): number | null => {
    const match = String(analyteId ?? '').match(/(\d+)$/);
    if (!match) return null;
    const parsed = Number(match[1]);
    return Number.isFinite(parsed) ? parsed : null;
};

const normalizeKeyToken = (value: unknown): string => String(value ?? '').trim().toLowerCase();

export const getObservationCompositeKey = (obs: any): string => {
    const analyteId = parseAnalyteId(obs?.analyteId);
    if (analyteId !== null) {
        return `analyte-id::${analyteId}`;
    }
    const analyteName = normalizeKeyToken(obs?.analyteName || 'unknown-analyte');
    const unit = normalizeKeyToken(obs?.unit || 'na');
    return `analyte-name::${analyteName}::unit::${unit}`;
};

export const pickLatestObservation = (existingObs: any, candidateObs: any): any => {
    const existingTime = existingObs?.effectiveDateTime ? new Date(existingObs.effectiveDateTime).getTime() : 0;
    const candidateTime = candidateObs?.effectiveDateTime ? new Date(candidateObs.effectiveDateTime).getTime() : 0;

    if (candidateTime !== existingTime) {
        return candidateTime > existingTime ? candidateObs : existingObs;
    }

    return parseObservationId(candidateObs?.id) > parseObservationId(existingObs?.id)
        ? candidateObs
        : existingObs;
};

export const inferResultType = (obs: any): 'numeric' | 'text' | 'coded' => {
    if (obs?.valueNumeric !== null && obs?.valueNumeric !== undefined) return 'numeric';
    if (obs?.valueCode) return 'coded';
    return 'text';
};

export const getObservationDisplayValue = (obs: any): string => {
    if (obs?.valueNumeric !== null && obs?.valueNumeric !== undefined) {
        const unit = obs?.unit ? ` ${obs.unit}` : '';
        return `${obs.valueNumeric}${unit}`;
    }
    if (obs?.valueString) return obs.valueString;
    if (obs?.valueCode) return obs.valueCode;
    return 'No value';
};

export const sanitizeFileNamePart = (value: string | null | undefined): string => {
    const normalized = String(value ?? '').trim();
    if (!normalized) return 'na';
    return (
        normalized
            .replace(/[^a-zA-Z0-9._-]+/g, '_')
            .replace(/_+/g, '_')
            .replace(/^_+|_+$/g, '') || 'na'
    );
};

export const buildReportDownloadName = (
    organizationName: string | null | undefined,
    patientName: string | null | undefined,
    registrationId: string | null | undefined,
    reportType: 'regular' | 'smart'
): string =>
    `${sanitizeFileNamePart(organizationName)}_${sanitizeFileNamePart(patientName)}_${sanitizeFileNamePart(registrationId)}_${reportType}.pdf`;

export const isUrinalysisObservation = (obs: { testName?: string; analyteName?: string; id?: string }): boolean => {
    const searchable = `${obs?.testName || ''} ${obs?.analyteName || ''} ${obs?.id || ''}`.toLowerCase();
    return searchable.includes('urine') || searchable.includes('urinalysis');
};

export const getCodedOptionsForObservation = (
    currentValueRaw: string | null | undefined,
    searchableMeta: { testName?: string; analyteName?: string; id?: string },
    useDefaultFallback = true
): string[] => {
    const isUrinalysis = isUrinalysisObservation(searchableMeta);
    const baseOptions = isUrinalysis
        ? URINALYSIS_CODED_OPTIONS
        : useDefaultFallback
        ? DEFAULT_CODED_OPTIONS
        : URINALYSIS_CODED_OPTIONS;

    const currentValue = String(currentValueRaw || '').trim();
    if (!currentValue || baseOptions.includes(currentValue)) {
        return baseOptions;
    }
    return [currentValue, ...baseOptions];
};
