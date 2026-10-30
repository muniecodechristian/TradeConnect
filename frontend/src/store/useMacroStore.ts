import { create } from 'zustand';
import { api } from '../lib/api';

export interface MacroRates {
  fedFundsRate: number;
  us10yYield: number;
  us02yYield: number;
  yieldCurveInversion: boolean;
  cpiInflation?: number;
  lastUpdated: string;
}

export interface EconomicEventItem {
  id?: string;
  title: string;
  country: string;
  date: string;
  impact: 'low' | 'medium' | 'high';
  actual?: number | string | null;
  estimate?: number | string | null;
  previous?: number | string | null;
  unit?: string;
}

interface MacroState {
  rates: MacroRates | null;
  calendar: EconomicEventItem[];
  isLoading: boolean;
  error: string | null;
  fetchMacroOverview: () => Promise<void>;
}

export const useMacroStore = create<MacroState>((set) => ({
  rates: null,
  calendar: [],
  isLoading: false,
  error: null,

  fetchMacroOverview: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get('/macro/overview');
      set({
        rates: res.data.rates,
        calendar: res.data.calendar,
        isLoading: false,
      });
    } catch (err: any) {
      set({
        error: err.response?.data?.message || 'Erreur lors du chargement des données macro',
        isLoading: false,
      });
    }
  },
}));
