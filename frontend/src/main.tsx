import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import App from './App';
import { ClerkSessionBridge } from './components/ClerkSessionBridge';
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {clerkPublishableKey ? (
      <ClerkProvider publishableKey={clerkPublishableKey}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <ClerkSessionBridge>
              <App />
            </ClerkSessionBridge>
          </BrowserRouter>
        </QueryClientProvider>
      </ClerkProvider>
    ) : (
      <div className="clerk-config-error" role="alert">
        <h1>Configuration d’authentification manquante</h1>
        <p>Ajoutez <code>VITE_CLERK_PUBLISHABLE_KEY</code> au fichier d’environnement du frontend, puis redémarrez l’application.</p>
      </div>
    )}
  </StrictMode>,
);
