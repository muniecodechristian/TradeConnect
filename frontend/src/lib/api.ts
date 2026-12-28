import axios from 'axios';

type TokenProvider = () => Promise<string | null>;

let tokenProvider: TokenProvider | null = null;

export function setAuthTokenProvider(provider: TokenProvider | null): void {
  tokenProvider = provider;
}

export async function getAuthToken(): Promise<string | null> {
  return tokenProvider ? tokenProvider() : null;
}

const hostname = typeof window === 'undefined' ? '' : window.location.hostname;
const isLocalHost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = isLocalHost
  ? '/api'
  : configuredApiBaseUrl?.startsWith('http')
    ? configuredApiBaseUrl
    : 'https://tradeconnect-89v1.onrender.com/api';

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20_000,
});

export const publicApi = axios.create({
  baseURL: apiBaseUrl,
  timeout: 20_000,
});

api.interceptors.request.use(
  async (config) => {
    if (config.headers.Authorization) return config;

    const token = await tokenProvider?.();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);
