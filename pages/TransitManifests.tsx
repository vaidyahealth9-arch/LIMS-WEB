import React, { useState, useEffect } from 'react';
import { getTransitManifests, createTransitManifest, receiveTransitManifest, getSatelliteBranches, getOrganizationById } from '../services/api';
import type { TransitManifest, Organization } from '../types';
import { useAuth } from '../services/AuthContext';
import { useNotifications } from '../services/NotificationContext';
import { Truck, Plus, CheckCircle2, Clock, X, Search, Barcode as BarcodeIcon, AlertCircle, Phone, ArrowRight } from 'lucide-react';
import DataTable, { DataTableColumn } from '../components/common/DataTable';

const TransitManifests: React.FC = () => {
    const { user } = useAuth();
    const { addNotification } = useNotifications();
    const [manifests, setManifests] = useState<TransitManifest[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [branches, setBranches] = useState<Organization[]>([]);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [filterDirection, setFilterDirection] = useState<'all' | 'outgoing' | 'incoming'>('all');

    // Create Manifest Form State
    const [destinationHubId, setDestinationHubId] = useState<number>(1);
    const [courierName, setCourierName] = useState('');
    const [trackingPhone, setTrackingPhone] = useState('');
    const [notes, setNotes] = useState('');
    const [barcodeInput, setBarcodeInput] = useState('');
    const [scannedTubes, setScannedTubes] = useState<Array<{ barcode: string; tubeType: string }>>([]);
    const [tubeTypeInput, setTubeTypeInput] = useState('EDTA Whole Blood');

    const userOrgId = user?.organizationId ? Number(user.organizationId) : 1;

    useEffect(() => {
        loadManifests();
        loadBranches();
    }, [userOrgId, filterDirection]);

    const loadManifests = async () => {
        try {
            setIsLoading(true);
            const data = await getTransitManifests(userOrgId, filterDirection);
            setManifests(data);
        } catch (err) {
            console.error('Failed to load manifests', err);
        } finally {
            setIsLoading(false);
        }
    };

    const loadBranches = async () => {
        try {
            const list = await getSatelliteBranches(userOrgId);
            setBranches(list);
        } catch (err) {
            console.error('Failed to load branches', err);
        }
    };

    const handleAddTube = (e: React.FormEvent) => {
        e.preventDefault();
        if (!barcodeInput.trim()) return;
        const bc = barcodeInput.trim().toUpperCase();
        if (scannedTubes.some(t => t.barcode === bc)) {
            addNotification({ type: 'warning', message: `Barcode ${bc} already added to this manifest.` });
            return;
        }
        setScannedTubes([...scannedTubes, { barcode: bc, tubeType: tubeTypeInput }]);
        setBarcodeInput('');
    };

    const handleRemoveTube = (barcode: string) => {
        setScannedTubes(scannedTubes.filter(t => t.barcode !== barcode));
    };

    const handleCreateManifest = async () => {
        if (scannedTubes.length === 0) {
            addNotification({ type: 'error', message: 'Please add at least one sample tube barcode.' });
            return;
        }

        try {
            await createTransitManifest({
                originBranchId: userOrgId,
                destinationHubId,
                courierName,
                trackingPhone,
                notes,
                items: scannedTubes,
            });
            addNotification({ type: 'success', message: 'Specimen dispatch manifest created successfully!' });
            setIsCreateModalOpen(false);
            setScannedTubes([]);
            setCourierName('');
            setTrackingPhone('');
            setNotes('');
            loadManifests();
        } catch (err: any) {
            addNotification({ type: 'error', message: err.message || 'Failed to create manifest' });
        }
    };

    const handleReceive = async (manifestId: number) => {
        if (!window.confirm('Confirm receipt of all sample tubes in this batch manifest?')) return;
        try {
            await receiveTransitManifest(manifestId);
            addNotification({ type: 'success', message: 'Manifest received and accessioned into central lab queue!' });
            loadManifests();
        } catch (err: any) {
            addNotification({ type: 'error', message: err.message || 'Failed to receive manifest' });
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <Truck className="w-6 h-6 text-teal-600" />
                        <span>Batch Transit Manifests</span>
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Track physical sample transfers and batch handshakes between satellite collection centres and the central laboratory.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        New Dispatch Batch
                    </button>
                </div>
            </div>

            {/* Manifests Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700">Filter Batches:</span>
                        {(['all', 'outgoing', 'incoming'] as const).map(dir => (
                            <button
                                key={dir}
                                onClick={() => setFilterDirection(dir)}
                                className={`px-3 py-1 text-xs font-medium rounded-lg capitalize transition-colors ${
                                    filterDirection === dir
                                        ? 'bg-teal-600 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {dir}
                            </button>
                        ))}
                    </div>
                    <span className="text-xs text-slate-400 font-medium">{manifests.length} manifests listed</span>
                </div>

                <DataTable
                    className="border-0 shadow-none rounded-none"
                    columns={[
                        {
                            key: 'manifestNumber',
                            header: 'Manifest #',
                            cellClassName: 'py-3 px-3 font-mono font-bold text-teal-700 text-xs',
                            filterValue: (m) => m.manifestNumber,
                            render: (m) => m.manifestNumber,
                        },
                        {
                            key: 'route',
                            header: 'Transit Route',
                            cellClassName: 'py-3 px-3 text-xs',
                            filterValue: (m) =>
                                `${m.originBranch?.organizationName || 'Collection Centre'} -> ${m.destinationHub?.organizationName || 'Central Lab'}`,
                            render: (m) => (
                                <div className="flex items-center gap-1.5 font-medium text-slate-800">
                                    <span>{m.originBranch?.organizationName || 'Collection Centre'}</span>
                                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>{m.destinationHub?.organizationName || 'Central Lab'}</span>
                                </div>
                            ),
                        },
                        {
                            key: 'courier',
                            header: 'Courier / Runner',
                            cellClassName: 'py-3 px-3 text-slate-600 text-xs',
                            filterValue: (m) => m.courierName || 'Standard Transit',
                            render: (m) => (
                                <>
                                    <div>{m.courierName || 'Standard Transit'}</div>
                                    {m.trackingPhone && (
                                        <span className="text-[10px] text-slate-400">{m.trackingPhone}</span>
                                    )}
                                </>
                            ),
                        },
                        {
                            key: 'totalTubes',
                            header: 'Total Tubes',
                            cellClassName: 'py-3 px-3 font-semibold text-slate-800 text-xs',
                            filterValue: (m) => `${m.totalTubes || 0} vials`,
                            sortValue: (m) => m.totalTubes || 0,
                            render: (m) => `${m.totalTubes || 0} vials`,
                        },
                        {
                            key: 'dispatchedAt',
                            header: 'Dispatched At',
                            cellClassName: 'py-3 px-3 text-slate-500 text-xs',
                            filterValue: (m) => (m.dispatchedAt ? new Date(m.dispatchedAt).toLocaleString() : '—'),
                            sortValue: (m) => (m.dispatchedAt ? new Date(m.dispatchedAt).getTime() : 0),
                            render: (m) => (m.dispatchedAt ? new Date(m.dispatchedAt).toLocaleString() : '—'),
                        },
                        {
                            key: 'status',
                            header: 'Status',
                            cellClassName: 'py-3 px-3 text-xs',
                            filterValue: (m) => m.status,
                            render: (m) => (
                                <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                        m.status === 'RECEIVED'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-800'
                                    }`}
                                >
                                    {m.status}
                                </span>
                            ),
                        },
                        {
                            key: 'actions',
                            header: 'Actions',
                            align: 'right',
                            cellClassName: 'py-3 px-3',
                            filterable: false,
                            sortable: false,
                            render: (m) =>
                                m.status === 'DISPATCHED' ? (
                                    <button
                                        onClick={() => handleReceive(m.id)}
                                        className="px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 font-semibold rounded-md text-[11px] transition-colors"
                                    >
                                        Receive Batch
                                    </button>
                                ) : null,
                        },
                    ] as DataTableColumn<TransitManifest>[]}
                    rows={manifests}
                    rowKey={(m) => String(m.id)}
                    isLoading={isLoading}
                    loadingText="Loading manifests..."
                    emptyState={
                        <div className="p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 m-4">
                            <Truck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-xs font-medium text-slate-600">No Sample Dispatch Manifests Found</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                When collection centres dispatch sample batches, tracking manifests will appear here.
                            </p>
                        </div>
                    }
                />
            </div>

            {/* NEW DISPATCH BATCH MODAL */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200">
                        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <Truck className="w-5 h-5 text-teal-400" />
                                <h3 className="font-bold text-sm">Create Specimen Dispatch Manifest</h3>
                            </div>
                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Destination Central Lab</label>
                                    <select
                                        value={destinationHubId}
                                        onChange={e => setDestinationHubId(Number(e.target.value))}
                                        className="w-full h-8 px-2 border rounded-md"
                                    >
                                        <option value={1}>Central Reference Hub (Primary Lab)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Courier / Runner Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Ramesh (Rider)"
                                        value={courierName}
                                        onChange={e => setCourierName(e.target.value)}
                                        className="w-full h-8 px-2.5 border rounded-md"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
                                    <input
                                        type="text"
                                        placeholder="Mobile Number"
                                        value={trackingPhone}
                                        onChange={e => setTrackingPhone(e.target.value)}
                                        className="w-full h-8 px-2.5 border rounded-md"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Transit Notes</label>
                                    <input
                                        type="text"
                                        placeholder="Cold chain pack, ice box..."
                                        value={notes}
                                        onChange={e => setNotes(e.target.value)}
                                        className="w-full h-8 px-2.5 border rounded-md"
                                    />
                                </div>
                            </div>

                            {/* Scan Barcode input */}
                            <form onSubmit={handleAddTube} className="pt-2 border-t border-slate-100 flex gap-2">
                                <div className="relative flex-1">
                                    <BarcodeIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                                    <input
                                        type="text"
                                        placeholder="Scan or type vial barcode..."
                                        value={barcodeInput}
                                        onChange={e => setBarcodeInput(e.target.value)}
                                        className="w-full h-8 pl-8 pr-2 text-xs border rounded-md uppercase font-mono"
                                    />
                                </div>
                                <select
                                    value={tubeTypeInput}
                                    onChange={e => setTubeTypeInput(e.target.value)}
                                    className="h-8 px-2 text-xs border rounded-md w-36"
                                >
                                    <option value="EDTA Whole Blood">EDTA (Purple)</option>
                                    <option value="Serum">Serum (Red/Gold)</option>
                                    <option value="Citrate Plasma">Citrate (Blue)</option>
                                    <option value="Fluoride Plasma">Fluoride (Grey)</option>
                                    <option value="Urine">Urine Container</option>
                                </select>
                                <button
                                    type="submit"
                                    className="px-3 h-8 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-md shadow-xs"
                                >
                                    Add
                                </button>
                            </form>

                            {/* Scanned vials list */}
                            <div className="border border-slate-200 rounded-lg p-2 max-h-44 overflow-y-auto space-y-1.5 bg-slate-50">
                                {scannedTubes.length === 0 ? (
                                    <div className="text-center py-4 text-xs text-slate-400">
                                        Scan barcodes to add vials to this dispatch box.
                                    </div>
                                ) : (
                                    scannedTubes.map((t, idx) => (
                                        <div key={idx} className="flex justify-between items-center p-2 bg-white rounded border border-slate-200 text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-bold text-teal-700">{t.barcode}</span>
                                                <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] text-slate-600">{t.tubeType}</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveTube(t.barcode)}
                                                className="text-rose-500 hover:text-rose-700"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                            <span className="text-xs text-slate-500 font-medium">
                                Total: {scannedTubes.length} tubes in manifest
                            </span>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded-md"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCreateManifest}
                                    className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md shadow-xs"
                                >
                                    Dispatch Manifest
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TransitManifests;
