import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useClerk } from '@clerk/react';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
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
        <Route element={<ProtectedDashboard />} path="/dashboard" />
        <Route element={<AuthenticationRoute />} path="/login/*" />
        <Route element={<AuthenticationRoute />} path="/register/*" />
        <Route element={<OnboardingPage />} path="/onboarding" />
        <Route element={<ProtectedBrokerPage />} path="/connect-broker" />
        <Route element={<ProtectedBrokerPage />} path="/login-broker" />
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
  if (isAuthenticated) return <ClerkDashboardPage />;
  return isDevPreviewMode ? <DashboardPage /> : <Navigate replace to="/login" />;
}

function ClerkDashboardPage() {
  const { signOut } = useClerk();
  return <DashboardPage onSignOut={signOut} />;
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
            L’authentification n’est pas encore configurée pour cette instance.
            Ajoutez la clé publique Clerk <code>VITE_CLERK_PUBLISHABLE_KEY</code> pour activer cette page.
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
