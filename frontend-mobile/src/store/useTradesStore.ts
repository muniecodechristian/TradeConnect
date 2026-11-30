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

export type TradeEmotion = 'calm' | 'fomo' | 'revenge' | 'greed' | 'fear' | 'anxious' | 'confident';

export interface TradeItem {
  id: string;
  userId: string;
  portfolioId?: string;
  strategy?: string;
  symbol: string;
  side: 'buy' | 'sell';
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  profit: number;
  commission: number;
  swap: number;
  netPnL: number;
  emotion?: TradeEmotion | null;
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

export const DEMO_TRADES: TradeItem[] = [
  {
    id: 'demo-1',
    userId: 'demo',
    symbol: 'XAUUSD',
    side: 'buy',
    entryPrice: 2648.5,
    exitPrice: 2663.3,
    quantity: 1.0,
    profit: 154.0,
    commission: -4.5,
    swap: -1.3,
    netPnL: 148.2,
    emotion: 'calm',
    followedPlan: true,
    setup: 'Order Block + FVG M15',
    timeframe: 'M15',
    notes: 'Attente du sweep de liquidité London open avant entrée en discount.',
    openedAt: '2026-10-26T09:15:00.000Z',
    closedAt: '2026-10-26T11:40:00.000Z',
    source: 'manual',
    aiAnalysis: {
      summary: 'Exécution disciplinée sur XAUUSD avec un Net PnL de +$148.20 après frais (-$5.80).',
      psychologicalInsight: 'État calme et respect strict du plan : aucune entrée prématurée avant la confirmation M15.',
      patternDetected: 'Discipline & Exécution A+ (SMC)',
      recommendation: 'Conservez cette checklist de validation sur les zones de liquidité London/NY.',
      confidence: 0.94,
      riskRewardRatio: 2.4,
      analyzedAt: '2026-10-26T12:00:00.000Z',
    },
  },
  {
    id: 'demo-2',
    userId: 'demo',
    symbol: 'EURUSD',
    side: 'sell',
    entryPrice: 1.0842,
    exitPrice: 1.0861,
    quantity: 1.5,
    profit: -28.5,
    commission: -3.6,
    swap: 0,
    netPnL: -32.1,
    emotion: 'fomo',
    followedPlan: false,
    setup: 'Breakout H1',
    timeframe: 'H1',
    notes: 'Entrée précipitée sans attendre le retest du Fair Value Gap.',
    openedAt: '2026-10-25T14:10:00.000Z',
    closedAt: '2026-10-25T15:05:00.000Z',
    source: 'webhook',
  },
  {
    id: 'demo-3',
    userId: 'demo',
    symbol: 'GBPUSD',
    side: 'buy',
    entryPrice: 1.298,
    exitPrice: 1.3023,
    quantity: 1.5,
    profit: 69.0,
    commission: -4.7,
    swap: 0,
    netPnL: 64.3,
    emotion: 'confident',
    followedPlan: true,
    setup: 'FVG H1 + Killzone NY',
    timeframe: 'H1',
    notes: 'Structure haussière claire sur H4, entrée précise sur retracement 50% FVG.',
    openedAt: '2026-10-24T13:30:00.000Z',
    closedAt: '2026-10-24T16:45:00.000Z',
    source: 'manual',
  },
  {
    id: 'demo-4',
    userId: 'demo',
    symbol: 'USDJPY',
    side: 'sell',
    entryPrice: 152.4,
    exitPrice: 152.72,
    quantity: 1.0,
    profit: -21.0,
    commission: -3.0,
    swap: -1.7,
    netPnL: -25.7,
    emotion: 'fear',
    followedPlan: false,
    setup: 'Rejet résistance',
    timeframe: 'M30',
    notes: 'Sortie manuelle par hésitation juste avant le mouvement baissier.',
    openedAt: '2026-10-23T08:20:00.000Z',
    closedAt: '2026-10-23T09:50:00.000Z',
    source: 'manual',
  },
];

export const DEMO_STATS: TradeStats = {
  totalTrades: 40,
  winningTrades: 25,
  losingTrades: 15,
  winRate: 62.5,
  totalNetPnL: 1248.5,
  profitFactor: 4.67,
  emotionDistribution: {
    calm: 12,
    confident: 8,
    fomo: 8,
    greed: 5,
    anxious: 4,
    revenge: 3,
  },
};

interface TradesState {
  trades: TradeItem[];
  total: number;
  stats: TradeStats | null;
  isLoading: boolean;
  isAnalyzing: boolean;
  isDemoMode: boolean;
  error: string | null;

