import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { GlobalSidebar } from './components/GlobalSidebar';
import { AuthPage } from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { useAuthStore } from './store/useAuthStore';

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
          <Route element={<PlaceholderPage title="Technique" />} path="/analysis/technical" />
          <Route element={<PlaceholderPage title="Psychologique" />} path="/analysis/psychological" />
          <Route element={<PlaceholderPage title="Liste des trades" />} path="/trades" />
          <Route element={<PlaceholderPage title="Ajouter un trade" />} path="/trades/new" />
          <Route element={<PlaceholderPage title="Importer des trades" />} path="/trades/import" />
          <Route element={<PlaceholderPage title="Calendrier" />} path="/tools/calendar" />
          <Route element={<PlaceholderPage title="Actualités" />} path="/tools/news" />
          <Route element={<PlaceholderPage title="Calculateur" />} path="/tools/calculator" />
          <Route element={<PlaceholderPage title="Prix et comparaisons" />} path="/tools/prices" />
          <Route element={<PlaceholderPage title="Rapport hebdomadaire" />} path="/reports/weekly" />
          <Route element={<PlaceholderPage title="Rapport mensuel (téléchargeable)" />} path="/reports/monthly" />
          <Route element={<PlaceholderPage title="Paramètres" />} path="/settings" />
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
