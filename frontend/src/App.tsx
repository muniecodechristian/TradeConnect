import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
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
  Settings2,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { AiAssistantModal } from './components/AiAssistantModal';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { hasCompletedOnboarding } from './lib/onboarding';

const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })),
);
const BrokerConnectionPage = lazy(() =>
  import('./pages/BrokerConnectionPage').then((module) => ({ default: module.BrokerConnectionPage })),
);

const trades = [
  { symbol: 'NAS100', detail: 'NASDAQ 100 · Achat', date: 'Aujourd’hui, 10:42', result: '+$284.50', positive: true },
  { symbol: 'EURUSD', detail: 'Euro / Dollar · Vente', date: 'Aujourd’hui, 09:18', result: '+$126.20', positive: true },
  { symbol: 'XAUUSD', detail: 'Or · Achat', date: 'Hier, 15:36', result: '-$74.00', positive: false },
];

const MarketScene = lazy(() => import('./components/MarketScene'));

function DashboardPage() {
  const [activeNav, setActiveNav] = useState('Vue d’ensemble');
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const aiAssistantButtonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const closeAiAssistant = useCallback(() => {
    setIsAiAssistantOpen(false);
    window.requestAnimationFrame(() => aiAssistantButtonRef.current?.focus());
  }, []);
  const navItems = [
    { label: 'Vue d’ensemble', icon: LayoutDashboard },
    { label: 'Journal de trades', icon: BarChart3 },
    { label: 'Portefeuilles', icon: Wallet },
    { label: 'Analyses', icon: Activity },
    { label: 'Connecter un broker', icon: Plug },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/dashboard" aria-label="TradeConnect accueil">
          <span className="brand-mark"><Activity size={19} strokeWidth={2.5} /></span>
          <span>trade<span className="brand-light">connect</span></span>
        </a>

        <div className="workspace-switch">
          <div className="workspace-avatar">TC</div>
          <div className="workspace-copy"><strong>TradeConnect</strong><span>Espace personnel</span></div>
          <ChevronDown size={15} />
        </div>

        <p className="nav-label">ESPACE DE TRAVAIL</p>
        <nav className="main-nav" aria-label="Navigation principale">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              className={`nav-item${activeNav === label ? ' active' : ''}`}
              key={label}
              onClick={() => {
                if (label === 'Connecter un broker') {
                  navigate('/connect-broker');
                  return;
                }
                setActiveNav(label);
              }}
              type="button"
            >
              <Icon size={17} />
              <span>{label}</span>
              {label === 'Journal de trades' && <span className="nav-count">24</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><Sparkles size={16} /></div>
            <strong>Vos analyses IA</strong>
            <p>Importez un graphique pour obtenir une analyse détaillée.</p>
            <button type="button" onClick={() => navigate('/onboarding')}>Configurer mon espace <ArrowUpRight size={14} /></button>
          </div>
          <button className="nav-item" type="button"><CircleHelp size={17} /><span>Centre d’aide</span></button>
          <button className="nav-item" type="button"><Settings2 size={17} /><span>Paramètres</span></button>
          <div className="profile-row">
            <div className="profile-avatar">JD</div>
            <div className="workspace-copy"><strong>Jean Dupont</strong><span>Compte Trader</span></div>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-separator">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <button className="search-button" type="button"><Search size={15} /><span>Rechercher...</span><kbd><Command size={11} /> K</kbd></button>
            <button className="icon-button notification-button" aria-label="Notifications" type="button"><Bell size={18} /><i /></button>
            <button className="user-chip" type="button"><span className="profile-avatar small">JD</span><ChevronDown size={14} /></button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow"><span className="status-dot" /> LUNDI 19 OCTOBRE 2026</p>
              <h1>Bonjour Jean <span className="wave">✦</span></h1>
              <p className="welcome-subtitle">Voici le résumé de votre activité de trading.</p>
            </div>
            <button className="primary-button" type="button"><Plus size={17} /> Nouveau trade</button>
          </section>

          <section className="metrics-grid" aria-label="Indicateurs de performance">
            <article className="metric-card">
              <div className="metric-heading"><span>Solde du portefeuille</span><span className="metric-icon"><Wallet size={16} /></span></div>
              <strong className="metric-value">$24,680<span className="decimal">.50</span></strong>
              <div className="metric-foot"><span className="trend up"><ArrowUpRight size={14} /> 12.8%</span><span>vs. mois dernier</span></div>
            </article>
            <article className="metric-card">
              <div className="metric-heading"><span>Profit net</span><span className="metric-icon"><Activity size={16} /></span></div>
              <strong className="metric-value positive">+$3,240<span className="decimal">.80</span></strong>
              <div className="metric-foot"><span className="trend up"><ArrowUpRight size={14} /> 8.2%</span><span>vs. mois dernier</span></div>
            </article>
            <article className="metric-card">
              <div className="metric-heading"><span>Taux de réussite</span><span className="metric-icon"><BarChart3 size={16} /></span></div>
              <strong className="metric-value">68<span className="percent">%</span></strong>
              <div className="metric-foot"><span className="trend up"><ArrowUpRight size={14} /> 4.6%</span><span>sur 24 trades</span></div>
            </article>
            <article className="metric-card">
              <div className="metric-heading"><span>Drawdown maximal</span><span className="metric-icon"><ArrowDownRight size={16} /></span></div>
              <strong className="metric-value">4<span className="percent">.2%</span></strong>
              <div className="metric-foot"><span className="trend neutral">Risque maîtrisé</span><span>ce mois-ci</span></div>
            </article>
          </section>

          <section className="middle-grid">
            <article className="panel performance-panel">
              <div className="panel-heading">
                <div><h2>Performance du portefeuille</h2><p>Évolution de votre capital au fil du temps</p></div>
                <button className="select-button" type="button"><CalendarDays size={14} /> 30 derniers jours <ChevronDown size={14} /></button>
              </div>
              <div className="performance-visual">
                <div className="chart-labels"><span>$25k</span><span>$23k</span><span>$21k</span><span>$19k</span></div>
                <div className="chart-area">
                  <div className="chart-grid"><i /><i /><i /><i /></div>
                  <svg className="performance-chart" viewBox="0 0 700 200" preserveAspectRatio="none" role="img" aria-label="Courbe de performance en progression">
                    <path d="M0 164 C34 155 38 166 67 147 S101 142 124 150 S164 120 193 132 S220 102 251 114 S282 93 311 105 S348 80 376 93 S415 70 440 82 S474 55 502 68 S537 58 557 65 S594 39 615 50 S653 28 700 18 L700 200 L0 200Z" fill="#70ddb2" fillOpacity=".08" />
                    <path d="M0 164 C34 155 38 166 67 147 S101 142 124 150 S164 120 193 132 S220 102 251 114 S282 93 311 105 S348 80 376 93 S415 70 440 82 S474 55 502 68 S537 58 557 65 S594 39 615 50 S653 28 700 18" fill="none" stroke="#70ddb2" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                    <circle cx="700" cy="18" r="4" fill="#70ddb2" />
                  </svg>
                  <div className="chart-dates"><span>20 sept.</span><span>25 sept.</span><span>30 sept.</span><span>5 oct.</span><span>10 oct.</span><span>15 oct.</span><span>19 oct.</span></div>
                </div>
              </div>
            </article>

            <article className="panel market-panel">
              <div className="panel-heading market-heading">
                <div><h2>Marchés en mouvement</h2><p>Visualisation 3D · aperçu interactif</p></div>
                <span className="live-indicator"><i /> LIVE</span>
              </div>
              <div className="market-canvas">
                <Suspense fallback={<div className="canvas-loading">Chargement de la visualisation 3D…</div>}>
                  <MarketScene />
                </Suspense>
                <span className="canvas-symbol">NAS100 <i>+1.24%</i></span>
              </div>
              <div className="market-footer"><span>NASDAQ 100</span><strong>19,842.6 <em>+243.8</em></strong></div>
            </article>
          </section>

          <section className="panel trades-panel">
            <div className="panel-heading trades-heading">
              <div><h2>Trades récents</h2><p>Vos dernières positions clôturées</p></div>
              <button className="text-button" type="button" onClick={() => setActiveNav('Journal de trades')}>Voir tout <ArrowUpRight size={15} /></button>
            </div>
            <div className="trades-table">
              <div className="trade-row trade-header"><span>ACTIF</span><span>TYPE DE POSITION</span><span>DATE</span><span>RÉSULTAT</span></div>
              {trades.map((trade) => (
                <div className="trade-row" key={`${trade.symbol}-${trade.date}`}>
                  <div className="asset-cell"><span className={`asset-icon ${trade.symbol.slice(0, 2).toLowerCase()}`}>{trade.symbol.slice(0, 2)}</span><strong>{trade.symbol}</strong></div>
                  <span className="trade-detail">{trade.detail}</span>
                  <span className="trade-date">{trade.date}</span>
                  <strong className={trade.positive ? 'trade-result positive' : 'trade-result negative'}>{trade.result}</strong>
                </div>
              ))}
            </div>
          </section>
          <footer className="page-footer"><span>TradeConnect <span className="footer-dot">·</span> Données de démonstration</span><span>Les performances passées ne garantissent pas les résultats futurs.</span></footer>
        </div>
      </main>
      <button
        aria-label="Ouvrir l’assistant IA"
        className="ai-fab"
        onClick={() => setIsAiAssistantOpen(true)}
        ref={aiAssistantButtonRef}
        title="Assistant IA"
        type="button"
      >
        <Sparkles size={21} />
        <span className="ai-fab-pulse" />
      </button>
      {isAiAssistantOpen && (
        <AiAssistantModal onClose={closeAiAssistant} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<div className="route-loading">Préparation de votre espace…</div>}>
      <Routes>
        <Route element={<InitialRoute />} path="/" />
        <Route element={<DashboardPage />} path="/dashboard" />
        <Route element={<OnboardingPage />} path="/onboarding" />
        <Route element={<BrokerConnectionPage />} path="/connect-broker" />
        <Route element={<BrokerConnectionPage />} path="/login-broker" />
      </Routes>
    </Suspense>
  );
}

function InitialRoute() {
  return <Navigate replace to={hasCompletedOnboarding() ? '/dashboard' : '/onboarding'} />;
}
