import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import { useTranslation } from 'react-i18next';
import './i18n';
import App from './App';
import { ClerkSessionBridge } from './components/ClerkSessionBridge';
import { LocalSessionBridge } from './components/LocalSessionBridge';
import { isClerkAuthEnabled } from './lib/authMode';
import { getClerkLocalization } from './lib/clerkLocalization';
import '@fontsource-variable/geist';
import './style.css';

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
localStorage.removeItem('tc_token');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const application = (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      {isClerkAuthEnabled ? (
        <ClerkSessionBridge>
          <App />
        </ClerkSessionBridge>
      ) : (
        <LocalSessionBridge>
          <App />
        </LocalSessionBridge>
      )}
    </BrowserRouter>
  </QueryClientProvider>
);

function LocalizedClerkProvider() {
  const { i18n } = useTranslation();

  return (
    <ClerkProvider
      localization={getClerkLocalization(i18n.resolvedLanguage ?? i18n.language)}
      publishableKey={clerkPublishableKey}
    >
      {application}
    </ClerkProvider>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('TradeConnect root element was not found.');

const root = (import.meta.hot?.data.root as Root | undefined) ?? createRoot(rootElement);
if (import.meta.hot) {
  import.meta.hot.dispose((data) => {
    data.root = root;
  });
}

root.render(
  <StrictMode>
    {isClerkAuthEnabled ? (
      <LocalizedClerkProvider />
    ) : application}
  </StrictMode>,
);
