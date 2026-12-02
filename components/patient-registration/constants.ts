export type SearchFilter = 'all' | 'name' | 'phone' | 'uhid' | 'aadhaar';

export interface SearchHistory {
    query: string;
    filter: SearchFilter;
    timestamp: number;
}

export interface PatientFormData {
    firstName: string;
    lastName: string;
    gender: 'male' | 'female' | 'other' | '';
    dateOfBirth: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    isDependent: boolean;
    relationship: string;
}

export const INITIAL_PATIENT_FORM: PatientFormData = {
    firstName: '',
    lastName: '',
    gender: '',
    dateOfBirth: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    isDependent: false,
    relationship: 'self',
};

export const INDIA_STATES_AND_UTS: string[] = [
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chhattisgarh',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
    'Andaman and Nicobar Islands',
    'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi',
    'Jammu and Kashmir',
    'Ladakh',
    'Lakshadweep',
    'Puducherry',
];
