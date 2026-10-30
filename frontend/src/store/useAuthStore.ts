import { create } from 'zustand';
import { api } from '../lib/api';

export interface User {
  id: string;
  email: string;
  displayName: string;
  credits: number;
  plan: 'free' | 'pro';
  onboardingCompleted: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
  rechargeCredits: (amount: number) => Promise<void>;
  decrementCreditsLocally: (amount?: number) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('tc_token'),
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user } = res.data;
      localStorage.setItem('tc_token', token);
      set({ token, user, isLoading: false });
    } catch (err: any) {
      const message = err.response?.data?.message || 'Identifiants invalides';
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  register: async (email, password, displayName) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/register', { email, password, displayName });
      const { token, user } = res.data;
      localStorage.setItem('tc_token', token);
      set({ token, user, isLoading: false });
    } catch (err: any) {
      const message = err.response?.data?.message || "Erreur lors de l'inscription";
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  logout: () => {
    localStorage.removeItem('tc_token');
    set({ user: null, token: null });
  },

  fetchMe: async () => {
    const token = get().token;
    if (!token) return;
    set({ isLoading: true });
    try {
      const res = await api.get('/auth/me');
      set({ user: res.data.user, isLoading: false });
    } catch (err) {
      // If token is invalid
      localStorage.removeItem('tc_token');
      set({ user: null, token: null, isLoading: false });
    }
  },

  rechargeCredits: async (amount: number) => {
    try {
      const res = await api.post('/auth/credits/recharge', { amount });
      const current = get().user;
      if (current) {
        set({ user: { ...current, credits: res.data.credits } });
      }
    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Erreur lors de la recharge');
    }
  },

  decrementCreditsLocally: (amount = 1) => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, credits: Math.max(0, current.credits - amount) } });
    }
  },
}));