  fetchTrades: (filters?: { symbol?: string; emotion?: string; source?: string; limit?: number }) => Promise<void>;
  clearUserData: () => void;
  loadDemoTrades: () => void;
  createTrade: (trade: Partial<TradeItem>) => Promise<TradeItem>;
  updateTrade: (id: string, trade: Partial<TradeItem>) => Promise<TradeItem>;
  deleteTrade: (id: string) => Promise<void>;
  analyzeTrade: (tradeId: string) => Promise<AiAnalysisData>;
  fetchStats: () => Promise<void>;
}

let userDataRequestGeneration = 0;

export const useTradesStore = create<TradesState>((set, get) => ({
  trades: DEMO_TRADES,
  total: DEMO_TRADES.length,
  stats: DEMO_STATS,
  isLoading: false,
  isAnalyzing: false,
  isDemoMode: true,
  error: null,

  clearUserData: () => {
    userDataRequestGeneration += 1;
    set({
      trades: [],
      total: 0,
      stats: null,
      isDemoMode: false,
      isLoading: false,
      isAnalyzing: false,
      error: null,
    });
  },

  loadDemoTrades: () => {
    userDataRequestGeneration += 1;
    set({
      trades: DEMO_TRADES,
      total: DEMO_TRADES.length,
      stats: DEMO_STATS,
      isDemoMode: true,
      isLoading: false,
      error: null,
    });
  },

  fetchTrades: async (filters = {}) => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    if (!isAuthenticated) {
      get().loadDemoTrades();
      return;
    }

    const requestGeneration = userDataRequestGeneration;
    set({ isLoading: true, error: null });
    try {
      const res = await api.get<{ trades: TradeItem[]; total: number }>('/trades', { params: filters });
      if (requestGeneration !== userDataRequestGeneration) return;
      set({
        trades: res.data.trades,
        total: res.data.total,
        isDemoMode: false,
        isLoading: false,
      });
    } catch (err: any) {
      if (requestGeneration === userDataRequestGeneration) {
        set({
          error: err.response?.data?.message || 'Erreur lors du chargement des trades.',
          isLoading: false,
        });
      }
    }
  },

  createTrade: async (tradeData) => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    if (!isAuthenticated) {
      const profit = Number(tradeData.profit ?? 0);
      const commission = Number(tradeData.commission ?? 0);
      const swap = Number(tradeData.swap ?? 0);
      const localTrade: TradeItem = {
        id: `demo-${Date.now()}`,
        userId: 'demo',
        symbol: (tradeData.symbol || 'XAUUSD').toUpperCase(),
        side: tradeData.side || 'buy',
        entryPrice: Number(tradeData.entryPrice ?? 0),
        exitPrice: tradeData.exitPrice ? Number(tradeData.exitPrice) : undefined,
        quantity: Number(tradeData.quantity ?? 1),
        profit,
        commission,
        swap,
        netPnL: Math.round((profit + commission + swap) * 100) / 100,
        emotion: tradeData.emotion ?? 'calm',
        followedPlan: tradeData.followedPlan ?? true,
        strategy: tradeData.strategy || undefined,
        setup: tradeData.setup || '',
        timeframe: tradeData.timeframe || 'M15',
        notes: tradeData.notes || '',
        openedAt: new Date().toISOString(),
        source: 'manual',
      };
      set((state) => ({
        trades: [localTrade, ...state.trades],
        total: state.total + 1,
      }));
      return localTrade;
    }

    const requestGeneration = userDataRequestGeneration;
    set({ isLoading: true, error: null });
    try {
      const res = await api.post<TradeItem>('/trades', tradeData);
      const newTrade = res.data;
      if (requestGeneration !== userDataRequestGeneration) return newTrade;
      set((state) => ({
        trades: [newTrade, ...state.trades],
        total: state.total + 1,
        isLoading: false,
      }));
      void get().fetchStats();
      return newTrade;
    } catch (err: any) {
      if (requestGeneration === userDataRequestGeneration) {
        set({
          error: err.response?.data?.message || 'Erreur lors de la création du trade.',
          isLoading: false,
        });
      }
      throw err;
    }
  },

  updateTrade: async (id, tradeData) => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    if (!isAuthenticated) {
      let updatedLocal: TradeItem | undefined;
      set((state) => ({
        trades: state.trades.map((t) => {
          if (t.id !== id) return t;
          const profit = tradeData.profit !== undefined ? Number(tradeData.profit) : t.profit;
          const commission = tradeData.commission !== undefined ? Number(tradeData.commission) : t.commission;
          const swap = tradeData.swap !== undefined ? Number(tradeData.swap) : t.swap;
          updatedLocal = {
            ...t,
            ...tradeData,
            profit,
            commission,
            swap,
            netPnL: Math.round((profit + commission + swap) * 100) / 100,
          };
          return updatedLocal;
        }),
      }));
      if (!updatedLocal) throw new Error('Trade introuvable.');
      return updatedLocal;
    }

    const requestGeneration = userDataRequestGeneration;
    set({ isLoading: true, error: null });
    try {
      const res = await api.put<TradeItem>(`/trades/${id}`, tradeData);
      const updated = res.data;
      if (requestGeneration !== userDataRequestGeneration) return updated;
      set((state) => ({
        trades: state.trades.map((t) => (t.id === id ? updated : t)),
        isLoading: false,
      }));
      void get().fetchStats();
      return updated;
    } catch (err: any) {
      if (requestGeneration === userDataRequestGeneration) {
        set({
          error: err.response?.data?.message || 'Erreur lors de la mise à jour du trade.',
          isLoading: false,
        });
      }
      throw err;
    }
  },

