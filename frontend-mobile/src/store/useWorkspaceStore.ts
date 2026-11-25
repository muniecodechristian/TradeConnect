import { create } from 'zustand';

export type AssetFilter = 'ALL' | 'XAUUSD' | 'EURUSD' | 'GBPUSD' | 'USDJPY';

interface WorkspaceState {
  selectedAsset: AssetFilter;
  selectedDate: string;
  selectedMarkets: string[];
  selectedStrategies: string[];
  setSelectedAsset: (asset: AssetFilter) => void;
  setSelectedDate: (date: string) => void;
  setPreferences: (markets: string[], strategies: string[]) => void;
}

const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  selectedAsset: 'ALL',
  selectedDate: todayIso(),
  selectedMarkets: ['Forex', 'Matières premières'],
  selectedStrategies: ['SMC', 'ICT'],
  setSelectedAsset: (selectedAsset) => set({ selectedAsset }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  setPreferences: (selectedMarkets, selectedStrategies) => set({ selectedMarkets, selectedStrategies }),
}));
