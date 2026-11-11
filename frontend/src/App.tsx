import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { GlobalSidebar } from './components/GlobalSidebar';
import { AuthPage } from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { useAuthStore } from './store/useAuthStore';

const TechnicalAnalysisPage = lazy(() => import('./pages/TechnicalAnalysisPage'));
const PsychologicalAnalysisPage = lazy(() => import('./pages/PsychologicalAnalysisPage'));
const TradesPage = lazy(() => import('./pages/TradesPage'));
const AddTradePage = lazy(() => import('./pages/AddTradePage'));
const ImportTradesPage = lazy(() => import('./pages/ImportTradesPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const NewsPage = lazy(() => import('./pages/NewsPage'));
const CalculatorPage = lazy(() => import('./pages/CalculatorPage'));
const PricesPage = lazy(() => import('./pages/PricesPage'));
const WeeklyReportPage = lazy(() => import('./pages/WeeklyReportPage'));
const MonthlyReportPage = lazy(() => import('./pages/MonthlyReportPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })),
);
const BrokerConnectionPage = lazy(() =>
  import('./pages/BrokerConnectionPage').then((module) => ({ default: module.BrokerConnectionPage })),
);

export default function App() {
  return (
    <Suspense fallback={<div className="route-loading">Préparation de votre espace TradeConnect…</div>}>
      <Routes>
        <Route element={<InitialRoute />} path="/" />
        <Route element={<AuthenticationRoute />} path="/login/*" />
        <Route element={<AuthenticationRoute />} path="/register/*" />
        <Route element={<GlobalSidebar />}>
          <Route element={<ProtectedDashboard />} path="/dashboard" />
          <Route element={<TechnicalAnalysisPage />} path="/analysis/technical" />
          <Route element={<PsychologicalAnalysisPage />} path="/analysis/psychological" />
          <Route element={<TradesPage />} path="/trades" />
          <Route element={<AddTradePage />} path="/trades/new" />
          <Route element={<ImportTradesPage />} path="/trades/import" />
          <Route element={<CalendarPage />} path="/tools/calendar" />
          <Route element={<NewsPage />} path="/tools/news" />
          <Route element={<CalculatorPage />} path="/tools/calculator" />
          <Route element={<PricesPage />} path="/tools/prices" />
          <Route element={<WeeklyReportPage />} path="/reports/weekly" />
          <Route element={<MonthlyReportPage />} path="/reports/monthly" />
          <Route element={<SettingsPage />} path="/settings" />
          <Route element={<OnboardingPage />} path="/onboarding" />
          <Route element={<ProtectedBrokerPage />} path="/connect-broker" />
          <Route element={<ProtectedBrokerPage />} path="/login-broker" />
        </Route>
      </Routes>
    </Suspense>
  );
}

function InitialRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <Navigate replace to="/dashboard" /> : <LandingPage />;
}

function ProtectedDashboard() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isDevPreviewMode = import.meta.env.DEV;
  if (isAuthenticated) return <DashboardPage />;
  return isDevPreviewMode ? <DashboardPage /> : <Navigate replace to="/login" />;
}

function AuthenticationRoute() {
  const isRegister = useLocation().pathname.startsWith('/register');

  return import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
    ? <AuthPage />
    : (
      <main className="auth-page-container">
        <section className="auth-setup-notice">
          <span>{isRegister ? 'INSCRIPTION' : 'CONNEXION'}</span>
          <h1>{isRegister ? 'Créez votre compte TradeConnect.' : 'Connectez-vous à TradeConnect.'}</h1>
          <p>
            L’authentification Clerk n’est pas configurée pour cette instance.
            Ajoutez la clé publique <code>VITE_CLERK_PUBLISHABLE_KEY</code> dans <code>frontend/.env.local</code>,
            puis redémarrez le serveur frontend.
          </p>
          <a href="/">Retour au site</a>
        </section>
      </main>
    );
}

function ProtectedBrokerPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <BrokerConnectionPage /> : <Navigate replace to="/login" />;
}
