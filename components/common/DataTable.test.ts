import { describe, expect, it } from 'vitest';
import {
    applyColumnFiltersAndSort,
    DataTableColumn,
    extractFilterTokens,
    getUniqueColumnValues,
} from './DataTable';

interface SampleRow {
    id: string;
    name: string;
    department: string | null;
    tests: string[];
    price: number;
}

const sampleRows: SampleRow[] = [
    { id: '1', name: 'CBC', department: 'Hematology', tests: ['Hemoglobin', 'WBC'], price: 300 },
    { id: '2', name: 'Lipid Profile', department: 'Biochemistry', tests: ['Cholesterol'], price: 950 },
    { id: '3', name: 'Glucose', department: null, tests: [], price: 150 },
    { id: '4', name: 'Electrolytes', department: 'Biochemistry', tests: ['Sodium', 'Potassium'], price: 550 },
];

const columns: DataTableColumn<SampleRow>[] = [
    {
        key: 'name',
        header: 'Test Name',
        render: (r) => r.name,
        filterValue: (r) => r.name,
    },
    {
        key: 'department',
        header: 'Department',
        render: (r) => r.department ?? 'N/A',
        filterValue: (r) => r.department,
    },
    {
        key: 'tests',
        header: 'Tests',
        render: (r) => r.tests.join(', '),
        filterValue: (r) => r.tests,
    },
    {
        key: 'price',
        header: 'Price',
        render: (r) => r.price,
        filterValue: (r) => r.price,
        sortValue: (r) => r.price,
    },
];

describe('DataTable filter and sort helpers', () => {
    it('extracts tokens for scalar, array, and blank values', () => {
        expect(extractFilterTokens(sampleRows[0], (r) => r.name)).toEqual(['CBC']);
        expect(extractFilterTokens(sampleRows[0], (r) => r.tests)).toEqual(['Hemoglobin', 'WBC']);
        expect(extractFilterTokens(sampleRows[2], (r) => r.department)).toEqual(['__BLANK__']);
        expect(extractFilterTokens(sampleRows[2], (r) => r.tests)).toEqual(['__BLANK__']);
    });

    it('collects unique sorted column values with blanks at the end', () => {
        expect(getUniqueColumnValues(sampleRows, (r) => r.department)).toEqual([
            'Biochemistry',
            'Hematology',
            '__BLANK__',
        ]);
        expect(getUniqueColumnValues(sampleRows, (r) => r.tests)).toEqual([
            'Cholesterol',
            'Hemoglobin',
            'Potassium',
            'Sodium',
            'WBC',
            '__BLANK__',
        ]);
    });

    it('filters by selectedValues and searchText across array and scalar columns', () => {
        const byDept = applyColumnFiltersAndSort(
            sampleRows,
            columns,
            { department: { selectedValues: ['Biochemistry'] } },
            null,
        );
        expect(byDept.map((r) => r.id)).toEqual(['2', '4']);

        const byArrayToken = applyColumnFiltersAndSort(
            sampleRows,
            columns,
            { tests: { selectedValues: ['WBC'] } },
            null,
        );
        expect(byArrayToken.map((r) => r.id)).toEqual(['1']);

        const bySearch = applyColumnFiltersAndSort(
            sampleRows,
            columns,
            { name: { searchText: 'electro' } },
            null,
        );
        expect(bySearch.map((r) => r.id)).toEqual(['4']);
    });

    it('sorts numerically and alphabetically in ascending and descending order', () => {
        const ascPrice = applyColumnFiltersAndSort(
            sampleRows,
            columns,
            {},
            { key: 'price', direction: 'asc' },
        );
        expect(ascPrice.map((r) => r.price)).toEqual([150, 300, 550, 950]);

        const descName = applyColumnFiltersAndSort(
            sampleRows,
            columns,
            {},
            { key: 'name', direction: 'desc' },
        );
        expect(descName.map((r) => r.name)).toEqual(['Lipid Profile', 'Glucose', 'Electrolytes', 'CBC']);
    });
});
