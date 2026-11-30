import axios from 'axios';
import { create } from 'zustand';
import { api } from '../lib/api';

export interface PortfolioItem {
  id: string;
  isDefault: boolean;
  name: string;
  broker?: string;
  accountNumber?: string;
  accountType: 'Demo' | 'Live' | 'Prop Firm';
  platform: 'MT4' | 'MT5' | 'cTrader' | 'TradingView' | 'Manual';
  currency: string;
  market: 'Forex' | 'Indices' | 'Commodities' | 'Crypto';
  initialBalance: number;
  currentBalance: number;
  equity: number;
  availableMargin: number;
  usedMargin: number;
  leverage: number;
  profitTarget: number;
  maxDailyLoss: number;
  maxTotalDrawdown: number;
}

export interface PortfolioInput {
  name: string;
  broker?: string;
  accountNumber?: string;
  accountType: PortfolioItem['accountType'];
  platform: PortfolioItem['platform'];
  currency: string;
  market: PortfolioItem['market'];
  initialBalance: number;
  currentBalance?: number;
  equity?: number;
  availableMargin: number;
  usedMargin: number;
  leverage: number;
  profitTarget: number;
  maxDailyLoss: number;
  maxTotalDrawdown: number;
}

interface PortfolioState {
  portfolios: PortfolioItem[];
  selectedPortfolioId: string | null;
  isLoading: boolean;
  error: string | null;
  clearUserData: () => void;
  fetchPortfolios: () => Promise<void>;
  createPortfolio: (input: PortfolioInput) => Promise<PortfolioItem>;
  setSelectedPortfolioId: (portfolioId: string | null) => void;
}

let portfolioRequestGeneration = 0;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    return typeof error.response?.data?.message === 'string'
      ? error.response.data.message
      : error.message;
  }
  return error instanceof Error ? error.message : 'Impossible de charger les comptes.';
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  portfolios: [],
  selectedPortfolioId: null,
  isLoading: false,
  error: null,

  clearUserData: () => {
    portfolioRequestGeneration += 1;
    set({ portfolios: [], selectedPortfolioId: null, isLoading: false, error: null });
  },

  fetchPortfolios: async () => {
    const requestGeneration = portfolioRequestGeneration;
    set({ isLoading: true, error: null });
    try {
      const response = await api.get<{ portfolios: PortfolioItem[] }>('/portfolios');
      if (requestGeneration !== portfolioRequestGeneration) return;
      const portfolios = response.data.portfolios;
      const currentSelection = get().selectedPortfolioId;
      const selectionExists = portfolios.some((portfolio) => portfolio.id === currentSelection);
      set({
        portfolios,
        selectedPortfolioId: selectionExists ? currentSelection : portfolios[0]?.id ?? null,
        isLoading: false,
      });
    } catch (error) {
      if (requestGeneration === portfolioRequestGeneration) {
        set({ error: getErrorMessage(error), isLoading: false });
      }
    }
  },

  createPortfolio: async (input) => {
    const requestGeneration = portfolioRequestGeneration;
    set({ isLoading: true, error: null });
    try {
      const response = await api.post<PortfolioItem>('/portfolios', input);
      const portfolio = response.data;
      if (requestGeneration === portfolioRequestGeneration) {
        set((state) => ({
          portfolios: [...state.portfolios, portfolio].sort((left, right) => left.name.localeCompare(right.name)),
          selectedPortfolioId: portfolio.id,
          isLoading: false,
        }));
      }
      return portfolio;
    } catch (error) {
      if (requestGeneration === portfolioRequestGeneration) {
        set({ error: getErrorMessage(error), isLoading: false });
      }
      throw error;
    }
  },

  setSelectedPortfolioId: (portfolioId) => set({ selectedPortfolioId: portfolioId }),
}));
