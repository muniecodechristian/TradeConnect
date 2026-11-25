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

const FALLBACK_RATES: MacroRates = {
  fedFundsRate: 5.33,
  us10yYield: 4.28,
  us02yYield: 4.15,
  yieldCurveInversion: false,
  cpiInflation: 3.1,
  lastUpdated: new Date().toISOString(),
};

const FALLBACK_EVENTS: EconomicEventItem[] = [
  {
    id: 'ev-1',
    title: 'Non-Farm Payrolls (NFP)',
    country: 'USD',
    date: new Date(Date.now() + 18 * 3600 * 1000).toISOString(),
    impact: 'high',
    estimate: 175,
    previous: 142,
    unit: 'k',
  },
  {
    id: 'ev-2',
    title: 'Indice des Prix à la Consommation (CPI MoM)',
    country: 'USD',
    date: new Date(Date.now() + 42 * 3600 * 1000).toISOString(),
    impact: 'high',
    estimate: 0.2,
    previous: 0.2,
    unit: '%',
  },
  {
    id: 'ev-3',
    title: 'Décision de Taux BCE (ECB Rate)',
    country: 'EUR',
    date: new Date(Date.now() + 66 * 3600 * 1000).toISOString(),
    impact: 'high',
    estimate: 3.4,
    previous: 3.65,
    unit: '%',
  },
  {
    id: 'ev-4',
    title: 'PIB Trimestriel US (GDP QoQ)',
    country: 'USD',
    date: new Date(Date.now() + 90 * 3600 * 1000).toISOString(),
    impact: 'medium',
    estimate: 2.8,
    previous: 3.0,
    unit: '%',
  },
];

export const useMacroStore = create<MacroState>((set) => ({
  rates: FALLBACK_RATES,
  calendar: FALLBACK_EVENTS,
  isLoading: false,
  error: null,

  fetchMacroOverview: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get<{ rates: MacroRates; calendar: EconomicEventItem[] }>('/macro/overview');
      set({
        rates: res.data.rates ?? FALLBACK_RATES,
        calendar: res.data.calendar?.length ? res.data.calendar : FALLBACK_EVENTS,
        isLoading: false,
      });
    } catch (err: any) {
      set({
        rates: FALLBACK_RATES,
        calendar: FALLBACK_EVENTS,
        error: err.response?.data?.message || 'Serveur macro hors ligne — affichage des données de référence.',
        isLoading: false,
      });
    }
  },
}));
