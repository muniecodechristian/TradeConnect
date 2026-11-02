import { lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Activity, ArrowUpRight, BarChart3, Bell, CalendarDays, Check, ChevronDown, Download,
  FileText, Heart, LayoutDashboard, Moon, Plus, Shield, SlidersHorizontal, Target,
  TrendingDown, TrendingUp, Trophy, Wallet, Globe, Brain,
  Newspaper, Calculator, Settings, type LucideIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AiAssistantModal } from '../components/AiAssistantModal';
import { AiAnalysisModal } from '../components/AiAnalysisModal';
import { MacroHubPage } from './MacroHubPage';
import { RechargeCreditsModal } from '../components/RechargeCreditsModal';
import { TradeModal } from '../components/TradeModal';
import { WorkspacePages } from './WorkspacePages';
import { type TradeItem, useTradesStore } from '../store/useTradesStore';
import { useAuthStore } from '../store/useAuthStore';
import { api } from '../lib/api';

const MarketScene = lazy(() => import('../components/MarketScene'));

const recentTrades = [
  { date: '26 Sep 2025 14:23', pair: 'EURUSD', side: 'BUY', result: '+48.20$', ratio: '1:2.1', pnl: 48.2 },
  { date: '25 Sep 2025 10:12', pair: 'XAUUSD', side: 'SELL', result: '-22.50$', ratio: '1:1.5', pnl: -22.5 },
  { date: '24 Sep 2025 16:45', pair: 'GBPUSD', side: 'BUY', result: '+64.30$', ratio: '1:2.8', pnl: 64.3 },
  { date: '23 Sep 2025 11:30', pair: 'XAUUSD', side: 'SELL', result: '+37.10$', ratio: '1:1.9', pnl: 37.1 },
  { date: '22 Sep 2025 15:20', pair: 'EURUSD', side: 'BUY', result: '-18.40$', ratio: '1:1.3', pnl: -18.4 },
];

const bestAssets = [
  { name: 'XAUUSD', value: 68, flag: '/markets/gold.svg', color: '#14d9a0' },
  { name: 'EURUSD', value: 18, flag: '/markets/eu.svg', color: '#2d8cff' },
  { name: 'GBPUSD', value: 8, flag: '/markets/gb.svg', color: '#a855f7' },
  { name: 'USDJPY', value: 6, flag: '/markets/us.svg', color: '#ffa94d' },
];

const setupResults = [
  { name: 'Order Block (OB)', value: 72.4, color: '#14d9a0' },
  { name: 'FVG', value: 64.1, color: '#2d8cff' },
  { name: 'Breakout', value: 58.7, color: '#a855f7' },
  { name: 'Rejet de prix', value: 51.1, color: '#ff4d6d' },
  { name: 'Autres', value: 43.6, color: '#ffa94d' },
];

const behaviorResults = [
  { name: 'Taux de respect du plan', value: 78, change: '+12%', positive: true },
  { name: 'Taux de sur-trading', value: 18, change: '-6%', positive: false },
  { name: 'Contrôle émotionnel', value: 71, change: '+9%', positive: true },
  { name: 'Taux de FOMO', value: 22, change: '-14%', positive: false },
  { name: 'Taux de revenge trading', value: 12, change: '-8%', positive: false },
];

const strengths = [
  { name: 'Discipline', value: 82 },
  { name: 'Gestion du risque', value: 76 },
  { name: 'Patience', value: 71 },
  { name: 'Analyse technique', value: 68 },
];

const weaknesses = [
  { name: 'FOMO', value: 42 },
  { name: 'Impulsivité', value: 38 },
  { name: 'Stress', value: 34 },
  { name: 'Sur-trading', value: 22 },
];

function DashboardCard({
  title,
  icon: Icon,
  children,
  className = '',
}: {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article className={`tc-card ${className}`}>
      <header className="tc-card-heading">
        {Icon && <span className="tc-card-icon"><Icon size={14} /></span>}
        <h2>{title}</h2>
      </header>
      {children}
    </article>
  );
}

