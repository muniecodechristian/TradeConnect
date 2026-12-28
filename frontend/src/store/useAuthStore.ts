import axios from 'axios';
import { create } from 'zustand';
import { api } from '../lib/api';

export interface User {
  id: string;
  email: string;
  displayName: string;
  credits: number;
  plan: 'free' | 'pro';
  onboardingCompleted: boolean;
  hasWebhookSecret: boolean;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  setAuthenticated: (isAuthenticated: boolean) => void;
  setUser: (user: User | null) => void;
  fetchMe: (sessionToken: string) => Promise<void>;
  decrementCreditsLocally: (amount?: number) => void;
}

let sessionGeneration = 0;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  setAuthenticated: (isAuthenticated) => {
    sessionGeneration += 1;
    set((state) => ({
      isAuthenticated,
      user: isAuthenticated ? state.user : null,
      error: null,
    }));
  },

  setUser: (user) => {
    sessionGeneration += 1;
    set({
      user,
      isAuthenticated: Boolean(user),
      isLoading: false,
      error: null,
    });
  },

  fetchMe: async (sessionToken) => {
    const requestGeneration = sessionGeneration;
    set({ isLoading: true, error: null });
    try {
      const res = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (requestGeneration === sessionGeneration) {
        set({ user: res.data.user, isLoading: false });
      }
    } catch (err) {
      const message = axios.isAxiosError<{ message?: unknown }>(err)
        ? [
          err.response?.status ? `API ${err.response.status}` : 'API indisponible',
          `${err.config?.method?.toUpperCase() ?? 'GET'} ${err.config ? api.getUri(err.config) : '/api/auth/me'}`,
          typeof err.response?.data?.message === 'string'
            ? err.response.data.message
            : err.message,
        ].join(' — ')
        : err instanceof Error ? err.message : 'Impossible de synchroniser votre compte.';

      if (requestGeneration === sessionGeneration) {
        set({ user: null, isLoading: false, error: message });
      }
      throw new Error(message);
    }
  },

  decrementCreditsLocally: (amount = 1) => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, credits: Math.max(0, current.credits - amount) } });
    }
  },
}));
