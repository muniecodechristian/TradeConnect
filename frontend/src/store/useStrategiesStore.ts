import axios from 'axios';
import { create } from 'zustand';
import { api } from '../lib/api';
import { useAuthStore } from './useAuthStore';

export interface StrategyItem {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

interface StrategiesState {
  strategies: StrategyItem[];
  isLoading: boolean;
  isCreating: boolean;
  error: string | null;
  clearUserData: () => void;
  fetchStrategies: () => Promise<void>;
  createStrategy: (input: { name: string; description?: string }) => Promise<StrategyItem>;
}

let requestGeneration = 0;

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
  }
  return error instanceof Error ? error.message : fallback;
}

export const useStrategiesStore = create<StrategiesState>((set) => ({
  strategies: [],
  isLoading: false,
  isCreating: false,
  error: null,

  clearUserData: () => {
    requestGeneration += 1;
    set({ strategies: [], isLoading: false, isCreating: false, error: null });
  },

  fetchStrategies: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ strategies: [], isLoading: false, error: null });
      return;
    }

    const generation = requestGeneration;
    set({ isLoading: true, error: null });
    try {
      const response = await api.get<{ strategies: StrategyItem[] }>('/strategies');
      if (generation === requestGeneration) {
        set({ strategies: response.data.strategies, isLoading: false });
      }
    } catch (error) {
      if (generation === requestGeneration) {
        set({
          error: getErrorMessage(error, 'Impossible de charger le catalogue de stratégies.'),
          isLoading: false,
        });
      }
    }
  },

  createStrategy: async (input) => {
    if (!useAuthStore.getState().isAuthenticated) {
      throw new Error('Connectez-vous pour enregistrer une stratégie dans votre catalogue.');
    }

    const generation = requestGeneration;
    set({ isCreating: true, error: null });
    try {
      const response = await api.post<{ strategy: StrategyItem }>('/strategies', input);
      const strategy = response.data.strategy;
      if (generation === requestGeneration) {
        set((state) => ({
          strategies: [...state.strategies, strategy].sort((left, right) => left.name.localeCompare(right.name)),
          isCreating: false,
        }));
      }
      return strategy;
    } catch (error) {
      const message = getErrorMessage(error, 'Impossible de créer la stratégie.');
      if (generation === requestGeneration) set({ error: message, isCreating: false });
      throw new Error(message);
    }
  },
}));
