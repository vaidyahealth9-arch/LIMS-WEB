import React, { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import PrivateRoute from './components/PrivateRoute';
import SubscriptionGuard from './components/SubscriptionGuard';
import NotificationPanel from './components/NotificationPanel';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './services/AuthContext';
import { SubscriptionProvider } from './services/SubscriptionContext';
import { NotificationProvider } from './services/NotificationContext';
import { canAccessPathForRoles, getDefaultPathForRoles } from './services/roleAccess';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const PatientRegistration = lazy(() => import('./pages/PatientRegistration'));
const WalkInQueue = lazy(() => import('./pages/WalkInQueue'));
const PatientList = lazy(() => import('./pages/PatientList').then((m) => ({ default: m.PatientList })));
const BillList = lazy(() => import('./pages/BillList').then((m) => ({ default: m.BillList })));
const TestEntry = lazy(() => import('./pages/TestEntry'));
const MasterSettings = lazy(() => import('./pages/MasterSettings'));
const Subscription = lazy(() => import('./pages/Subscription'));
const PlatformAdmin = lazy(() => import('./pages/PlatformAdmin'));
// Collection Centre / Transit Manifests feature deferred from this release
// const TransitManifests = lazy(() => import('./pages/TransitManifests'));

const Encounter = lazy(() => import('./pages/Encounter'));
const CreateTests = lazy(() => import('./pages/CreateTests'));
const ViewObservations = lazy(() => import('./pages/ViewObservations'));
const PatientData = lazy(() => import('./pages/PatientData'));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));

const RouteFallback = () => (
    <div className="flex min-h-[200px] items-center justify-center text-sm text-gray-500">
        Loading...
    </div>
);

const GuardedRoute: React.FC<{ path: string; element: React.ReactElement }> = ({ path, element }) => {
    const { user } = useAuth();
    const roles = Array.isArray(user?.roles) ? user.roles : [];
    if (!canAccessPathForRoles(path, roles)) {
        return <Navigate to={getDefaultPathForRoles(roles)} replace />;
    }
    return element;
};

const MainLayout = () => {
    const { user, logout } = useAuth();
    const roles = Array.isArray(user?.roles) ? user.roles : [];
    const defaultPath = getDefaultPathForRoles(roles);
    return (
        <div className="flex h-screen bg-slate-50 text-slate-800 overflow-hidden font-sans">
            <Sidebar />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <Header user={user} handleLogout={logout} />
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-100 p-4 sm:p-6 w-full max-w-full">
                    <Suspense fallback={<RouteFallback />}>
                        <Routes>
                            <Route path="/" element={<GuardedRoute path="/" element={<Dashboard />} />} />
                            <Route path="/register-patient" element={<GuardedRoute path="/register-patient" element={<PatientRegistration />} />} />
                            <Route path="/walkin-queue" element={<GuardedRoute path="/walkin-queue" element={<WalkInQueue />} />} />
                            <Route path="/patient-list" element={<GuardedRoute path="/patient-list" element={<PatientList />} />} />
                            <Route path="/billing" element={<GuardedRoute path="/billing" element={<BillList />} />} />
                            {/* Collection Centre / Transit Manifests feature deferred from this release
                            <Route path="/transit-manifests" element={<GuardedRoute path="/transit-manifests" element={<TransitManifests />} />} />
                            */}
                            <Route path="/master-settings" element={<GuardedRoute path="/master-settings" element={<MasterSettings />} />} />
                            
                            {/* Standalone Dedicated Subscription Route */}
                            <Route path="/subscription" element={<GuardedRoute path="/subscription" element={<Subscription />} />} />
                            <Route path="/platform-admin" element={<GuardedRoute path="/platform-admin" element={<PlatformAdmin />} />} />

                            {/* Legacy Deep-Link Redirects into Unified Master Settings Tabs */}
                            <Route path="/lab-management" element={<Navigate to="/master-settings?tab=branding" replace />} />
                            <Route path="/user-management" element={<Navigate to="/master-settings?tab=users" replace />} />

                            <Route path="/entry-verify" element={<GuardedRoute path="/entry-verify" element={<TestEntry />} />} />
                            <Route path="/encounter" element={<GuardedRoute path="/encounter" element={<Encounter />} />} />
                            <Route path="/create-tests" element={<GuardedRoute path="/create-tests" element={<CreateTests />} />} />
                            <Route path="/view-observations" element={<GuardedRoute path="/view-observations" element={<ViewObservations />} />} />
                            <Route path="/patient-data" element={<GuardedRoute path="/patient-data" element={<PatientData />} />} />
                            <Route path="*" element={<Navigate to={defaultPath} replace />} />
                        </Routes>
                    </Suspense>
                </main>
            </div>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <ErrorBoundary>
            <AuthProvider>
                <SubscriptionProvider>
                    <NotificationProvider>
                        <HashRouter>
                            <NotificationPanel />
                            <Suspense fallback={<RouteFallback />}>
                                <Routes>
                                    <Route path="/login" element={<LoginPage />} />
                                    <Route element={<PrivateRoute />}>
                                        <Route element={<SubscriptionGuard />}>
                                            <Route path="/*" element={<MainLayout />} />
                                        </Route>
                                    </Route>
                                </Routes>
                            </Suspense>
                        </HashRouter>
                    </NotificationProvider>
                </SubscriptionProvider>
            </AuthProvider>
        </ErrorBoundary>
    );
};

export default App;
