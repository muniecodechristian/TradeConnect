import { create } from 'zustand';
import { api } from '../lib/api';
import { useAuthStore } from './useAuthStore';

export interface AiAnalysisData {
  summary: string;
  psychologicalInsight: string;
  patternDetected?: string;
  recommendation: string;
  setup?: string;
  confidence?: number;
  riskRewardRatio?: number;
  analyzedAt: string;
}

export interface TradeItem {
  id: string;
  userId: string;
  portfolioId?: string;
  symbol: string;
  side: 'buy' | 'sell';
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  profit: number;
  commission: number;
  swap: number;
  netPnL: number;
  emotion?: 'calm' | 'fomo' | 'revenge' | 'greed' | 'fear' | 'anxious' | 'confident' | null;
  followedPlan?: boolean | null;
  notes?: string;
  setup?: string;
  timeframe?: string;
  openedAt: string;
  closedAt?: string;
  source: 'manual' | 'metaapi' | 'webhook' | 'screenshot';
  aiAnalysis?: AiAnalysisData | null;
  createdAt?: string;
}

export interface TradeStats {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalNetPnL: number;
  profitFactor: number;
  emotionDistribution: Record<string, number>;
}

interface TradesState {
  trades: TradeItem[];
  total: number;
  stats: TradeStats | null;
  isLoading: boolean;
  isAnalyzing: boolean;
  error: string | null;

  fetchTrades: (filters?: { symbol?: string; emotion?: string; source?: string; limit?: number }) => Promise<void>;
  createTrade: (trade: Partial<TradeItem>) => Promise<TradeItem>;
  updateTrade: (id: string, trade: Partial<TradeItem>) => Promise<TradeItem>;
  deleteTrade: (id: string) => Promise<void>;
  analyzeTrade: (tradeId: string) => Promise<AiAnalysisData>;
  fetchStats: () => Promise<void>;
}

export const useTradesStore = create<TradesState>((set, get) => ({
  trades: [],
  total: 0,
  stats: null,
  isLoading: false,
  isAnalyzing: false,
  error: null,

  fetchTrades: async (filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get('/trades', { params: filters });
      set({ trades: res.data.trades, total: res.data.total, isLoading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Erreur chargement trades', isLoading: false });
    }
  },

  createTrade: async (tradeData) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/trades', tradeData);
      const newTrade = res.data;
      set((state) => ({
        trades: [newTrade, ...state.trades],
        total: state.total + 1,
        isLoading: false,
      }));
      // Refresh stats
      get().fetchStats();
      return newTrade;
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Erreur création trade', isLoading: false });
      throw err;
    }
  },

  updateTrade: async (id, tradeData) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.put(`/trades/${id}`, tradeData);
      const updated = res.data;
      set((state) => ({
        trades: state.trades.map((t) => (t.id === id ? updated : t)),
        isLoading: false,
      }));
      get().fetchStats();
      return updated;
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Erreur mise à jour trade', isLoading: false });
      throw err;
    }
  },

  deleteTrade: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/trades/${id}`);
      set((state) => ({
        trades: state.trades.filter((t) => t.id !== id),
        total: Math.max(0, state.total - 1),
        isLoading: false,
      }));
      get().fetchStats();
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Erreur suppression trade', isLoading: false });
      throw err;
    }
  },

  analyzeTrade: async (tradeId: string) => {
    set({ isAnalyzing: true, error: null });
    try {
      // Find if already cached
      const existing = get().trades.find((t) => t.id === tradeId);
      const wasAlreadyAnalyzed = Boolean(existing?.aiAnalysis?.summary);

      const res = await api.post(`/trades/${tradeId}/analyze`);
      const analysis: AiAnalysisData = res.data.analysis;

      // Update trade in local state with the new analysis
      set((state) => ({
        trades: state.trades.map((t) =>
          t.id === tradeId ? { ...t, aiAnalysis: analysis } : t,
        ),
        isAnalyzing: false,
      }));

      // Only deduct credit if it wasn't already analyzed (zero-gaspillage cache)
      if (!wasAlreadyAnalyzed) {
        useAuthStore.getState().decrementCreditsLocally(1);
      }

      return analysis;
    } catch (err: any) {
      set({ isAnalyzing: false });
      const code = err.response?.data?.code;
      if (code === 'INSUFFICIENT_CREDITS' || err.response?.status === 403) {
        throw new Error('Crédits insuffisants (403) : Veuillez recharger votre solde pour lancer cette analyse IA.');
      }
      throw new Error(err.response?.data?.message || "Échec de l'analyse IA");
    }
  },

  fetchStats: async () => {
    try {
      const res = await api.get('/trades/stats');
      set({ stats: res.data });
    } catch (err) {
      console.warn('Could not fetch trade statistics', err);
    }
  },
}));
