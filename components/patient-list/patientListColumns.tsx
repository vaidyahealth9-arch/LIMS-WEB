import React from 'react';
import type { Encounter } from '../../types';
import type { DataTableColumn } from '../common/DataTable';
import { WorkflowStepper } from '../WorkflowStepper';
import { StatusBadge } from '../encounter-actions';
import { formatDate } from '../../utils/formatters';

interface BuildColumnsArgs {
    getEffectiveEncounterStatus: (encounter: Encounter) => string;
    encounterBillSettled: Record<number, boolean>;
    encounterBillHasPayment: Record<number, boolean>;
    encounterBillPresence: Record<number, boolean>;
}

export const buildPatientListColumns = ({
    getEffectiveEncounterStatus,
    encounterBillSettled,
    encounterBillHasPayment,
    encounterBillPresence,
}: BuildColumnsArgs): DataTableColumn<Encounter>[] => [
    {
        key: 'encounterId',
        header: 'Encounter ID',
        cellClassName: 'whitespace-nowrap text-sm font-medium text-gray-900',
        filterValue: (encounter) =>
            encounter.localEncounterValue || `ENC-${encounter.id.toString().padStart(6, '0')}`,
        render: (encounter) =>
            encounter.localEncounterValue || `ENC-${encounter.id.toString().padStart(6, '0')}`,
    },
    {
        key: 'patientId',
        header: 'Patient ID',
        cellClassName: 'whitespace-nowrap text-sm font-medium text-cyan-600',
        filterValue: (encounter) => encounter.mrnId,
        render: (encounter) => encounter.mrnId,
    },
    {
        key: 'patientName',
        header: 'Patient Name',
        cellClassName: 'whitespace-nowrap text-sm text-gray-700 font-medium',
        filterValue: (encounter) => encounter.patientName,
        render: (encounter) => encounter.patientName,
    },
    {
        key: 'referenceDoctor',
        header: 'Ref. Doctor',
        cellClassName: 'whitespace-nowrap text-sm text-gray-600',
        filterValue: (encounter) => encounter.referenceDoctor,
        render: (encounter) => encounter.referenceDoctor,
    },
    {
        key: 'tests',
        header: 'Tests',
        cellClassName: 'text-sm text-gray-600 max-w-xs truncate',
        filterValue: (encounter) => encounter.tests,
        sortValue: (encounter) => encounter.tests.join(', '),
        render: (encounter) => encounter.tests.join(', '),
    },
    {
        key: 'date',
        header: 'Date',
        cellClassName: 'whitespace-nowrap text-sm text-gray-600',
        filterValue: (encounter) => formatDate(encounter.date),
        sortValue: (encounter) => new Date(encounter.date).getTime(),
        render: (encounter) => formatDate(encounter.date),
    },
    {
        key: 'progress',
        header: 'Progress',
        cellClassName: 'min-w-[220px]',
        filterable: false,
        sortable: false,
        render: (encounter) => (
            <WorkflowStepper
                status={getEffectiveEncounterStatus(encounter)}
                hasTests={encounter.tests && encounter.tests.length > 0}
                billStatus={
                    encounterBillSettled[encounter.id]
                        ? 'PAID'
                        : encounterBillHasPayment[encounter.id]
                        ? 'PARTIALLY_PAID'
                        : encounterBillPresence[encounter.id]
                        ? 'DUE'
                        : undefined
                }
                variant="compact"
            />
        ),
    },
    {
        key: 'status',
        header: 'Status',
        cellClassName: 'whitespace-nowrap',
        filterValue: (encounter) => getEffectiveEncounterStatus(encounter),
        render: (encounter) => <StatusBadge status={getEffectiveEncounterStatus(encounter)} />,
    },
    {
        key: 'open',
        header: 'Open',
        cellClassName: 'whitespace-nowrap text-sm',
        filterable: false,
        sortable: false,
        render: () => (
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-cyan-700 font-semibold">
                Open
                <span aria-hidden="true">-&gt;</span>
            </span>
        ),
    },
];
