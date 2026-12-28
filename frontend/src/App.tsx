import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { GlobalSidebar } from './components/GlobalSidebar';
import { LanguageSelector } from './components/LanguageSelector';
import { PageLoadingSkeleton } from './components/PageLoadingSkeleton';
import { isClerkAuthEnabled } from './lib/authMode';
import { useAuthStore } from './store/useAuthStore';

const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })));
const TechnicalAnalysisPage = lazy(() => import('./pages/TechnicalAnalysisPage'));
const PsychologicalAnalysisPage = lazy(() => import('./pages/PsychologicalAnalysisPage'));
const TradesPage = lazy(() => import('./pages/TradesPage'));
const ImportTradesPage = lazy(() => import('./pages/ImportTradesPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const NewsPage = lazy(() => import('./pages/NewsPage'));
const CalculatorPage = lazy(() => import('./pages/CalculatorPage'));
const PricesPage = lazy(() => import('./pages/PricesPage'));
const MyStrategiesPage = lazy(() => import('./pages/MyStrategiesPage'));
const WeeklyReportPage = lazy(() => import('./pages/WeeklyReportPage'));
const MonthlyReportPage = lazy(() => import('./pages/MonthlyReportPage'));
const BacktestSessionsPage = lazy(() => import('./pages/BacktestSessionsPage'));
const BacktestPage = lazy(() => import('./pages/BacktestPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const CommunitiesPage = lazy(() => import('./pages/CommunitiesPage'));

const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })),
);
const BrokerConnectionPage = lazy(() =>
  import('./pages/BrokerConnectionPage').then((module) => ({ default: module.BrokerConnectionPage })),
);

const allowGuestMode = import.meta.env.DEV
  && String(import.meta.env.VITE_ENABLE_GUEST_MODE ?? '').toLowerCase() === 'true';

export default function App() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? 'fr';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = i18n.dir(language);
  }, [i18n, language]);

  return (
    <Suspense fallback={<PageLoadingSkeleton fullScreen />}>
      <Routes>
        <Route element={<InitialRoute />} path="/" />
        <Route element={<AuthenticationRoute />} path="/login/*" />
        <Route element={<AuthenticationRoute />} path="/register/*" />
        <Route element={<GlobalSidebar />}>
          <Route element={<DashboardRoute />} path="/dashboard" />
          <Route element={<TechnicalAnalysisPage />} path="/analysis/technical" />
          <Route element={<PsychologicalAnalysisPage />} path="/analysis/psychological" />
          <Route element={<TradesPage />} path="/trades" />
          <Route element={<Navigate replace to="/trades" />} path="/trades/new" />
          <Route element={<ImportTradesPage />} path="/trades/import" />
          <Route element={<CalendarPage />} path="/tools/calendar" />
          <Route element={<NewsPage />} path="/tools/news" />
          <Route element={<CalculatorPage />} path="/tools/calculator" />
          <Route element={<PricesPage />} path="/tools/prices" />
          <Route element={<MyStrategiesPage />} path="/tools/my-strategies" />
          <Route element={<BacktestSessionsPage />} path="/backtest" />
          <Route element={<BacktestSessionsPage />} path="/tools/backtest" />
          <Route element={<BacktestPage />} path="/backtest/:sessionId" />
          <Route element={<BacktestPage />} path="/tools/backtest/:sessionId" />
          <Route element={<CommunitiesPage />} path="/communautes" />
          <Route element={<WeeklyReportPage />} path="/reports/weekly" />
          <Route element={<MonthlyReportPage />} path="/reports/monthly" />
          <Route element={<ProfilePage />} path="/settings" />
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
  if (allowGuestMode) {
    return <Navigate replace to="/backtest" />;
  }
  return isAuthenticated ? <Navigate replace to="/dashboard" /> : <LandingPage />;
}

function DashboardRoute() {
  return <DashboardPage />;
}

function AuthenticationRoute() {
  const isRegister = useLocation().pathname.startsWith('/register');
  const { t } = useTranslation();

  if (!isClerkAuthEnabled || import.meta.env.VITE_CLERK_PUBLISHABLE_KEY) {
    return <AuthPage />;
  }

  return (
      <main className="auth-page-container">
        <section className="auth-setup-notice">
          <LanguageSelector />
          <span>{isRegister ? t('auth.register') : t('auth.login')}</span>
          <h1>{isRegister ? t('auth.createAccount') : t('auth.signIn')} TradeConnect.</h1>
          <p>
            {t('auth.clerkUnconfigured')} <code>VITE_CLERK_PUBLISHABLE_KEY</code>
          </p>
          <a href="/">{t('auth.back')}</a>
        </section>
      </main>
  );
}

function ProtectedBrokerPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  if (allowGuestMode) {
    return <BrokerConnectionPage />;
  }
  return isAuthenticated ? <BrokerConnectionPage /> : <Navigate replace to="/login" />;
}
