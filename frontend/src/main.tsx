import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import './i18n';
import App from './App';
import { ClerkSessionBridge } from './components/ClerkSessionBridge';
import '@fontsource-variable/geist';
import './style.css';

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
localStorage.removeItem('tc_token');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const application = (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      {clerkPublishableKey ? (
        <ClerkSessionBridge>
          <App />
        </ClerkSessionBridge>
      ) : (
        <App />
      )}
    </BrowserRouter>
  </QueryClientProvider>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {clerkPublishableKey ? (
      <ClerkProvider publishableKey={clerkPublishableKey}>
        {application}
      </ClerkProvider>
    ) : application}
  </StrictMode>,
);
