import { createAuthClient } from 'better-auth/react';

const hostname = typeof window === 'undefined' ? '' : window.location.hostname;
const isLocalHost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();

const apiBaseUrl = isLocalHost
  ? `${window.location.origin}/api`
  : configuredApiBaseUrl?.startsWith('http')
    ? configuredApiBaseUrl.replace(/\/+$/, '')
    : 'https://tradeconnect-89v1.onrender.com/api';

export const authClient = createAuthClient({
  baseURL: `${apiBaseUrl}/auth`,
  fetchOptions: {
    credentials: 'include',
  },
});

export const { useSession, signIn, signUp, signOut } = authClient;
