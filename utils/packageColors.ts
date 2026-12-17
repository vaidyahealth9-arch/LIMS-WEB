export interface PackageColorPreset {
    name: string;
    hex: string;
}

export const DEFAULT_PACKAGE_COLOR = '#0D9488';

export const PACKAGE_COLOR_PRESETS: PackageColorPreset[] = [
    { name: 'Teal (Default)', hex: '#0D9488' },
    { name: 'Ocean Blue', hex: '#2563EB' },
    { name: 'Indigo', hex: '#4F46E5' },
    { name: 'Violet', hex: '#7C3AED' },
    { name: 'Fuchsia', hex: '#C026D3' },
    { name: 'Rose', hex: '#E11D48' },
    { name: 'Orange', hex: '#EA580C' },
    { name: 'Amber', hex: '#D97706' },
    { name: 'Emerald', hex: '#059669' },
    { name: 'Slate', hex: '#475569' },
];

/**
 * Normalizes a 3- or 6-digit hex color to uppercase #RRGGBB, or returns null if invalid.
 */
export function normalizeHexColor(color?: string | null): string | null {
    if (!color) return null;
    const trimmed = color.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
        return trimmed.toUpperCase();
    }
    if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
        const [, r, g, b] = trimmed.split('');
        return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
    return null;
}

/**
 * Converts a normalized hex color to { r, g, b } components (0-255).
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
    const normalized = normalizeHexColor(hex) || DEFAULT_PACKAGE_COLOR;
    return {
        r: parseInt(normalized.slice(1, 3), 16),
        g: parseInt(normalized.slice(3, 5), 16),
        b: parseInt(normalized.slice(5, 7), 16),
    };
}

/**
 * Converts RGB components (0-255) to an uppercase #RRGGBB hex string.
 */
export function rgbToHex(r: number, g: number, b: number): string {
    const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(Number.isFinite(n) ? n : 0)));
    const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Picks high-contrast foreground text (#FFFFFF or #0F172A) for a given hex background.
 */
export function getContrastTextColor(hex: string): '#FFFFFF' | '#0F172A' {
    const normalized = normalizeHexColor(hex) || DEFAULT_PACKAGE_COLOR;
    const r = parseInt(normalized.slice(1, 3), 16);
    const g = parseInt(normalized.slice(3, 5), 16);
    const b = parseInt(normalized.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

export interface PackageAccentTheme {
    hex: string;
    textOnAccent: '#FFFFFF' | '#0F172A';
    softBg: string;
    hoverBg: string;
    softBorder: string;
    ringShadow: string;
    badgeBg: string;
}

/**
 * Computes consistent inline style tokens for a package's highlight color.
 */
export function getPackageAccent(color?: string | null): PackageAccentTheme {
    const hex = normalizeHexColor(color) || DEFAULT_PACKAGE_COLOR;
    const textOnAccent = getContrastTextColor(hex);
    return {
        hex,
        textOnAccent,
        softBg: `${hex}14`,
        hoverBg: `${hex}22`,
        softBorder: `${hex}55`,
        ringShadow: `0 0 0 3px ${hex}33`,
        badgeBg: textOnAccent === '#FFFFFF' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(15, 23, 42, 0.12)',
    };
}