  deleteTrade: async (id) => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    if (!isAuthenticated) {
      set((state) => ({
        trades: state.trades.filter((t) => t.id !== id),
        total: Math.max(0, state.total - 1),
      }));
      return;
    }

    const requestGeneration = userDataRequestGeneration;
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/trades/${id}`);
      if (requestGeneration !== userDataRequestGeneration) return;
      set((state) => ({
        trades: state.trades.filter((t) => t.id !== id),
        total: Math.max(0, state.total - 1),
        isLoading: false,
      }));
      void get().fetchStats();
    } catch (err: any) {
      if (requestGeneration === userDataRequestGeneration) {
        set({
          error: err.response?.data?.message || 'Erreur lors de la suppression.',
          isLoading: false,
        });
      }
      throw err;
    }
  },

  analyzeTrade: async (tradeId: string) => {
    const existing = get().trades.find((t) => t.id === tradeId);
    const isAuthenticated = useAuthStore.getState().isAuthenticated;

    if (!isAuthenticated) {
      if (existing?.aiAnalysis) return existing.aiAnalysis;
      throw new Error('Connectez-vous pour déclencher une analyse IA Gemini sur vos trades.');
    }

    const requestGeneration = userDataRequestGeneration;
    set({ isAnalyzing: true, error: null });
    try {
      const wasAlreadyAnalyzed = Boolean(existing?.aiAnalysis?.summary);
      const res = await api.post<{ analysis: AiAnalysisData }>(`/trades/${tradeId}/analyze`);
      const analysis = res.data.analysis;
      if (requestGeneration !== userDataRequestGeneration) return analysis;

      set((state) => ({
        trades: state.trades.map((t) => (t.id === tradeId ? { ...t, aiAnalysis: analysis } : t)),
        isAnalyzing: false,
      }));

      if (!wasAlreadyAnalyzed) {
        useAuthStore.getState().decrementCreditsLocally(1);
      }

      return analysis;
    } catch (err: any) {
      if (requestGeneration === userDataRequestGeneration) set({ isAnalyzing: false });
      const code = err.response?.data?.code;
      if (code === 'INSUFFICIENT_CREDITS' || err.response?.status === 403) {
        throw new Error('Crédits insuffisants (403) : solde de crédits épuisé.');
      }
      throw new Error(err.response?.data?.message || "Échec de l'analyse IA.");
    }
  },

  fetchStats: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ stats: DEMO_STATS });
      return;
    }
    const requestGeneration = userDataRequestGeneration;
    try {
      const res = await api.get<TradeStats>('/trades/stats');
      if (requestGeneration !== userDataRequestGeneration) return;
      set({ stats: res.data });
    } catch {
      // Keep existing stats if endpoint is unavailable
    }
  },
}));
