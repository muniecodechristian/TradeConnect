import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import './i18n';
import App from './App';
import { BetterAuthSessionBridge } from './components/BetterAuthSessionBridge';
import '@fontsource-variable/geist';
import './style.css';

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
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <BetterAuthSessionBridge>
          <App />
        </BetterAuthSessionBridge>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