function Donut({
  values,
  colors,
  children,
  className = '',
}: {
  values: number[];
  colors: string[];
  children: ReactNode;
  className?: string;
}) {
  let offset = 0;
  const stops = values.map((value, index) => {
    const start = offset;
    offset += value;
    return `${colors[index]} ${start}% ${offset}%`;
  }).join(', ');

  return (
    <div className={`tc-donut ${className}`} style={{ background: `conic-gradient(${stops})` }}>
      <div className="tc-donut-hole">{children}</div>
    </div>
  );
}

function ProgressBar({ value, color, className = '' }: { value: number; color: string; className?: string }) {
  return (
    <span className={`tc-progress ${className}`}>
      <span style={{ '--bar-value': `${value}%`, '--bar-color': color } as CSSProperties} />
    </span>
  );
}

function TradeConnectOverview() {
  return (
    <div className="tc-dashboard">
      <section aria-label="Indicateurs clés" className="tc-kpi-grid">
        <article className="tc-kpi">
          <span className="tc-kpi-icon purple"><Wallet size={15} /></span>
          <span className="tc-kpi-label">Solde actuel</span>
          <strong>$5,230.00</strong>
          <small className="tc-green">▲ +12.4%</small>
          <small>vs période précédente</small>
        </article>
        <article className="tc-kpi">
          <span className="tc-kpi-icon teal"><Activity size={15} /></span>
          <span className="tc-kpi-label">P&amp;L Total</span>
          <strong className="tc-green">+$1,248.50</strong>
          <small className="tc-green">▲ +12.4%</small>
          <small>vs période précédente</small>
        </article>
        <article className="tc-kpi tc-kpi-winrate">
          <span className="tc-kpi-icon blue"><Target size={15} /></span>
          <span className="tc-kpi-label">Taux de réussite</span>
          <strong>62.5%</strong>
          <Donut className="tc-kpi-ring" values={[62.5, 37.5]} colors={['#14d9a0', '#173254']}>
            <span />
          </Donut>
          <small>25/40 trades</small>
        </article>
        <article className="tc-kpi">
          <span className="tc-kpi-icon red"><TrendingUp size={15} /></span>
          <span className="tc-kpi-label">Gain moyen</span>
          <strong className="tc-green">+$49.94</strong>
          <small>vs perte moyenne <b className="tc-red">-$32.17</b></small>
        </article>
        <article className="tc-kpi">
          <span className="tc-kpi-icon cyan"><SlidersHorizontal size={15} /></span>
          <span className="tc-kpi-label">Ratio Risk/Reward</span>
          <strong>1.83</strong>
          <small><b className="tc-pill">Moyen</b></small>
        </article>
        <article className="tc-kpi">
          <span className="tc-kpi-icon navy"><Shield size={15} /></span>
          <span className="tc-kpi-label">Drawdown max</span>
          <strong>8.7%</strong>
          <small className="tc-green">▲ +12.4%</small>
          <small>vs période précédente</small>
        </article>
      </section>

      <section aria-label="Performance et répartition" className="tc-grid tc-row-performance">
        <DashboardCard className="tc-capital-card" title="Évolution du capital">
          <span className="tc-positive-badge">↗ +12.4%</span>
          <div className="tc-capital-chart">
            <div className="tc-y-axis"><span>$6,000</span><span>$5,500</span><span>$5,000</span><span>$4,500</span><span>$4,000</span><span>$3,500</span></div>
            <svg viewBox="0 0 510 155" preserveAspectRatio="none" role="img" aria-label="Évolution du capital du 01 septembre au 31 octobre">
              <defs><linearGradient id="capital-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#14d9a0" stopOpacity=".34" /><stop offset="100%" stopColor="#14d9a0" stopOpacity="0" /></linearGradient></defs>
              <path d="M0 126 L16 115 30 119 48 104 62 108 80 96 94 99 108 84 124 90 140 74 156 78 172 62 190 69 205 54 220 70 237 56 251 62 268 46 284 54 300 37 317 45 331 30 348 40 366 25 380 36 397 23 415 29 432 15 447 26 464 11 480 17 510 4 L510 155 0 155Z" fill="url(#capital-fill)" />
              <path d="M0 126 L16 115 30 119 48 104 62 108 80 96 94 99 108 84 124 90 140 74 156 78 172 62 190 69 205 54 220 70 237 56 251 62 268 46 284 54 300 37 317 45 331 30 348 40 366 25 380 36 397 23 415 29 432 15 447 26 464 11 480 17 510 4" fill="none" stroke="#14d9a0" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="tc-x-axis"><span>01 sept.</span><span>08 sept.</span><span>15 sept.</span><span>22 sept.</span><span>29 sept.</span><span>06 oct.</span><span>13 oct.</span><span>20 oct.</span><span>27 oct.</span><span>31 oct.</span></div>
          </div>
        </DashboardCard>

        <DashboardCard title="Répartition des trades">
          <div className="tc-trade-split">
            <Donut values={[62.5, 37.5]} colors={['#14d9a0', '#ff4d6d']}>
              <strong>40</strong><span>Trades</span>
            </Donut>
            <div className="tc-legend">
              <span><i className="tc-dot green" />Gagnants <b>25 (62.5%)</b></span>
              <span><i className="tc-dot red" />Perdants <b>15 (37.5%)</b></span>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard title="Meilleurs actifs">
          <div className="tc-assets-list">
            {bestAssets.map((asset) => (
              <div className="tc-asset-row" key={asset.name}>
                <img alt="" src={asset.flag} />
                <strong>{asset.name}</strong>
                <ProgressBar color={asset.color} value={asset.value} />
                <span>{asset.value}%</span>
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard title="Performance par session">
          <div className="tc-sessions">
            <div className="tc-session-chart">
              <span className="tc-session-y">1<br />0</span>
              <div className="tc-session-bar"><i style={{ height: '25%', background: '#2d8cff' }} /><b>Asie</b><small>12%</small></div>
              <div className="tc-session-bar"><i style={{ height: '55%', background: '#ffa94d' }} /><b>Londres</b><small>34%</small></div>
              <div className="tc-session-bar"><i style={{ height: '82%', background: '#a855f7' }} /><b>New York</b><small>54%</small></div>
            </div>
          </div>
        </DashboardCard>
      </section>

      <section aria-label="Trades et statistiques" className="tc-grid tc-row-summary">
        <DashboardCard className="tc-latest-card" title="Derniers trades ($)">
          <div className="tc-table">
            <div className="tc-table-row tc-table-head"><span>Date / Heure</span><span>Paire</span><span>Sens</span><span>Résultat</span><span>R/R</span><span>P&amp;L</span></div>
            {recentTrades.map((trade) => (
              <div className="tc-table-row" key={`${trade.date}-${trade.pair}`}>
                <span>{trade.date}</span><b>{trade.pair}</b>
                <strong className={trade.side === 'BUY' ? 'tc-buy' : 'tc-sell'}>{trade.side}</strong>
                <span className={trade.pnl >= 0 ? 'tc-green' : 'tc-red'}>{trade.result}</span>
                <span>{trade.ratio}</span><b className={trade.pnl >= 0 ? 'tc-green' : 'tc-red'}>{trade.result}</b>
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard className="tc-global-card" title="Statistiques globales">
          <div className="tc-stat-grid">
            <div><span>Total trades</span><b>40</b></div><div><span>Gagnants</span><b className="tc-green">25</b></div>
            <div><span className="tc-red">✕ Perdants</span><b className="tc-red">15</b></div><div><span>Winrate</span><b className="tc-green">62.5%</b></div>
            <div><span>R/R moyen</span><b>1.83</b></div><div><span>P&amp;L moyen</span><b className="tc-green">+$49.94</b></div>
            <div><span>Perte moyenne</span><b className="tc-red">-$32.17</b></div><div><span>Durée moyenne</span><b>2h 14m</b></div>
          </div>
        </DashboardCard>

        <article className="tc-quote-card">
          <div aria-hidden="true" className="tc-mountain" />
          <div className="tc-quote-copy"><strong>« La discipline transforme un plan en résultats. »</strong><span>Continue, tu es sur la bonne voie !</span><TrendingUp size={22} /></div>
        </article>
      </section>

      <section aria-label="Détails des performances" className="tc-grid tc-row-details">
        <DashboardCard className="tc-pnl-card" icon={Activity} title="Répartition du P&L">
          <div className="tc-pnl-content">
            <Donut values={[82.4, 17.6]} colors={['#14d9a0', '#ff4d6d']}>
              <strong>$1,248.50</strong><span>P&amp;L total</span>
            </Donut>
            <div className="tc-legend tc-pnl-legend"><span><i className="tc-dot green" />Gains <b>82.4%<br />+$1,027.60</b></span><span><i className="tc-dot red" />Pertes <b>17.6%<br />-$220.10</b></span></div>
          </div>
        </DashboardCard>

        <DashboardCard icon={SlidersHorizontal} title="Performance par type de setup">
          <div className="tc-setups">{setupResults.map((item) => <div className="tc-setup-row" key={item.name}><span>{item.name}</span><ProgressBar color={item.color} value={item.value} /><b>{item.value}%</b></div>)}</div>
        </DashboardCard>

        <DashboardCard icon={Globe} title="Répartition des paires">
          <div className="tc-pairs-content">
            <Donut values={[68, 18, 8, 6]} colors={['#14d9a0', '#2d8cff', '#a855f7', '#ffa94d']}>
              <strong>40</strong><span>Trades</span>
            </Donut>
            <div className="tc-pairs-legend">{bestAssets.map((asset) => <span key={asset.name}><i style={{ backgroundColor: asset.color }} />{asset.name}<b>{asset.value}%</b></span>)}</div>
          </div>
        </DashboardCard>

        <DashboardCard icon={BarChart3} title="Graphique des résultats par type de trade">
          <div className="tc-type-content">
            <div className="tc-type-bars"><div><i style={{ height: '72%', background: '#14d9a0' }} /><span>Acheteur</span><b className="tc-green">52%</b></div><div><i style={{ height: '66%', background: '#ff4d6d' }} /><span>Vendeur</span><b className="tc-red">48%</b></div></div>
            <div className="tc-rr-box"><span>R/R par type</span><b><TrendingUp size={13} /> Acheteur <strong>1.9</strong></b><b><TrendingDown size={13} /> Vendeur <strong>1.7</strong></b></div>
          </div>
        </DashboardCard>
      </section>

      <section aria-label="Analyse comportementale" className="tc-grid tc-row-behavior">
        <DashboardCard className="tc-behavior-card" icon={Brain} title="Analyse du comportement de trading">
          <div className="tc-behavior-grid">{behaviorResults.map((item) => <div className="tc-behavior-item" key={item.name}><span>{item.name}</span><b>{item.value}%</b><small className={item.positive ? 'tc-green' : 'tc-red'}>{item.change}</small><ProgressBar color={item.positive ? '#14d9a0' : '#ff4d6d'} value={item.value} /></div>)}</div>
        </DashboardCard>
        <DashboardCard icon={Trophy} title="Principales forces"><div className="tc-trait-list">{strengths.map((item) => <div key={item.name}><Check size={11} /><span>{item.name}</span><b>{item.value}%</b></div>)}</div></DashboardCard>
        <DashboardCard icon={Heart} title="Principales faiblesses"><div className="tc-trait-list tc-trait-weak">{weaknesses.map((item) => <div key={item.name}><span className="tc-cross">×</span><span>{item.name}</span><b>{item.value}%</b></div>)}</div></DashboardCard>
        <DashboardCard icon={Target} title="État général">
          <div className="tc-overall"><Donut values={[71, 29]} colors={['#14d9a0', '#173254']}><span /></Donut><div><b>Bon</b><span>71/100</span></div></div>
          <div className="tc-overall-change">↑ 8% vs mois précédent</div>
          <ProgressBar className="tc-overall-progress" color="#14d9a0" value={71} />
        </DashboardCard>
      </section>
    </div>
  );
}

export function DashboardPage({ onSignOut }: { onSignOut?: () => Promise<void> }) {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [collapsedNavGroups, setCollapsedNavGroups] = useState<string[]>([]);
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
    if (isAuthenticated) {
      fetchTrades();
      fetchStats();
    }
  }, [isAuthenticated, fetchTrades, fetchStats]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTrades({
        symbol: symbolFilter || undefined,
        emotion: emotionFilter || undefined,
      });
    }
  }, [symbolFilter, emotionFilter, fetchTrades, isAuthenticated]);

  const navGroups = [
    { title: '', items: [
      { label: 'Dashboard', displayLabel: 'Dashboard', icon: LayoutDashboard },
    ] },
    { title: 'Analyse Avancée', items: [
      { label: 'Analyse Technique', displayLabel: 'Technique', icon: BarChart3 },
      { label: 'Analyse Psychologique', displayLabel: 'Psychologique', icon: Brain },
    ] },
    { title: 'Trades', items: [
      { label: 'Journal de trades', displayLabel: 'Liste de Trade', icon: Activity, count: total },
      { label: 'Ajouter un trade', displayLabel: 'Ajouter un Trade', icon: Plus },
      { label: 'Télécharger les Trades', displayLabel: 'Télécharger des Trades', icon: Download },
    ] },
    { title: 'Outils', items: [
      { label: 'Calendrier', displayLabel: 'Calendrier', icon: CalendarDays },
      { label: 'News', displayLabel: 'News', icon: Newspaper },
      { label: 'Calculateur (Lot x Swap)', displayLabel: 'Calculateur (Lot x Swap)', icon: Calculator },
      { label: 'Prix et Comparaisons', displayLabel: 'Prix et Comparaisons', icon: Target },
    ] },
    { title: 'Rapports', items: [
      { label: 'Hebdomadaire', displayLabel: 'Hebdomadaire', icon: FileText },
      { label: 'Mensuel (Téléchargeable)', displayLabel: 'Mensuel (Téléchargeable)', icon: BarChart3 },
    ] },
    { title: '', items: [
      { label: 'Paramètres', displayLabel: 'Paramètres', icon: Settings },
    ] },
  ];

  const computedNetPnL = stats?.totalNetPnL ?? 3240.80;
  const computedWinRate = stats?.winRate ?? 68;
  const dashboardTotalTrades = stats?.totalTrades ?? total;
  const averageNetPnL = dashboardTotalTrades > 0
    ? (stats?.totalNetPnL ?? computedNetPnL) / dashboardTotalTrades
    : null;

  return (
    <div className="app-shell tc-app-shell h-screen w-screen overflow-hidden flex bg-[#070b12] text-slate-100 antialiased selection:bg-teal-500/30">
      {/* Sidebar - Fixée et scrollable verticalement */}
      <aside className="sidebar flex flex-col h-full w-64 border-r border-slate-800/80 bg-[#0b111a]/95 backdrop-blur-xl shrink-0 z-20">
        <a className="brand flex items-center gap-3 px-6 py-5 border-b border-slate-800/60" href="/dashboard" aria-label="TradeConnect accueil">
          <span className="brand-mark flex items-center justify-center w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/20">
            <svg aria-hidden="true" viewBox="0 0 42 32" className="w-4 h-4 fill-current"><path d="M1 30 12 14l6 8L27 3l8 13 3-5 4 19H1Z" /><path d="m12 14 6 8 9-19 4 8-5-2-4 6-4-4-3 7Z" /></svg>
          </span>
          <span className="brand-copy flex flex-col">
            <span className="font-bold text-sm tracking-wide text-slate-200">Trade <span className="text-teal-400">Connect</span></span>
            <small className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Journal Pro</small>
          </span>
        </a>

        <nav className="main-nav flex-1 overflow-y-auto px-3 py-4 space-y-6 custom-scrollbar" aria-label="Navigation principale">
          {navGroups.map((group) => (
            <div className="nav-group space-y-1" key={group.title || group.items[0].label}>
              {group.title && (
                <button
                  aria-expanded={!collapsedNavGroups.includes(group.title)}
                  className="nav-label w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider hover:text-slate-200 transition-colors"
                  onClick={() => setCollapsedNavGroups((collapsed) => collapsed.includes(group.title)
                    ? collapsed.filter((title) => title !== group.title)
                    : [...collapsed, group.title])}
                  type="button"
                >
                  <span>{group.title}</span><ChevronDown size={12} className={`transition-transform duration-200 ${collapsedNavGroups.includes(group.title) ? '-rotate-90' : ''}`} />
                </button>
              )}
              {!collapsedNavGroups.includes(group.title) && group.items.map(({ label, displayLabel, icon: Icon, count }) => (
                <button
                  className={`nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 group ${
                    activeNav === label
                      ? 'bg-teal-500/12 text-teal-400 border border-teal-500/25 shadow-sm shadow-teal-500/5'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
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
                  <Icon size={16} className={`transition-colors ${activeNav === label ? 'text-teal-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
                  <span className="truncate flex-1 text-left">{displayLabel}</span>
                  {typeof count === 'number' && (
                    <span className="nav-count px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                      {count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom p-4 border-t border-slate-800/60 bg-[#080e17]/60">
          <p className="tc-sidebar-quote text-[11px] italic text-slate-400 mb-3 leading-relaxed">« Chaque trade est une leçon, chaque erreur est une opportunité d'évolution. »</p>
          <div aria-label="Trade Connect" className="tc-sidebar-brand flex items-center gap-2.5 pt-2 border-t border-slate-800/40">
            <span className="w-5 h-5 flex items-center justify-center rounded bg-teal-500/10 text-teal-400">
              <svg aria-hidden="true" viewBox="0 0 90 44" className="w-3 h-3 fill-current"><path d="M3 40 24 13l10 12L49 4l16 22 8-11 14 25H3Z" /><path d="m23 14 11 11 15-21 7 11-7-3-7 7-5-5-8 12Z" /></svg>
            </span>
            <div className="flex flex-col">
              <strong className="text-xs font-semibold text-slate-200">Trade Connect</strong>
              <span className="text-[10px] text-teal-400 font-medium">Smarter &amp; Faster</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area - Pleine largeur et hauteur, scrollable */}
      <main className="main-content flex-1 flex flex-col h-full overflow-hidden bg-[#070b12]">
        {/* Topbar fixe */}
        <header className="topbar flex items-center justify-between px-8 py-4 border-b border-slate-800/80 bg-[#0b111a]/80 backdrop-blur-md shrink-0 z-10">
          <div className="dashboard-page-title">
            <h1 className="text-lg font-bold text-slate-100 tracking-tight">{activeNav}</h1>
            <p className="text-xs text-slate-400">Vue d’ensemble de votre performance et de votre progression.</p>
          </div>
          <div className="topbar-actions flex items-center gap-3">
            <label className="tc-header-select flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300 cursor-pointer hover:border-slate-700 transition-colors" aria-label="Période sélectionnée">
              <CalendarDays size={13} className="text-teal-400" />
              <select defaultValue="01 sept. 2025 – 31 oct. 2025" className="bg-transparent text-slate-200 outline-none cursor-pointer">
                <option className="bg-slate-900">01 sept. 2025 – 31 oct. 2025</option>
              </select>
              <ChevronDown size={12} className="text-slate-400" />
            </label>

            <label className="tc-header-select tc-asset-select flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300 cursor-pointer hover:border-slate-700 transition-colors">
              <select 
                aria-label="Actif sélectionné" 
                value={symbolFilter || 'Tous les actifs'} 
                onChange={(event) => setSymbolFilter(event.target.value === 'Tous les actifs' ? '' : event.target.value)}
                className="bg-transparent text-slate-200 outline-none cursor-pointer"
              >
                <option className="bg-slate-900">Tous les actifs</option>
                {bestAssets.map((asset) => <option key={asset.name} className="bg-slate-900">{asset.name}</option>)}
              </select>
              <ChevronDown size={12} className="text-slate-400" />
            </label>

            <button className="icon-button tc-theme-button p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all" aria-label="Changer le thème" type="button">
              <Moon size={15} />
            </button>

            <button className="icon-button notification-button relative p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all" aria-label="Notifications" type="button">
              <Bell size={15} />
              <span className="tc-notification-count absolute -top-1 -right-1 w-4 h-4 rounded-full bg-teal-500 text-[9px] font-bold text-slate-950 flex items-center justify-center">1</span>
            </button>

            <button
              className="tc-user-chip flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
              type="button"
              onClick={async () => {
                if (isAuthenticated) {
                  await onSignOut?.();
                  navigate('/');
                } else {
                  navigate('/login');
                }
              }}
            >
              <span className="profile-avatar small flex items-center justify-center w-7 h-7 rounded-lg bg-teal-500/20 text-teal-400 font-bold text-xs border border-teal-500/30">LN</span>
              <div className="flex flex-col text-left">
                <strong className="text-xs font-semibold text-slate-200 leading-tight">{user?.displayName || 'Lesdy Ntima'}</strong>
                <small className="text-[10px] text-slate-400">Trader</small>
              </div>
              <ChevronDown size={12} className="text-slate-400 ml-1" />
            </button>
          </div>
        </header>

        {/* Contenu principal scrollable */}
        <div className="page-content flex-1 overflow-y-auto p-8 custom-scrollbar">
          {activeNav === 'Dashboard' && (
            <TradeConnectOverview />
          )}

          {activeNav === 'legacy dashboard' && (
            <>
              <section className="welcome-row flex items-center justify-between mb-8">
                <div>
                  <p className="eyebrow flex items-center gap-2 text-xs font-semibold text-teal-400 mb-1">
                    <span className="status-dot w-2 h-2 rounded-full bg-teal-400 animate-pulse" /> SESSION EN COURS · FOREX &amp; INDICES
                  </p>
                  <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                    Bonjour {user?.displayName || 'Jean'} <span className="wave text-amber-400">✦</span>
                  </h1>
                  <p className="text-sm text-slate-400 mt-0.5">Voici la synthèse de votre activité et de votre discipline d'exécution.</p>
                </div>
                <button
                  className="primary-button flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs transition-all shadow-lg shadow-teal-500/20 cursor-pointer"
                  type="button"
                  onClick={() => {
                    setTradeToEdit(null);
                    setIsTradeModalOpen(true);
                  }}
                >
                  <Plus size={16} /> Nouveau trade
                </button>
              </section>

              {/* Metrics Grid */}
              <section className="metrics-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8" aria-label="Indicateurs de performance">
                <article className="metric-card bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-sm">
                  <div className="metric-heading flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
                    <span>Trades enregistrés</span>
                    <span className="metric-icon p-2 rounded-xl bg-slate-800 text-teal-400"><Wallet size={15} /></span>
                  </div>
                  <strong className="metric-value text-xl font-bold text-slate-100 mb-2">{dashboardTotalTrades}</strong>
                  <div className="metric-foot text-[11px] text-slate-400">
                    <span>Trades clôturés dans votre journal</span>
                  </div>
                </article>

                <article className="metric-card bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-sm">
                  <div className="metric-heading flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
                    <span>P&amp;L net total</span>
                    <span className="metric-icon p-2 rounded-xl bg-slate-800 text-teal-400"><Activity size={15} /></span>
                  </div>
                  <strong className={`metric-value text-xl font-bold mb-2 ${computedNetPnL >= 0 ? 'text-teal-400' : 'text-rose-500'}`}>
                    {computedNetPnL >= 0 ? `+$${computedNetPnL.toFixed(2)}` : `-$${Math.abs(computedNetPnL).toFixed(2)}`}
                  </strong>
                  <div className="metric-foot text-[11px] text-slate-400">
                    <span className="neutral-hint">Profit + Comm + Swap</span>
                  </div>
                </article>

                <article className="metric-card bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-sm">
                  <div className="metric-heading flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
                    <span>Taux de réussite</span>
                    <span className="metric-icon p-2 rounded-xl bg-slate-800 text-blue-400"><BarChart3 size={15} /></span>
                  </div>
                  <strong className="metric-value text-xl font-bold text-slate-100 mb-2">{computedWinRate}<span className="percent text-sm font-normal text-slate-400">%</span></strong>
                  <div className="metric-foot text-[11px] text-slate-400 flex items-center gap-1.5">
                    <span className="trend up text-teal-400 flex items-center font-medium"><ArrowUpRight size={13} /> {stats?.winningTrades ?? 18} wins</span>
                    <span>sur {stats?.totalTrades ?? 24} trades</span>
                  </div>
                </article>

                <article className="metric-card bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-sm">
                  <div className="metric-heading flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
                    <span>Gain net moyen / trade</span>
                    <span className="metric-icon p-2 rounded-xl bg-slate-800 text-teal-400"><ArrowUpRight size={15} /></span>
                  </div>
                  <strong className={`metric-value text-xl font-bold mb-2 ${averageNetPnL === null ? '' : averageNetPnL >= 0 ? 'text-teal-400' : 'text-rose-500'}`}>
                    {averageNetPnL === null ? '—' : `${averageNetPnL >= 0 ? '+' : '-'}$${Math.abs(averageNetPnL).toFixed(2)}`}
                  </strong>
                  <div className="metric-foot text-[11px] text-slate-400">
                    <span>Calculé à partir du P&amp;L net total</span>
                  </div>
                </article>

                <article className="metric-card bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-sm">
                  <div className="metric-heading flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
                    <span>Profit factor</span>
                    <span className="metric-icon p-2 rounded-xl bg-slate-800 text-purple-400"><Target size={15} /></span>
                  </div>
                  <strong className="metric-value text-xl font-bold text-slate-100 mb-2">
                    {stats && Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '—'}
                  </strong>
                  <div className="metric-foot text-[11px] text-slate-400">
                    <span>Basé sur vos trades clôturés</span>
                  </div>
                </article>

                <article className="metric-card bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-sm">
                  <div className="metric-heading flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
                    <span>Crédits IA</span>
                    <span className="metric-icon p-2 rounded-xl bg-slate-800 text-amber-400"><Brain size={15} /></span>
                  </div>
                  <strong className="metric-value text-xl font-bold text-amber-400 mb-2">
                    {user?.credits ?? 3}
                  </strong>
                  <div className="metric-foot text-[11px]">
                    <button
                      type="button"
                      className="text-button text-teal-400 hover:text-teal-300 font-medium cursor-pointer transition-colors"
                      onClick={() => setIsRechargeModalOpen(true)}
                    >
                      Recharger des crédits →
                    </button>
                  </div>
                </article>
              </section>
            </>
          )}
        </div>
      </main>

      {/* Modales système */}
      {isAiAssistantOpen && <AiAssistantModal onClose={() => setIsAiAssistantOpen(false)} />}
      {isTradeModalOpen && (
        <TradeModal 
          tradeToEdit={tradeToEdit} 
          onClose={() => {
            setIsTradeModalOpen(false);
            setTradeToEdit(null);
          }} 
        />
      )}
      {isRechargeModalOpen && <RechargeCreditsModal onClose={() => setIsRechargeModalOpen(false)} />}
      {selectedTradeForAnalysis && (
        <AiAnalysisModal 
          trade={selectedTradeForAnalysis} 
          onClose={() => setSelectedTradeForAnalysis(null)} 
        />
      )}
    </div>
  );
}