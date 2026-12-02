/**
 * ISO/IEC 15417 Code 128 (Subset B) 1D Barcode SVG Generator
 * Zero-dependency vector barcode generator for thermal sticker & A4 Desmat 48 printing.
 */

const CODE128_PATTERNS = [
    '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
    '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
    '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
    '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
    '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
    '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
    '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
    '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
    '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
    '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
    '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

const START_B = 104;
const STOP = 106;
const QUIET_ZONE_MODULES = 10;

export interface BarcodeSvgOptions {
    width?: number;
    height?: number;
    lineColor?: string;
    backgroundColor?: string;
}

/**
 * Encodes printable ASCII string into Code 128 binary modules (true = black bar, false = white space).
 */
export function encodeCode128(text: string): boolean[] {
    const sanitized = (text || '').replace(/[^\x20-\x7E]/g, '');
    if (!sanitized) return [];

    const symbols: number[] = [START_B];
    let checksumSum = START_B;

    for (let i = 0; i < sanitized.length; i++) {
        const symbolVal = sanitized.charCodeAt(i) - 32;
        symbols.push(symbolVal);
        checksumSum += (i + 1) * symbolVal;
    }

    symbols.push(checksumSum % 103);
    symbols.push(STOP);

    const modules: boolean[] = [];
    for (let q = 0; q < QUIET_ZONE_MODULES; q++) modules.push(false);

    for (const sym of symbols) {
        const pattern = CODE128_PATTERNS[sym];
        let isBar = true;
        for (let p = 0; p < pattern.length; p++) {
            const run = parseInt(pattern[p], 10);
            for (let w = 0; w < run; w++) {
                modules.push(isBar);
            }
            isBar = !isBar;
        }
    }

    for (let q = 0; q < QUIET_ZONE_MODULES; q++) modules.push(false);
    return modules;
}

/**
 * Generates a crisp, self-contained Code 128 SVG string with explicit viewBox and aspect-ratio preservation.
 */
export function generateCode128SvgString(
    text: string,
    options: BarcodeSvgOptions = {}
): string {
    const moduleWidth = options.width ?? 1.25;
    const barHeight = options.height ?? 32;
    const lineColor = options.lineColor ?? '#000000';
    const bgColor = options.backgroundColor ?? 'transparent';

    const modules = encodeCode128(text);
    if (modules.length === 0) {
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 20"></svg>';
    }

    const totalWidth = Math.ceil(modules.length * moduleWidth);
    let rects = '';
    let runLength = 0;
    let startX = 0;

    for (let i = 0; i < modules.length; i++) {
        if (modules[i]) {
            if (runLength === 0) startX = i * moduleWidth;
            runLength++;
        } else if (runLength > 0) {
            rects += `<rect x="${startX.toFixed(2)}" y="0" width="${(runLength * moduleWidth).toFixed(2)}" height="${barHeight}" fill="${lineColor}"/>`;
            runLength = 0;
        }
    }

    if (runLength > 0) {
        rects += `<rect x="${startX.toFixed(2)}" y="0" width="${(runLength * moduleWidth).toFixed(2)}" height="${barHeight}" fill="${lineColor}"/>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${barHeight}" preserveAspectRatio="xMidYMid meet" style="width:100%;max-width:${totalWidth}px;height:${barHeight}px;background:${bgColor};shape-rendering:crispEdges;display:block;margin:0 auto;">${rects}</svg>`;
}
