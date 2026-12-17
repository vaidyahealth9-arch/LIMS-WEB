import { ROLL_PRESET_SPECS, type BarcodePrintMode, type ThermalRollPreset } from '../BarcodeLabelSheet';

export interface PrintIframeOptions {
    printableElement: HTMLElement;
    printType: 'bill' | 'barcode' | 'report' | 'banner';
    billFormat: 'a4' | 'thermal';
    includeHeader: boolean;
    invoiceNumber: string;
    barcodeMode: BarcodePrintMode;
    rollPreset: ThermalRollPreset;
    onFinish: () => void;
}

/**
 * Renders a cloned HTML print target inside a hidden iframe with scoped @page rules and triggers print().
 */
export const printHtmlElementInIframe = ({
    printableElement,
    printType,
    billFormat,
    includeHeader,
    invoiceNumber,
    barcodeMode,
    rollPreset,
    onFinish,
}: PrintIframeOptions): void => {
    const isThermalBill = billFormat === 'thermal' && printType === 'bill';
    const isBarcode = printType === 'barcode';
    const isThermalBarcode = isBarcode && barcodeMode === 'roll';
    const rollSpec = ROLL_PRESET_SPECS[rollPreset];

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = isThermalBill ? '80mm' : isThermalBarcode ? `${rollSpec.widthMm}mm` : '210mm';
    iframe.style.height = isThermalBarcode ? `${rollSpec.heightMm}mm` : '297mm';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow?.document;
    if (!iframeDoc) {
        onFinish();
        window.print();
        return;
    }

    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
        .map((node) => node.outerHTML)
        .join('\n');

    const printContent = printableElement.innerHTML;
    const a4MinHeight = includeHeader ? '277mm' : '297mm';
    const bodyPadding = isThermalBill
        ? '2mm'
        : isBarcode
        ? '0'
        : includeHeader
        ? '10mm 12mm'
        : '0 12mm';

    iframeDoc.open();
    iframeDoc.write(`
        <!DOCTYPE html>
        <html>
            <head>
                <title>${printType === 'bill' ? invoiceNumber : 'Print'}</title>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
                <script src="https://cdn.tailwindcss.com"></script>
                ${styles}
                <style>
                    @page {
                        margin: 0;
                        size: ${isThermalBill ? '80mm auto' : isThermalBarcode ? `${rollSpec.widthMm}mm ${rollSpec.heightMm}mm` : 'A4 portrait'};
                    }
                    * { box-sizing: border-box; }
                    body {
                        margin: 0;
                        padding: ${bodyPadding};
                        background: white;
                        color: #0f172a;
                        font-family: 'Inter', -apple-system, sans-serif;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    .tabular-nums { font-variant-numeric: tabular-nums; }
                    .print-a4-invoice {
                        width: 100% !important;
                        max-width: none !important;
                        min-height: ${a4MinHeight} !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        border: none !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        display: flex !important;
                        flex-direction: column !important;
                    }
                    .print-a4-footer {
                        margin-top: auto !important;
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }
                    .print-thermal-receipt {
                        width: 100% !important;
                        max-width: 76mm !important;
                        margin: 0 auto !important;
                        padding: 0 !important;
                    }
                    .print-barcode-list {
                        display: block !important;
                        width: ${rollSpec.widthMm}mm !important;
                        max-width: none !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    .print-barcode-sticker {
                        width: ${rollSpec.widthMm}mm !important;
                        height: ${rollSpec.heightMm}mm !important;
                        margin: 0 !important;
                        border: none !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        page-break-after: always !important;
                        break-after: page !important;
                        overflow: hidden !important;
                    }
                    .print-barcode-sticker:last-child {
                        page-break-after: auto !important;
                        break-after: auto !important;
                    }
                    .print-desmat48-sheet {
                        width: 210mm !important;
                        min-height: 297mm !important;
                        margin: 0 !important;
                        border: none !important;
                        box-shadow: none !important;
                    }
                    .print-desmat48-slot { border: none !important; }
                    .print-desmat48-empty { border: none !important; color: transparent !important; }
                    @media print {
                        html, body, body * { visibility: visible !important; }
                    }
                </style>
            </head>
            <body>
                ${printContent}
                <script>
                    window.onload = function() {
                        setTimeout(function() {
                            window.onafterprint = function() {
                                window.parent.postMessage('print-finished', '*');
                            };
                            window.focus();
                            window.print();
                        }, 250);
                    };
                </script>
            </body>
        </html>
    `);
    iframeDoc.close();

    const handleMessage = (e: MessageEvent) => {
        if (e.data === 'print-finished') {
            window.removeEventListener('message', handleMessage);
            setTimeout(() => {
                if (document.body.contains(iframe)) {
                    document.body.removeChild(iframe);
                }
                onFinish();
            }, 300);
        }
    };
    window.addEventListener('message', handleMessage);

    setTimeout(() => {
        onFinish();
    }, 5000);
};
