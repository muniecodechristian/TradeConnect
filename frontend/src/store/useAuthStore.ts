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
  fetchMe: () => Promise<void>;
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

  fetchMe: async () => {
    const requestGeneration = sessionGeneration;
    set({ isLoading: true, error: null });
    try {
      const res = await api.get('/auth/me');
      if (requestGeneration === sessionGeneration) {
        set({ user: res.data.user, isLoading: false });
      }
    } catch (err) {
      if (requestGeneration === sessionGeneration) {
        const message = err instanceof Error ? err.message : 'Impossible de synchroniser votre compte.';
        set({ user: null, isLoading: false, error: message });
      }
      throw err;
    }
  },

  decrementCreditsLocally: (amount = 1) => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, credits: Math.max(0, current.credits - amount) } });
    }
  },
}));
