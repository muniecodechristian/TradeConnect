import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { WorkspacePages } from './WorkspacePages';
import type { TradeItem } from '../store/useTradesStore';
import { useTradesStore } from '../store/useTradesStore';
import { useAuthStore } from '../store/useAuthStore';

const workspaceRoutes: Record<string, string> = {
  Calendrier: '/tools/calendar',
  'Télécharger les Trades': '/trades',
  'Connecter un broker': '/connect-broker',
};

export default function TradesPage() {
  const navigate = useNavigate();
  const { theme, selectedPortfolioId, openCreateTradeModal } = useOutletContext<{
    theme: 'dark' | 'light';
    selectedPortfolioId: string | null;
    openCreateTradeModal: () => void;
  }>();
  const trades = useTradesStore((state) => state.trades);
  const isLoading = useTradesStore((state) => state.isLoading);
  const error = useTradesStore((state) => state.error);
  const fetchTrades = useTradesStore((state) => state.fetchTrades);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [selectedTrade, setSelectedTrade] = useState<TradeItem | null>(null);

  useEffect(() => {
    if (isAuthenticated) void fetchTrades({ portfolioId: selectedPortfolioId ?? undefined });
  }, [fetchTrades, isAuthenticated, selectedPortfolioId]);

  const handleNavigate = (page: string) => {
    navigate(workspaceRoutes[page] ?? '/trades');
  };

  return (
    <div className="tc-app-shell trade-journal-shell" data-theme={theme}>
      {error && <p className="trade-journal-error" role="alert">{error}</p>}
      {isLoading && trades.length === 0 ? (
        <div className="trade-detail-state" role="status">Chargement du journal de trades…</div>
      ) : (
        <WorkspacePages
          onAddTrade={openCreateTradeModal}
          onBackToJournal={() => setSelectedTrade(null)}
          onNavigate={handleNavigate}
          onSelectTrade={setSelectedTrade}
          page={selectedTrade ? 'Détail du trade' : 'Journal de trades'}
          selectedTrade={selectedTrade}
          trades={trades}
        />
      )}
    </div>
  );
}
