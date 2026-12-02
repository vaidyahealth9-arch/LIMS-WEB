import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import Barcode from 'react-barcode';
import { X, Printer } from 'lucide-react';

interface BarcodeItem {
    barcode: string;
    patientName: string;
    patientMrn?: string;
    patientAgeGender?: string;
    tubeType?: string;
    testNames?: string[];
    collectedAt?: string;
}

interface BarcodeStickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    items: BarcodeItem[];
}

const BarcodeStickerModal: React.FC<BarcodeStickerModalProps> = ({ isOpen, onClose, items }) => {
    const printAreaRef = useRef<HTMLDivElement>(null);

    const handlePrint = () => {
        const content = printAreaRef.current;
        if (!content) return;

        const printWindow = window.open('', '', 'width=650,height=500');
        if (!printWindow) return;

        printWindow.document.write(`
            <html>
                <head>
                    <title>Thermal Barcode Stickers (50x25mm)</title>
                    <style>
                        @page {
                            size: 50mm 25mm;
                            margin: 0;
                        }
                        body {
                            margin: 0;
                            padding: 0;
                            font-family: Arial, sans-serif;
                            -webkit-print-color-adjust: exact;
                        }
                        .sticker {
                            width: 50mm;
                            height: 25mm;
                            box-sizing: border-box;
                            padding: 1.5mm 2mm;
                            page-break-after: always;
                            display: flex;
                            flex-direction: column;
                            justify-content: space-between;
                            overflow: hidden;
                        }
                        .header-row {
                            display: flex;
                            justify-content: space-between;
                            font-size: 7.5pt;
                            font-weight: bold;
                            line-height: 1.1;
                            white-space: nowrap;
                            overflow: hidden;
                            text-overflow: ellipsis;
                        }
                        .barcode-wrap {
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            margin: 0.5mm 0;
                        }
                        .barcode-wrap svg {
                            max-width: 46mm;
                            height: 12mm !important;
                        }
                        .footer-row {
                            display: flex;
                            justify-content: space-between;
                            font-size: 6.5pt;
                            color: #111;
                            line-height: 1;
                        }
                    </style>
                </head>
                <body>
                    ${content.innerHTML}
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 300);
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[9000] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200">
                {/* Header */}
                <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Printer className="w-5 h-5 text-teal-400" />
                        <div>
                            <h3 className="font-bold text-sm">Specimen Tube Barcode Labels</h3>
                            <p className="text-[11px] text-slate-400">Formatted for 50x25mm thermal sticker printers (Zebra/TSC)</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body / Preview */}
                <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto bg-slate-100">
                    <div ref={printAreaRef} className="flex flex-col gap-4 items-center">
                        {items.map((item, idx) => (
                            <div
                                key={idx}
                                className="sticker bg-white border border-slate-300 shadow-xs rounded-sm"
                                style={{ width: '50mm', height: '25mm', padding: '1.5mm 2mm', boxSizing: 'border-box' }}
                            >
                                <div className="header-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '7.5pt', fontWeight: 'bold' }}>
                                    <span style={{ maxWidth: '30mm', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {item.patientName || 'Patient'}
                                    </span>
                                    <span>{item.patientAgeGender || ''}</span>
                                </div>

                                <div className="barcode-wrap" style={{ display: 'flex', justifyContent: 'center', margin: '0.5mm 0' }}>
                                    <Barcode
                                        value={item.barcode}
                                        format="CODE128"
                                        width={1.2}
                                        height={28}
                                        fontSize={9}
                                        margin={0}
                                        displayValue={true}
                                    />
                                </div>

                                <div className="footer-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '6.5pt', color: '#222' }}>
                                    <span>{item.tubeType || 'Vial'}</span>
                                    <span style={{ maxWidth: '28mm', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {item.testNames && item.testNames.length > 0 ? item.testNames.join(', ') : item.barcode}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer Controls */}
                <div className="px-6 py-3 bg-white border-t border-slate-200 flex justify-between items-center">
                    <span className="text-xs text-slate-500">
                        {items.length} {items.length === 1 ? 'sticker' : 'stickers'} ready to print
                    </span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                        >
                            <Printer className="w-3.5 h-3.5" />
                            Print Stickers
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default BarcodeStickerModal;
