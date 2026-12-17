import type { RangeTier, RangeType } from '../../../types';

export interface RangeTypeOption {
    value: RangeType;
    label: string;
    example: string;
    description: string;
}

export const RANGE_TYPE_OPTIONS: RangeTypeOption[] = [
    {
        value: 'NUMERIC_RANGE',
        label: 'Numeric Range',
        example: '13.0 – 17.0',
        description: 'Standard low–high interval with optional critical panic bounds.',
    },
    {
        value: 'THRESHOLD',
        label: 'One-Sided Cutoff',
        example: '< 7.0 or ≥ 40',
        description: 'Upper or lower cutoff limit (e.g. CRP < 6, S/CO < 1.0).',
    },
    {
        value: 'MULTI_TIER',
        label: 'Multi-Tier Categories',
        example: 'Normal | Pre-Diabetic | Diabetic',
        description: 'Multiple clinical decision zones with auto-synced interpretation rules.',
    },
    {
        value: 'PHASE_BASED',
        label: 'Phase / Condition',
        example: 'Follicular / 1st Trim / Fasting',
        description: 'Context-specific bounds selectable during Test Entry.',
    },
    {
        value: 'TITER',
        label: 'Titer / Dilution',
        example: 'Significant ≥ 1:80',
        description: 'Serology dilution ratio threshold (Widal, ASO, ANA, RF).',
    },
    {
        value: 'QUALITATIVE',
        label: 'Qualitative (Text)',
        example: 'Negative / Clear / Absent',
        description: 'Expected non-numeric outcome; mismatches flag Abnormal.',
    },
    {
        value: 'SEMI_QUANTITATIVE',
        label: 'Semi-Quantitative',
        example: 'Negative, Trace, 1+, 2+, 3+, 4+',
        description: 'Ordered graded scale with a normal cutoff grade.',
    },
];

export const DEFAULT_SEMI_QUANT_GRADES: RangeTier[] = [
    { operator: 'EQ', label: 'Negative', flag: 'N' },
    { operator: 'EQ', label: 'Trace', flag: 'N' },
    { operator: 'EQ', label: '1+', flag: 'H' },
    { operator: 'EQ', label: '2+', flag: 'H' },
    { operator: 'EQ', label: '3+', flag: 'H' },
    { operator: 'EQ', label: '4+', flag: 'HH' },
];

export const DEFAULT_MULTI_TIER_ROWS: RangeTier[] = [
    { operator: 'BETWEEN', min: 4.0, max: 5.6, label: 'Normal', flag: 'N', priority: 'Routine' },
    { operator: 'BETWEEN', min: 5.7, max: 6.4, label: 'Borderline', flag: 'H', priority: 'Priority' },
    { operator: 'GT', min: 6.5, max: null, label: 'High', flag: 'HH', priority: 'Critical' },
];
