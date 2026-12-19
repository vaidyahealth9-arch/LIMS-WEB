export const navLinks = [
    { name: 'Dashboard', path: '/', icon: 'home' },
    { name: 'Register New Patient', path: '/register-patient', icon: 'user-plus' },
    { name: 'Walk-In Queue', path: '/walkin-queue', icon: 'qr-code' },
    { name: 'Patient Encounters', path: '/patient-list', icon: 'users' },
    { name: 'Entry & Verify', path: '/entry-verify', icon: 'beaker' },
    { name: 'Billing', path: '/billing', icon: 'billing' },
    // { name: 'Transit Manifests', path: '/transit-manifests', icon: 'truck' }, // Deferred from this release
    { name: 'Masters', path: '/master-settings', icon: 'settings' },
    // { name: 'Subscription', path: '/subscription', icon: 'credit-card' }, // Hidden while manual payments are in use
    { name: 'Platform Admin', path: '/platform-admin', icon: 'shield' },
];
