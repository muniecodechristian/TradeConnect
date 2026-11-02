import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Command,
  LayoutDashboard,
  Plug,
  Plus,
  Search,
  Wallet,
  Coins,
  Globe,
  Trash2,
  Edit2,
  Brain,
  Copy,
  Zap,
  LogIn,
  LogOut,
  Newspaper,
  Calculator,
  Settings,
  FileText,
  Download,
  Target,
} from 'lucide-react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/react';
import { AiAssistantModal } from './components/AiAssistantModal';
import { TradeModal } from './components/TradeModal';
import { AiAnalysisModal } from './components/AiAnalysisModal';
import { RechargeCreditsModal } from './components/RechargeCreditsModal';
import { MacroHubSection } from './components/MacroHubSection';
import { WorkspacePages } from './components/WorkspacePages';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { useAuthStore } from './store/useAuthStore';
import { type TradeItem, useTradesStore } from './store/useTradesStore';
import { api } from './lib/api';

const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })),
);
const BrokerConnectionPage = lazy(() =>
  import('./pages/BrokerConnectionPage').then((module) => ({ default: module.BrokerConnectionPage })),
);
const MarketScene = lazy(() => import('./components/MarketScene'));

function DashboardPage({ onSignOut }: { onSignOut?: () => Promise<void> }) {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [tradeToEdit, setTradeToEdit] = useState<TradeItem | null>(null);
  const [selectedTradeForAnalysis, setSelectedTradeForAnalysis] = useState<TradeItem | null>(null);
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false);
  const [symbolFilter, setSymbolFilter] = useState('');
  const [emotionFilter, setEmotionFilter] = useState('');
  const [webhookSecret, setWebhookSecret] = useState<string | null>(null);
  const [webhookSecretError, setWebhookSecretError] = useState<string | null>(null);
  const [isRotatingWebhookSecret, setIsRotatingWebhookSecret] = useState(false);
  const [isWebhookSecretCopied, setIsWebhookSecretCopied] = useState(false);

  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const { trades, total, stats, fetchTrades, fetchStats, deleteTrade } = useTradesStore();

  const rotateWebhookSecret = async () => {
    if (
      user?.hasWebhookSecret
      && !window.confirm('Cette action invalidera la clé actuelle. Mets à jour ton EA après rotation. Continuer ?')
    ) {
      return;
    }

    setIsRotatingWebhookSecret(true);
    setWebhookSecretError(null);
    setIsWebhookSecretCopied(false);
    try {
      const response = await api.post('/auth/webhook-secret');
      setWebhookSecret(response.data.webhookSecret);
      await fetchMe();
    } catch (error) {
      const responseMessage = typeof error === 'object'
        && error !== null
        && 'response' in error
        && typeof error.response === 'object'
        && error.response !== null
        && 'data' in error.response
        && typeof error.response.data === 'object'
        && error.response.data !== null
        && 'message' in error.response.data
        && typeof error.response.data.message === 'string'
        ? error.response.data.message
        : null;
      setWebhookSecretError(responseMessage || 'Impossible de créer la clé webhook. Réessaie.');
    } finally {
      setIsRotatingWebhookSecret(false);
    }
  };

  const copyWebhookSecret = async () => {
    if (!webhookSecret) return;
    try {
      await navigator.clipboard.writeText(webhookSecret);
      setIsWebhookSecretCopied(true);
    } catch {
      setWebhookSecretError('Copie automatique indisponible. Sélectionne et copie la clé affichée.');
    }
  };

  useEffect(() => {
    // If authenticated, load profile and trades
    if (isAuthenticated) {
      fetchTrades();
      fetchStats();
    }
  }, [isAuthenticated, fetchTrades, fetchStats]);

  // Apply filters when changing symbol or emotion
  useEffect(() => {
    if (isAuthenticated) {
      fetchTrades({
        symbol: symbolFilter || undefined,
        emotion: emotionFilter || undefined,
      });
    }
  }, [symbolFilter, emotionFilter, fetchTrades, isAuthenticated]);

  const navGroups = [
    { title: 'TRADING', items: [
      { label: 'Dashboard', icon: LayoutDashboard },
    ] },
    { title: 'ANALYSE AVANCÉE', items: [
      { label: 'Analyse Technique', icon: BarChart3 },
      { label: 'Analyse Psychologique', icon: Brain },
      { label: 'Analyses & IA', icon: Brain },
    ] },
    { title: 'TRADES', items: [
      { label: 'Journal de trades', icon: Activity, count: total },
      { label: 'Ajouter un trade', icon: Plus },
      { label: 'Télécharger les Trades', icon: Download },
    ] },
    { title: 'OUTILS', items: [
      { label: 'Calendrier', icon: CalendarDays },
      { label: 'News', icon: Newspaper },
      { label: 'Calculateur (Lot x Swap)', icon: Calculator },
      { label: 'Prix et Comparaisons', icon: Target },
      { label: 'Hub Macro', icon: Globe },
      { label: 'Connecter un broker', icon: Plug },
    ] },
    { title: 'RAPPORTS', items: [
      { label: 'Hebdomadaire', icon: FileText },
      { label: 'Mensuel (Téléchargeable)', icon: BarChart3 },
    ] },
    { title: 'PARAMÈTRES', items: [
      { label: 'Paramètres', icon: Settings },
    ] },
  ];

  // Fallback demo metrics if trade count is small
  const computedNetPnL = stats?.totalNetPnL ?? 3240.80;
  const computedWinRate = stats?.winRate ?? 68;
  const dashboardTotalTrades = stats?.totalTrades ?? total;
  const averageNetPnL = dashboardTotalTrades > 0
    ? (stats?.totalNetPnL ?? computedNetPnL) / dashboardTotalTrades
    : null;
  const displayTrades = trades.length > 0 ? trades : [
    {
      id: 'mock-1',
      userId: 'demo',
      symbol: 'NAS100',
      side: 'buy' as const,
      entryPrice: 19800,
      exitPrice: 19850,
      quantity: 1,
      profit: 300,
      commission: -10,
      swap: -5.5,
      netPnL: 284.50,
      emotion: 'calm' as const,
      followedPlan: true,
      setup: 'FVG + Order Block M15',
      timeframe: 'M15',
      openedAt: new Date().toISOString(),
      source: 'manual' as const,
    },
    {
      id: 'mock-2',
      userId: 'demo',
      symbol: 'EURUSD',
      side: 'sell' as const,
      entryPrice: 1.0850,
      exitPrice: 1.0835,
      quantity: 1.5,
      profit: 135,
      commission: -7,
      swap: -1.8,
      netPnL: 126.20,
      emotion: 'confident' as const,
      followedPlan: true,
      setup: 'London Killzone sweep',
      timeframe: 'H1',
      openedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      source: 'webhook' as const,
    },
    {
      id: 'mock-3',
      userId: 'demo',
      symbol: 'XAUUSD',
      side: 'buy' as const,
      entryPrice: 2650,
      exitPrice: 2642,
      quantity: 0.5,
      profit: -65,
      commission: -6,
      swap: -3.0,
      netPnL: -74.00,
      emotion: 'fomo' as const,
      followedPlan: false,
      setup: 'Impulsive entry',
      timeframe: 'M5',
      openedAt: new Date(Date.now() - 86400000).toISOString(),
      source: 'manual' as const,
    },
  ];

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <a className="brand" href="/dashboard" aria-label="TradeConnect accueil">
          <span className="brand-mark"><Activity size={19} strokeWidth={2.5} /></span>
          <span className="brand-copy">Trade <span className="brand-light">Connect</span><small>Journal de trading</small></span>
        </a>

        <div className="workspace-switch">
          <div className="workspace-avatar">TC</div>
          <div className="workspace-copy">
            <strong>{user?.displayName || 'TradeConnect'}</strong>
            <span>{user?.email || 'Espace personnel'}</span>
          </div>
          <ChevronDown size={15} />
        </div>

        <nav className="main-nav" aria-label="Navigation principale">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.title}>
              <p className="nav-label">{group.title}</p>
              {group.items.map(({ label, icon: Icon, count }) => (
                <button
                  className={`nav-item${activeNav === label ? ' active' : ''}${['Analyse Technique', 'Analyse Psychologique', 'Analyses & IA', 'Calendrier', 'News', 'Calculateur (Lot x Swap)', 'Prix et Comparaisons', 'Hub Macro', 'Hebdomadaire', 'Mensuel (Téléchargeable)'].includes(label) ? ' nested' : ''}`}
                  key={label}
                  onClick={() => {
                    if (label === 'Connecter un broker') {
                      navigate('/connect-broker');
                      return;
                    }
                    if (label === 'Ajouter un trade') {
                      setTradeToEdit(null);
                      setIsTradeModalOpen(true);
                    }
                    setActiveNav(label);
                  }}
                  type="button"
                >
                  <Icon size={17} />
                  <span>{label}</span>
                  {typeof count === 'number' && <span className="nav-count">{count}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          {/* Credit balance banner */}
          <div className="plan-card">
            <div className="plan-icon"><Coins size={16} /></div>
            <strong>Solde IA : {user?.credits ?? 3} crédits</strong>
            <p>1 crédit = 1 analyse psychologique complète Gemini.</p>
            <button type="button" onClick={() => setIsRechargeModalOpen(true)}>
              Recharger des crédits <ArrowUpRight size={14} />
            </button>
          </div>

          <button className="nav-item" type="button" onClick={() => setIsAiAssistantOpen(true)}>
            <Brain size={17} />
            <span>Assistant IA Copilote</span>
          </button>
          <button className="nav-item" type="button" onClick={() => navigate('/onboarding')}>
            <CircleHelp size={17} />
            <span>Onboarding & Guide</span>
          </button>

          <div className="profile-row">
            <div className="profile-avatar">{user?.displayName?.slice(0, 2).toUpperCase() || 'JD'}</div>
            <div className="workspace-copy">
              <strong>{user?.displayName || 'Jean Dupont'}</strong>
              <span>Compte {user?.plan === 'pro' ? 'Élite' : 'Trader'}</span>
            </div>
            {isAuthenticated ? (
              <button
                className="icon-button"
                onClick={async () => {
                  await onSignOut?.();
                  navigate('/');
                }}
                title="Se déconnecter"
                type="button"
              >
                <LogOut size={15} />
              </button>
            ) : (
              <button
                className="icon-button"
                onClick={() => navigate('/login')}
                title="Se connecter"
                type="button"
              >
                <LogIn size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="topbar">
          <div className="dashboard-page-title">
            <h1>{activeNav}</h1>
            <p>Vue d’ensemble de votre performance et de votre progression.</p>
          </div>
          <div className="topbar-actions">
            <button
              className="search-button"
              type="button"
              onClick={() => {
                const s = prompt('Rechercher un symbole (ex: XAUUSD, NAS100) :');
                if (s !== null) setSymbolFilter(s);
              }}
            >
              <Search size={15} />
              <span>{symbolFilter ? `Filtre: ${symbolFilter}` : 'Rechercher un actif...'}</span>
              <kbd><Command size={11} /> K</kbd>
            </button>

            {/* Quick Credit badge */}
            <button
              type="button"
              className="mini-btn"
              onClick={() => setIsRechargeModalOpen(true)}
              title="Gérer les crédits IA"
            >
              <Coins size={14} className="text-amber" />
              <span><strong>{user?.credits ?? 3}</strong> crédits</span>
            </button>

            <button className="icon-button notification-button" aria-label="Notifications" type="button">
              <Bell size={18} />
              <i />
            </button>
            <button
              className="user-chip"
              type="button"
              onClick={() => navigate('/login')}
            >
              <span className="profile-avatar small">{user?.displayName?.slice(0, 2).toUpperCase() || 'JD'}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>

        <div className="page-content">
          {/* TAB 1: VUE D'ENSEMBLE */}
          {activeNav === 'Dashboard' && (
            <>
              <section className="welcome-row">
                <div>
                  <p className="eyebrow"><span className="status-dot" /> SESSION EN COURS · FOREX & INDICES</p>
                  <h1>Bonjour {user?.displayName || 'Jean'} <span className="wave">✦</span></h1>
                  <p className="welcome-subtitle">Voici la synthèse de votre activité et de votre discipline d'exécution.</p>
                </div>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => {
                    setTradeToEdit(null);
                    setIsTradeModalOpen(true);
                  }}
                >
                  <Plus size={17} /> Nouveau trade
                </button>
              </section>

              {/* Metrics Grid */}
              <section className="metrics-grid" aria-label="Indicateurs de performance">
                <article className="metric-card">
                  <div className="metric-heading">
                    <span>Trades enregistrés</span>
                    <span className="metric-icon"><Wallet size={16} /></span>
                  </div>
                  <strong className="metric-value">{dashboardTotalTrades}</strong>
                  <div className="metric-foot">
                    <span>Trades clôturés dans votre journal</span>
                  </div>
                </article>

                <article className="metric-card">
                  <div className="metric-heading">
                    <span>P&amp;L net total</span>
                    <span className="metric-icon"><Activity size={16} /></span>
                  </div>
                  <strong className={`metric-value ${computedNetPnL >= 0 ? 'positive' : 'text-red'}`}>
                    {computedNetPnL >= 0 ? `+$${computedNetPnL.toFixed(2)}` : `-$${Math.abs(computedNetPnL).toFixed(2)}`}
                  </strong>
                  <div className="metric-foot">
                    <span className="neutral-hint">Profit + Comm + Swap</span>
                  </div>
                </article>

                <article className="metric-card">
                  <div className="metric-heading">
                    <span>Taux de réussite</span>
                    <span className="metric-icon"><BarChart3 size={16} /></span>
                  </div>
                  <strong className="metric-value">{computedWinRate}<span className="percent">%</span></strong>
                  <div className="metric-foot">
                    <span className="trend up"><ArrowUpRight size={14} /> {stats?.winningTrades ?? 18} wins</span>
                    <span>sur {stats?.totalTrades ?? 24} trades</span>
                  </div>
                </article>

                <article className="metric-card">
                  <div className="metric-heading">
                    <span>Gain net moyen / trade</span>
                    <span className="metric-icon"><ArrowUpRight size={16} /></span>
                  </div>
                  <strong className={`metric-value ${averageNetPnL === null ? '' : averageNetPnL >= 0 ? 'positive' : 'text-red'}`}>
                    {averageNetPnL === null ? '—' : `${averageNetPnL >= 0 ? '+' : '-'}$${Math.abs(averageNetPnL).toFixed(2)}`}
                  </strong>
                  <div className="metric-foot">
                    <span>Calculé à partir du P&amp;L net total</span>
                  </div>
                </article>

                <article className="metric-card">
                  <div className="metric-heading">
                    <span>Profit factor</span>
                    <span className="metric-icon"><Target size={16} /></span>
                  </div>
                  <strong className="metric-value">
                    {stats && Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '—'}
                  </strong>
                  <div className="metric-foot">
                    <span>Basé sur vos trades clôturés</span>
                  </div>
                </article>

                <article className="metric-card">
                  <div className="metric-heading">
                    <span>Crédits IA</span>
                    <span className="metric-icon"><Brain size={16} /></span>
                  </div>
                  <strong className="metric-value text-amber">
                    {user?.credits ?? 3}
                  </strong>
                  <div className="metric-foot">
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setIsRechargeModalOpen(true)}
                    >
                      Recharger les crédits
                    </button>
                  </div>
                </article>
              </section>

              {/* Performance Chart & 3D Market Canvas */}
              <section className="middle-grid">
                <article className="panel performance-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Évolution du P&amp;L</h2>
                      <p>Historique des résultats enregistrés</p>
                    </div>
                    <button className="select-button" type="button">
                      <CalendarDays size={14} /> 30 derniers jours <ChevronDown size={14} />
                    </button>
                  </div>
                  <div className="performance-visual">
                    <div className="chart-labels">
                      <span>$25k</span>
                      <span>$23k</span>
                      <span>$21k</span>
                      <span>$19k</span>
                    </div>
                    <div className="chart-area">
                      <div className="chart-grid"><i /><i /><i /><i /></div>
                      <svg
                        className="performance-chart"
                        viewBox="0 0 700 200"
                        preserveAspectRatio="none"
                        role="img"
                        aria-label="Courbe de performance avec des fluctuations et des phases de hausse et de baisse"
                      >
                        <path
                          d="M0 164 C25 148 40 158 63 139 S95 126 116 144 S147 157 169 126 S201 95 224 112 S253 133 278 101 S307 71 331 91 S359 119 382 82 S412 54 437 74 S466 98 488 65 S517 39 542 60 S572 90 594 52 S623 27 646 43 S680 27 700 18 L700 200 L0 200Z"
                          fill="#70ddb2"
                          fillOpacity=".08"
                        />
                        <path
                          className="market-chart-line"
                          d="M0 164 C25 148 40 158 63 139 S95 126 116 144 S147 157 169 126 S201 95 224 112 S253 133 278 101 S307 71 331 91 S359 119 382 82 S412 54 437 74 S466 98 488 65 S517 39 542 60 S572 90 594 52 S623 27 646 43 S680 27 700 18"
                          fill="none"
                          stroke="#70ddb2"
                          strokeWidth="2.5"
                          pathLength="1300"
                          vectorEffect="non-scaling-stroke"
                        />
                        <path
                          className="market-chart-trace"
                          d="M0 164 C25 148 40 158 63 139 S95 126 116 144 S147 157 169 126 S201 95 224 112 S253 133 278 101 S307 71 331 91 S359 119 382 82 S412 54 437 74 S466 98 488 65 S517 39 542 60 S572 90 594 52 S623 27 646 43 S680 27 700 18"
                          fill="none"
                          stroke="#d7ffec"
                          strokeWidth="3"
                          pathLength="1300"
                          vectorEffect="non-scaling-stroke"
                        />
                        <circle className="market-chart-endpoint" cx="700" cy="18" r="4" fill="#70ddb2" />
                      </svg>
                      <div className="chart-dates">
                        <span>20 sept.</span>
                        <span>25 sept.</span>
                        <span>30 sept.</span>
                        <span>5 oct.</span>
                        <span>10 oct.</span>
                        <span>15 oct.</span>
                        <span>19 oct.</span>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="panel market-panel">
                  <div className="panel-heading market-heading">
                    <div>
                      <h2>Visualisation des marchés</h2>
                      <p>Aperçu graphique interactif</p>
                    </div>
                    <span className="live-indicator"><i /> LIVE</span>
                  </div>
                  <div className="market-canvas">
                    <Suspense fallback={<div className="canvas-loading">Chargement de la visualisation 3D…</div>}>
                      <MarketScene />
                    </Suspense>
                    <span className="canvas-symbol">NAS100 <i>+1.24%</i></span>
                  </div>
                  <div className="market-footer">
                    <span>Scène illustrative</span>
                    <strong>Pas de cotations en direct</strong>
                  </div>
                </article>
              </section>

              {/* Recent Trades Table with Actions */}
              <section className="panel trades-panel">
                <div className="panel-heading trades-heading">
                  <div>
                    <h2>Derniers trades</h2>
                    <p>Résultats nets calculés après commission et swap</p>
                  </div>
                  <button className="text-button" type="button" onClick={() => setActiveNav('Journal de trades')}>
                    Ouvrir le journal complet ({total}) <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="trades-table">
                  <div className="trade-row trade-header">
                    <span>ACTIF</span>
                    <span>TYPE & SETUP</span>
                    <span>ÉMOTION</span>
                    <span>NET PNL</span>
                  </div>
                  {displayTrades.slice(0, 5).map((trade) => (
                    <div className="trade-row" key={trade.id}>
                      <div className="asset-cell">
                        <span className={`asset-icon ${trade.symbol.slice(0, 2).toLowerCase()}`}>
                          {trade.symbol.slice(0, 2)}
                        </span>
                        <div>
                          <strong>{trade.symbol}</strong>
                          <small style={{ display: 'block', color: '#687789', fontSize: '9px' }}>
                            {trade.source === 'webhook' ? '⚡ Webhook MT5' : 'Manuel'}
                          </small>
                        </div>
                      </div>
                      <span className="trade-detail">
                        {trade.side.toUpperCase()} · {trade.setup || 'SMC'}
                      </span>
                      <span className="emotion-tag">
                        {trade.emotion ? `🧘 ${trade.emotion}` : 'Non spécifié'}
                      </span>
                      <div className="action-buttons-cell" style={{ justifyContent: 'flex-end' }}>
                        <strong className={trade.netPnL >= 0 ? 'trade-result positive' : 'trade-result negative'}>
                          {trade.netPnL >= 0 ? `+$${trade.netPnL.toFixed(2)}` : `-$${Math.abs(trade.netPnL).toFixed(2)}`}
                        </strong>
                        <button
                          type="button"
                          className="mini-btn ai-btn"
                          onClick={() => setSelectedTradeForAnalysis(trade)}
                          title="Analyse psychologique Gemini"
                        >
                          <Brain size={12} />
                          {trade.aiAnalysis?.summary ? 'Voir IA' : 'Analyser'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* TAB 2: JOURNAL DE TRADES COMPLET */}
          {activeNav === 'Journal de trades' && (
            <div className="panel" style={{ padding: '20px' }}>
              <div className="welcome-row">
                <div>
                  <h1>Journal de Trading Intelligent</h1>
                  <p className="welcome-subtitle">
                    Centralisez vos exécutions manuelles et vos fermetures automatisées MT4/MT5.
                  </p>
                </div>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => {
                    setTradeToEdit(null);
                    setIsTradeModalOpen(true);
                  }}
                >
                  <Plus size={16} /> Ajouter un trade
                </button>
              </div>

              {/* Controls & Filter Bar */}
              <div className="journal-controls-bar">
                <div className="journal-filters">
                  <select
                    className="filter-select"
                    value={symbolFilter}
                    onChange={(e) => setSymbolFilter(e.target.value)}
                  >
                    <option value="">Tous les symboles</option>
                    <option value="XAUUSD">XAUUSD (Or)</option>
                    <option value="NAS100">NAS100</option>
                    <option value="EURUSD">EURUSD</option>
                    <option value="GBPUSD">GBPUSD</option>
                    <option value="US30">US30</option>
                  </select>

                  <select
                    className="filter-select"
                    value={emotionFilter}
                    onChange={(e) => setEmotionFilter(e.target.value)}
                  >
                    <option value="">Toutes les émotions</option>
                    <option value="calm">Calme</option>
                    <option value="fomo">FOMO</option>
                    <option value="revenge">Revenge Trading</option>
                    <option value="greed">Greed</option>
                    <option value="fear">Peur</option>
                    <option value="confident">Confiant</option>
                  </select>

                  {(symbolFilter || emotionFilter) && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => {
                        setSymbolFilter('');
                        setEmotionFilter('');
                      }}
                    >
                      Effacer les filtres
                    </button>
                  )}
                </div>

                <div className="neutral-hint" style={{ fontSize: '11px' }}>
                  Total : <strong>{displayTrades.length}</strong> trades enregistrés
                </div>
              </div>

              {/* Comprehensive Journal Table */}
              <div className="journal-table-full">
                <div className="journal-row header">
                  <span>ACTIF / SOURCE</span>
                  <span>ORDRE</span>
                  <span>ENTRÉE / SORTIE</span>
                  <span>VOLUME</span>
                  <span>PROFIT</span>
                  <span>COMM / SWAP</span>
                  <span>NET PNL (RÉEL)</span>
                  <span>ÉMOTION / PLAN</span>
                  <span>COACH IA</span>
                  <span>ACTIONS</span>
                </div>

                {displayTrades.map((t) => (
                  <div className="journal-row" key={t.id}>
                    <div>
                      <strong>{t.symbol}</strong>
                      <small style={{ display: 'block', color: '#687789', fontSize: '9px' }}>
                        {t.source}
                      </small>
                    </div>

                    <span className={t.side === 'buy' ? 'text-green' : 'text-red'} style={{ fontWeight: 700 }}>
                      {t.side.toUpperCase()}
                    </span>

                    <span>
                      {t.entryPrice} {t.exitPrice ? `→ ${t.exitPrice}` : ''}
                    </span>

                    <span>{t.quantity} lot</span>

                    <span>${t.profit.toFixed(2)}</span>

                    <span style={{ color: '#74869a' }}>
                      ${t.commission} / ${t.swap}
                    </span>

                    <strong className={t.netPnL >= 0 ? 'text-green' : 'text-red'}>
                      {t.netPnL >= 0 ? `+$${t.netPnL.toFixed(2)}` : `-$${Math.abs(t.netPnL).toFixed(2)}`}
                    </strong>

                    <div>
                      <span className="emotion-tag">{t.emotion || 'Calme'}</span>
                      <small style={{ display: 'block', color: t.followedPlan ? '#10b981' : '#f59e0b', fontSize: '9px' }}>
                        {t.followedPlan ? '✓ Plan respecté' : '✗ Déviation'}
                      </small>
                    </div>

                    <div>
                      {t.aiAnalysis?.summary ? (
                        <button
                          type="button"
                          className="mini-btn ai-btn"
                          onClick={() => setSelectedTradeForAnalysis(t)}
                        >
                          <Zap size={11} /> Voir diagnostic
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setSelectedTradeForAnalysis(t)}
                        >
                          <Brain size={11} /> Analyser (1cr)
                        </button>
                      )}
                    </div>

                    <div className="action-buttons-cell">
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => {
                          setTradeToEdit(t);
                          setIsTradeModalOpen(true);
                        }}
                        title="Modifier"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={async () => {
                          if (confirm(`Supprimer le trade sur ${t.symbol} ?`)) {
                            await deleteTrade(t.id);
                          }
                        }}
                        title="Supprimer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ANALYSES IA & PSYCHOLOGIE */}
          {activeNav === 'Analyses & IA' && (
            <div className="panel" style={{ padding: '24px' }}>
              <div className="welcome-row">
                <div>
                  <h1>Psychologie du Trader & Diagnostics IA</h1>
                  <p className="welcome-subtitle">
                    Analyse croisée de vos biais cognitifs et de vos habitudes d'exécution Smart Money Concepts.
                  </p>
                </div>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => setIsRechargeModalOpen(true)}
                >
                  <Coins size={16} /> Recharger mes crédits ({user?.credits ?? 3})
                </button>
              </div>

              {/* Psychology Breakdown Grid */}
              <div className="metrics-grid" style={{ marginBottom: '24px' }}>
                <article className="metric-card">
                  <div className="metric-heading"><span>Trades FOMO</span><span className="metric-icon"><Brain size={16} /></span></div>
                  <strong className="metric-value text-red">3 trades</strong>
                  <div className="metric-foot"><span>Taux de perte : 66% sur FOMO</span></div>
                </article>
                <article className="metric-card">
                  <div className="metric-heading"><span>Trades Calme & Plan</span><span className="metric-icon"><Brain size={16} /></span></div>
                  <strong className="metric-value text-green">19 trades</strong>
                  <div className="metric-foot"><span>Taux de réussite : 84% de win</span></div>
                </article>
                <article className="metric-card">
                  <div className="metric-heading"><span>Revenge Trading</span><span className="metric-icon"><Brain size={16} /></span></div>
                  <strong className="metric-value text-amber">1 trade</strong>
                  <div className="metric-foot"><span>Stop loss ignoré</span></div>
                </article>
                <article className="metric-card">
                  <div className="metric-heading"><span>Score de Discipline</span><span className="metric-icon"><Brain size={16} /></span></div>
                  <strong className="metric-value">92<span className="percent">/100</span></strong>
                  <div className="metric-foot"><span>Plan respecté à 88%</span></div>
                </article>
              </div>

              {/* AI Coaching History */}
              <div className="panel" style={{ padding: '20px', background: '#0e141e' }}>
                <div className="section-title">
                  <Brain size={16} className="text-emerald" />
                  <span>Derniers diagnostics psychologiques émis par Gemini</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px' }}>
                  {displayTrades.filter((t) => t.aiAnalysis?.summary).length === 0 ? (
                    <div className="unprompted-state">
                      <p>
                        Vous n'avez pas encore lancé d'analyse sur vos trades. Cliquez sur "Analyser"
                        sur n'importe quel trade de votre journal pour obtenir un diagnostic personnalisé.
                      </p>
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => setActiveNav('Journal de trades')}
                      >
                        Aller au journal de trades
                      </button>
                    </div>
                  ) : (
                    displayTrades.filter((t) => t.aiAnalysis?.summary).map((t) => (
                      <div className="analysis-card psycho-card" key={t.id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <strong>{t.symbol} · {t.side.toUpperCase()} ({t.netPnL >= 0 ? `+$${t.netPnL}` : `-$${Math.abs(t.netPnL)}`})</strong>
                          <span className="emotion-tag">Émotion : {t.emotion}</span>
                        </div>
                        <p className="summary-text">{t.aiAnalysis?.summary}</p>
                        <p className="psycho-text" style={{ marginTop: '8px' }}>{t.aiAnalysis?.psychologicalInsight}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: HUB MACROÉCONOMIQUE */}
          {activeNav === 'Hub Macro' && <MacroHubSection />}

          {[
            'Analyse Technique',
            'Analyse Psychologique',
            'Ajouter un trade',
            'Télécharger les Trades',
            'Calendrier',
            'News',
            'Calculateur (Lot x Swap)',
            'Prix et Comparaisons',
            'Hebdomadaire',
            'Mensuel (Téléchargeable)',
            'Paramètres',
          ].includes(activeNav) && (
            <WorkspacePages
              page={activeNav}
              trades={trades}
              onAddTrade={() => {
                setTradeToEdit(null);
                setIsTradeModalOpen(true);
              }}
              onNavigate={setActiveNav}
            />
          )}

          {/* TAB 5: BROKER & WEBHOOK MT4/MT5 */}
          {activeNav === 'Connecter un broker' && (
            <div className="panel" style={{ padding: '24px' }}>
              <h1>Intégration & Webhooks MetaTrader 4 / MT5</h1>
              <p className="welcome-subtitle">
                Synchronisez vos positions clôturées en temps réel sans saisie manuelle.
              </p>

              <div className="webhook-info-card">
                <h3>Votre URL Webhook MT4/MT5 Unique</h3>
                <p>Configurez votre Expert Advisor (EA) MetaTrader pour envoyer un POST JSON signé à :</p>
                <div className="webhook-code-snippet">
                  POST {window.location.origin}/api/webhooks/metatrader?userId={user?.id || 'VOTRE_USER_ID'}
                </div>
                <div className="webhook-secret-panel">
                  <div>
                    <h3>Clé de signature privée</h3>
                    <p>
                      {user?.hasWebhookSecret
                        ? 'Une clé est déjà enregistrée. Elle ne peut pas être récupérée ; une rotation invalide immédiatement l’ancienne.'
                        : 'Crée une clé privée pour signer les requêtes de ton EA.'}
                    </p>
                  </div>
                  <button
                    className="primary-button"
                    disabled={isRotatingWebhookSecret}
                    onClick={() => void rotateWebhookSecret()}
                    type="button"
                  >
                    {isRotatingWebhookSecret
                      ? 'Création…'
                      : user?.hasWebhookSecret ? 'Renouveler la clé' : 'Créer une clé'}
                  </button>
                  {webhookSecret && (
                    <div className="webhook-secret-result">
                      <strong>Copie maintenant cette clé — elle ne sera plus affichée ensuite.</strong>
                      <code>{webhookSecret}</code>
                      <button className="secondary-button" onClick={() => void copyWebhookSecret()} type="button">
                        <Copy size={14} /> {isWebhookSecretCopied ? 'Copiée' : 'Copier la clé'}
                      </button>
                    </div>
                  )}
                  {webhookSecretError && <p className="webhook-secret-error" role="alert">{webhookSecretError}</p>}
                </div>
                <div className="section-title">Signature requise par l’EA</div>
                <div className="webhook-code-snippet">
                  {`Content-Type: application/json
X-TradeConnect-Timestamp: <heure Unix en secondes>
X-TradeConnect-Nonce: <nouvelle valeur aléatoire hexadécimale par requête>
X-TradeConnect-Signature: <HMAC-SHA256 hex(secret, timestamp + "." + nonce + "." + corps JSON brut)>`}
                </div>
                <p className="neutral-hint">
                  La signature doit utiliser exactement les octets UTF-8 du corps envoyé. Les signatures expirées et les nonces réutilisés sont rejetés ; l’EA doit générer ces en-têtes pour chaque requête.
                </p>
                <div className="section-title">Format du Payload JSON attendu (Spécification PRD) :</div>
                <div className="webhook-code-snippet">
{`{
  "entry": "OUT",
  "symbol": "XAUUSD",
  "type": "BUY",
  "openPrice": 2650.50,
  "closePrice": 2665.00,
  "volume": 1.0,
  "profit": 145.00,
  "commission": -5.00,
  "swap": -1.20,
  "comment": "Trade MT5 clôturé - TP Touché"
}`}
                </div>
                <p className="neutral-hint">
                  ✓ Le Net PnL ($138.80) est calculé automatiquement à la réception et stocké dans votre journal.
                </p>
              </div>
            </div>
          )}

          <footer className="page-footer">
            <span>TradeConnect · Écosystème MERN Hexagonal / DDD</span>
            <span>Les performances passées ne préjugent pas des résultats futurs.</span>
          </footer>
        </div>
      </main>

      {/* Floating AI Copilot Button */}
      <button
        aria-label="Ouvrir l’assistant IA"
        className="ai-fab"
        onClick={() => setIsAiAssistantOpen(true)}
        title="Copilote IA TradeConnect"
        type="button"
      >
        <Brain size={21} />
        <span className="ai-fab-pulse" />
      </button>

      {/* Modals */}
      {isAiAssistantOpen && (
        <AiAssistantModal onClose={() => setIsAiAssistantOpen(false)} />
      )}

      {isTradeModalOpen && (
        <TradeModal
          isOpen={isTradeModalOpen}
          onClose={() => {
            setIsTradeModalOpen(false);
            setTradeToEdit(null);
          }}
          tradeToEdit={tradeToEdit}
        />
      )}

      {selectedTradeForAnalysis && (
        <AiAnalysisModal
          isOpen={Boolean(selectedTradeForAnalysis)}
          onClose={() => setSelectedTradeForAnalysis(null)}
          trade={selectedTradeForAnalysis}
          onOpenRecharge={() => {
            setSelectedTradeForAnalysis(null);
            setIsRechargeModalOpen(true);
          }}
        />
      )}

      {isRechargeModalOpen && (
        <RechargeCreditsModal
          isOpen={isRechargeModalOpen}
          onClose={() => setIsRechargeModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<div className="route-loading">Préparation de votre espace TradeConnect…</div>}>
      <Routes>
        <Route element={<InitialRoute />} path="/" />
        <Route element={<ProtectedDashboard />} path="/dashboard" />
        <Route element={<AuthenticationRoute />} path="/login/*" />
        <Route element={<AuthenticationRoute />} path="/register/*" />
        <Route element={<OnboardingPage />} path="/onboarding" />
        <Route element={<ProtectedBrokerPage />} path="/connect-broker" />
        <Route element={<ProtectedBrokerPage />} path="/login-broker" />
      </Routes>
    </Suspense>
  );
}

function InitialRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <Navigate replace to="/dashboard" /> : <LandingPage />;
}

function ProtectedDashboard() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isDevPreviewMode = import.meta.env.DEV;
  if (isAuthenticated) return <ClerkDashboardPage />;
  return isDevPreviewMode ? <DashboardPage /> : <Navigate replace to="/login" />;
}

function ClerkDashboardPage() {
  const { signOut } = useClerk();
  return <DashboardPage onSignOut={signOut} />;
}

function AuthenticationRoute() {
  return import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
    ? <AuthPage />
    : <Navigate replace to="/" />;
}

function ProtectedBrokerPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <BrokerConnectionPage /> : <Navigate replace to="/login" />;
}
