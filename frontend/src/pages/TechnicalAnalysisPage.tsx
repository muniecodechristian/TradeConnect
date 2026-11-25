import { useEffect, useMemo, useState } from 'react';
import {
  TrendingDown,
  TrendingUp,
  Award,
  BarChart2,
  Activity,
  Gauge,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Lightbulb,
  Scale,
  XCircle,
} from 'lucide-react';
import { AssetIllustration } from '../components/AssetIllustration';
import { useTradesStore } from '../store/useTradesStore';
import type { TradeItem } from '../store/useTradesStore';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/* ======================================================
   DATA
====================================================== */
const technicalHistory = [
  { date: '01 sept.', pnl: 0,    equity: 0,    winrate: 55,   drawdown: 0,   balance: 5000, pips: -180 },
  { date: '08 sept.', pnl: 180,  equity: 220,  winrate: 58,   drawdown: -3,  balance: 5180, pips:  -40 },
  { date: '15 sept.', pnl: 120,  equity: 160,  winrate: 56,   drawdown: -5,  balance: 5120, pips:   50 },
  { date: '22 sept.', pnl: 430,  equity: 390,  winrate: 61,   drawdown: -2,  balance: 5430, pips:  180 },
  { date: '29 sept.', pnl: 620,  equity: 580,  winrate: 59,   drawdown: -4,  balance: 5620, pips:  260 },
  { date: '06 oct.',  pnl: 790,  equity: 720,  winrate: 63,   drawdown: -3,  balance: 5790, pips:  310 },
  { date: '13 oct.',  pnl: 710,  equity: 740,  winrate: 60,   drawdown: -6,  balance: 5710, pips:  280 },
  { date: '20 oct.',  pnl: 1030, equity: 980,  winrate: 65,   drawdown: -2,  balance: 6030, pips:  420 },
  { date: '27 oct.',  pnl: 1248, equity: 1190, winrate: 62.5, drawdown: -1,  balance: 6230, pips:  540 },
];

const signalDistribution = [
  { name: 'Achat (Long)',  value: 90, color: '#06b6d4' },
  { name: 'Vente (Short)', value: 66, color: '#f43f5e' },
];

const entryTypeData = [
  { name: 'Retournement', value: 45, color: '#06b6d4' },
  { name: 'Continuation',  value: 30, color: '#10b981' },
  { name: 'Breakout',      value: 15, color: '#f59e0b' },
  { name: 'Pullback',      value: 10, color: '#a855f7' },
];

const strategyDistribution = [
  { name: 'Breakout',  value: 32, color: '#06b6d4' },
  { name: 'Pullback',  value: 25, color: '#10b981' },
  { name: 'Reversal',  value: 18, color: '#f59e0b' },
  { name: 'Range',     value: 15, color: '#a855f7' },
  { name: 'Autres',    value: 10, color: '#f43f5e' },
];

const setupPieData = [
  { name: 'OB',       value: 35, color: '#06b6d4' },
  { name: 'FVG',      value: 25, color: '#10b981' },
  { name: 'Breakout', value: 20, color: '#f59e0b' },
  { name: 'Pullback', value: 12, color: '#a855f7' },
  { name: 'Autres',   value: 8,  color: '#f43f5e' },
];

const pnlByTradeType = [
  { name: 'Scalping',  value: 42, color: '#06b6d4' },
  { name: 'Intraday',  value: 33, color: '#10b981' },
  { name: 'Swing',     value: 17, color: '#f59e0b' },
  { name: 'Position',  value: 8,  color: '#a855f7' },
];

const sessionPerformance = [
  { session: 'Asie',      winrate: 12, trades: 2,  pnl: -18.20, ratio: 1.20, drawdown: 2.1, color: '#06b6d4' },
  { session: 'Londres',   winrate: 34, trades: 17, pnl: 842.10, ratio: 1.96, drawdown: 5.4, color: '#f59e0b' },
  { session: 'New York',  winrate: 54, trades: 6,  pnl: 424.60, ratio: 1.74, drawdown: 3.2, color: '#a855f7' },
];

const sessionBarData = [
  { session: 'Asie',     trades: 4,  winrate: 12 },
  { session: 'Londres',  trades: 14, winrate: 34 },
  { session: 'New York', trades: 22, winrate: 54 },
];

const timeframePerformance = [
  { timeframe: 'M1',  winrate: 68, color: '#22d3ee' },
  { timeframe: 'M5',  winrate: 62, color: '#3b82f6' },
  { timeframe: 'M15', winrate: 58, color: '#6366f1' },
  { timeframe: 'H1',  winrate: 74, color: '#10b981' },
  { timeframe: 'H4',  winrate: 48, color: '#f59e0b' },
  { timeframe: 'D1',  winrate: 42, color: '#f43f5e' },
];

const weekdayPerformance = [
  { day: 'Lun', winrate: 58, trades: 5,  color: '#06b6d4' },
  { day: 'Mar', winrate: 62, trades: 18, color: '#10b981' },
  { day: 'Mer', winrate: 67, trades: 6,  color: '#a855f7' },
  { day: 'Jeu', winrate: 60, trades: 8,  color: '#f59e0b' },
  { day: 'Ven', winrate: 55, trades: 3,  color: '#f43f5e' },
  { day: 'Sam', winrate: 8,  trades: 0,  color: '#64748b' },
  { day: 'Dim', winrate: 2,  trades: 0,  color: '#64748b' },
];

// weekdayData, bestHoursData, assetPerformance inlined in JSX

const assetExtended = [
  { actif: 'XAUUSD', trades: 68, winrate: 67.6, pnl: 1542.30, pct: 68, color: '#f59e0b' },
  { actif: 'EURUSD', trades: 32, winrate: 59.4, pnl: 812.60,  pct: 18, color: '#3b82f6' },
  { actif: 'GBPUSD', trades: 28, winrate: 60.7, pnl: 678.40,  pct: 8,  color: '#a855f7' },
  { actif: 'USDJPY', trades: 18, winrate: 55.6, pnl: 421.20,  pct: 6,  color: '#06b6d4' },
  { actif: 'USDCAD', trades: 10, winrate: 50.0, pnl: 215.70,  pct: 6,  color: '#10b981' },
];

type AssetAnalysisView =
  | 'par-actif'
  | 'par-session'
  | 'par-jour'
  | 'par-mois'
  | 'par-heure'
  | 'par-lot'
  | 'par-side';

interface AssetAnalysisRow {
  category: string;
  trades?: number;
  winrate?: number;
  pnl?: number;
}

const assetAnalysisTabs: Array<{ id: AssetAnalysisView; label: string }> = [
  { id: 'par-actif', label: 'Par actif' },
  { id: 'par-session', label: 'Par session' },
  { id: 'par-jour', label: 'Jour de la semaine' },
  { id: 'par-mois', label: 'Par mois' },
  { id: 'par-heure', label: 'Heure' },
  { id: 'par-lot', label: 'Lot' },
  { id: 'par-side', label: 'Side' },
];

const hourlyPerformance = [
  { category: 'Londres · 08–11 h', winrate: 68 },
  { category: 'New York · 13–16 h', winrate: 52 },
  { category: 'Asie · 01–07 h', winrate: 34 },
];

const sidePerformance = [
  { category: 'BUY', trades: 90, winrate: 64.2 },
  { category: 'SELL', trades: 66, winrate: 60.1 },
];

const setupsData = [
  { setup: 'Order Block (OB)', trades: 18, winrate: 72.2, rr: 2.1,  pnl: 412.30, nombre: 14, winrateTech: 64.3, rrTech: 1.92, pnlTech: 542.30, qualite: 72, color: '#06b6d4' },
  { setup: 'FVG',              trades: 8,  winrate: 62.5, rr: 1.6,  pnl: 184.70, nombre: 10, winrateTech: 50.0, rrTech: 1.76, pnlTech: 318.45, qualite: 65, color: '#10b981' },
  { setup: 'Breakout',         trades: 6,  winrate: 50.0, rr: 1.4,  pnl:  96.20, nombre: 8,  winrateTech: 62.5, rrTech: 1.68, pnlTech: 224.10, qualite: 58, color: '#f59e0b' },
  { setup: 'Pullback',         trades: 5,  winrate: 60.0, rr: 1.8,  pnl: 104.50, nombre: 6,  winrateTech: 50.0, rrTech: 1.45, pnlTech: -86.20, qualite: 49, color: '#a855f7' },
  { setup: 'Rejet de prix',    trades: 3,  winrate: 66.7, rr: 1.9,  pnl:  78.40, nombre: 2,  winrateTech: 50.0, rrTech: 1.20, pnlTech: -32.15, qualite: 43, color: '#f43f5e' },
];

interface StrategyComparisonRow {
  strategy: string;
  trades: number;
  winRate: number;
  profitFactor: number | null;
  averageRiskReward: number | null;
}

function buildStrategyComparison(trades: TradeItem[]): StrategyComparisonRow[] {
  const groupedTrades = new Map<string, {
    strategy: string;
    count: number;
    wins: number;
    grossProfit: number;
    grossLoss: number;
    riskRewardTotal: number;
    riskRewardCount: number;
  }>();

  for (const trade of trades) {
    const strategy = trade.setup?.trim();
    const isClosed = Boolean(trade.closedAt) || trade.exitPrice !== undefined;
    if (!strategy || !isClosed || !Number.isFinite(trade.netPnL)) continue;

    const key = strategy.toLocaleLowerCase();
    const stats = groupedTrades.get(key) ?? {
      strategy,
      count: 0,
      wins: 0,
      grossProfit: 0,
      grossLoss: 0,
      riskRewardTotal: 0,
      riskRewardCount: 0,
    };

    stats.count += 1;
    if (trade.netPnL > 0) {
      stats.wins += 1;
      stats.grossProfit += trade.netPnL;
    } else if (trade.netPnL < 0) {
      stats.grossLoss += Math.abs(trade.netPnL);
    }

    const riskReward = trade.aiAnalysis?.riskRewardRatio;
    if (riskReward !== undefined && Number.isFinite(riskReward) && riskReward > 0) {
      stats.riskRewardTotal += riskReward;
      stats.riskRewardCount += 1;
    }

    groupedTrades.set(key, stats);
  }

  return Array.from(groupedTrades.values())
    .map(stats => ({
      strategy: stats.strategy,
      trades: stats.count,
      winRate: (stats.wins / stats.count) * 100,
      profitFactor: stats.grossLoss > 0
        ? stats.grossProfit / stats.grossLoss
        : stats.grossProfit > 0 ? Infinity : null,
      averageRiskReward: stats.riskRewardCount > 0
        ? stats.riskRewardTotal / stats.riskRewardCount
        : null,
    }))
    .sort((left, right) => right.trades - left.trades);
}

const indicatorHistory = [
  { indicateur: 'EMA (8/21)',      trades: 32, pct: 68.8, pnl: 1248.50, gainMoy: 54.20,  perteMoy: -28.70, perf: 18.7, utilisation: 40 },
  { indicateur: 'RSI (14)',        trades: 28, pct: 64.3, pnl:  987.30, gainMoy: 46.10,  perteMoy: -31.50, perf: 16.3, utilisation: 45 },
  { indicateur: 'MACD',           trades: 24, pct: 58.3, pnl:  712.60, gainMoy: 38.40,  perteMoy: -32.80, perf: 12.6, utilisation: 50 },
  { indicateur: 'FVG',            trades: 20, pct: 70.0, pnl:  864.20, gainMoy: 52.30,  perteMoy: -26.10, perf: 14.9, utilisation: 32 },
  { indicateur: 'Bollinger Bands',trades: 16, pct: 56.3, pnl:  498.70, gainMoy: 31.20,  perteMoy: -27.60, perf: 10.2, utilisation: 28 },
  { indicateur: 'Ichimoku',       trades: 12, pct: 50.0, pnl:  276.30, gainMoy: 23.80,  perteMoy: -30.40, perf:  7.8, utilisation: 20 },
  { indicateur: 'Stochastique',   trades: 10, pct: 60.0, pnl:  312.50, gainMoy: 27.10,  perteMoy: -22.30, perf:  6.4, utilisation: 18 },
  { indicateur: 'ADX',            trades: 8,  pct: 62.5, pnl:  198.40, gainMoy: 21.30,  perteMoy: -18.90, perf:  4.3, utilisation: 46 },
];

const indicatorsTechnical = [
  { name: 'RSI (divergence)',   tauxReussite: 68, utilisation: 45 },
  { name: 'MACD (cross)',       tauxReussite: 62, utilisation: 50 },
  { name: 'Moyenne mobile(EMA)',tauxReussite: 58, utilisation: 40 },
  { name: 'Fibonacci',          tauxReussite: 54, utilisation: 32 },
  { name: 'Bollinger Bands',    tauxReussite: 50, utilisation: 28 },
  { name: 'Ichimoku',           tauxReussite: 48, utilisation: 20 },
  { name: 'Prix / Volume',      tauxReussite: 46, utilisation: 18 },
];

const multiTimeframe = [
  { tf: 'M1',  tendance: 'Haussière', force: 62,  signal: 'Achat',  color: '#10b981' },
  { tf: 'M5',  tendance: 'Haussière', force: 68,  signal: 'Achat',  color: '#10b981' },
  { tf: 'M15', tendance: 'Haussière', force: 71,  signal: 'Achat',  color: '#10b981' },
  { tf: 'H1',  tendance: 'Haussière', force: 76,  signal: 'Achat',  color: '#10b981' },
  { tf: 'H4',  tendance: 'Haussière', force: 70,  signal: 'Achat',  color: '#10b981' },
  { tf: 'D1',  tendance: 'Neutre',    force: 52,  signal: '—',      color: '#f59e0b' },
];

const chronologieTrades = [
  { date: '26 Sep 2025 14:23', actif: 'EURUSD', type: 'BUY',  rr: '1.2:1', pnl: '+$48.20' },
  { date: '25 Sep 2025 10:12', actif: 'XAUUSD', type: 'SELL', rr: '1.1:2', pnl: '-$22.50' },
  { date: '24 Sep 2025 16:45', actif: 'GBPUSD', type: 'BUY',  rr: '1.2:8', pnl: '+$64.30' },
  { date: '23 Sep 2025 11:30', actif: 'XAUUSD', type: 'SELL', rr: '1.1:8', pnl: '+$37.10' },
  { date: '22 Sep 2025 15:20', actif: 'EURUSD', type: 'BUY',  rr: '1.3:1', pnl: '-$18.40' },
];

const bestAssets = [
  { actif: 'XAUUSD', pnl: '+$324.50' },
  { actif: 'EURUSD', pnl: '+$198.30' },
  { actif: 'GBPUSD', pnl: '+$124.60' },
  { actif: 'USDJPY', pnl: '+$56.20' },
  { actif: 'USDCAD', pnl: '+$34.80' },
];
const worstAssets = [
  { actif: 'USDJPY', pnl: '-$42.30' },
  { actif: 'GBPCHF', pnl: '-$28.70' },
  { actif: 'AUDUSD', pnl: '-$24.10' },
  { actif: 'EURGBP', pnl: '-$18.60' },
  { actif: 'NZDUSD', pnl: '-$12.40' },
];

const rrDistribution = [
  { range: '1.0–1.5', pct: 45 },
  { range: '1.6–2.5', pct: 35 },
  { range: '2.6–3.5', pct: 15 },
  { range: '>3.5',    pct:  5 },
];

const tooltipStyle = {
  backgroundColor: 'var(--chart-tooltip-bg, #1e293b)',
  border: '1px solid var(--chart-tooltip-border, #334155)',
  borderRadius: '8px',
  color: 'var(--chart-tooltip-text, #e2e8f0)',
  fontSize: '11px',
};

/* ======================================================
   TINY REUSABLE COMPONENTS
====================================================== */
function KpiCard({
  label, value, sub, subColor = 'text-emerald-400', icon, iconBg, valueColor = 'text-white', extra,
}: {
  label: string; value: string; sub?: string; subColor?: string; icon: React.ReactNode;
  iconBg: string; valueColor?: string; extra?: React.ReactNode;
}) {
  return (
    <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg min-w-0">
      <div className="flex items-center justify-between text-slate-400 mb-2">
        <span className="text-[11px] font-medium leading-tight">{label}</span>
        <div className={`w-7 h-7 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>{icon}</div>
      </div>
      <div>
        <div className={`text-xl font-bold tracking-tight ${valueColor}`}>{value}</div>
        {sub && <div className={`text-[11px] font-medium mt-1 ${subColor}`}>{sub}</div>}
        {extra}
      </div>
    </div>
  );
}

function SecondaryMetric({ label, value, detail, valueClassName = '' }: {
  label: string;
  value: string;
  detail: string;
  valueClassName?: string;
}) {
  return (
    <div className="technical-analysis-secondary-metric">
      <span>{label}</span>
      <strong className={valueClassName}>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function SectionTitle({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <div id={id} className="flex items-center gap-2 mt-1 mb-0">
      <div className="w-1 h-5 rounded-full bg-blue-500" />
      <h2 className="text-sm font-bold text-slate-200 tracking-wide uppercase">{children}</h2>
    </div>
  );
}

function ProgressBar({ value, max = 100, color }: { value: number; max?: number; color: string }) {
  return (
    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all" style={{ width: `${(value / max) * 100}%`, background: color }} />
    </div>
  );
}

function AssetIcon({ asset }: { asset: string }) {
  return <AssetIllustration symbol={asset} className="h-4 w-4 shrink-0" />;
}

/* ======================================================
   MAIN PAGE
====================================================== */
export default function TechnicalAnalysisPage() {
  const trades = useTradesStore(state => state.trades);
  const fetchTrades = useTradesStore(state => state.fetchTrades);
  const tradesLoading = useTradesStore(state => state.isLoading);
  const tradesError = useTradesStore(state => state.error);
  const [activeTab, setActiveTab] = useState('vue-ensemble');
  const [chartView, setChartView] = useState<'pnl' | 'winrate' | 'drawdown' | 'pips' | 'balance'>('pnl');
  const [sessionTab, setSessionTab] = useState<'London' | 'New York' | 'Asie' | 'Autres'>('London');
  const [assetView, setAssetView] = useState<AssetAnalysisView>('par-actif');
  const [monthFilter, setMonthFilter] = useState<'Tous' | 'sept.' | 'oct.'>('Tous');
  const [monthDayStart, setMonthDayStart] = useState('2');
  const [monthDayEnd, setMonthDayEnd] = useState('31');

  const tabTargets: Record<string, string> = {
    'vue-ensemble': 'sec-overview',
    winrate:        'sec-pnl',
    actif:          'sec-assets',
    session:        'sec-sessions',
    setups:         'sec-setups',
    risque:         'sec-risk',
    indicateurs:    'sec-indicators',
    graphiques:     'sec-graphiques',
  };
  const selectTab = (tabId: string) => {
    setActiveTab(tabId);
    document.getElementById(tabTargets[tabId])?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const curSession = sessionPerformance.find(s => s.session === sessionTab) ?? sessionPerformance[0];
  const strategyComparisonRows = useMemo(() => buildStrategyComparison(trades), [trades]);
  const startDay = Number(monthDayStart);
  const endDay = Number(monthDayEnd);
  const validDayRange = Number.isInteger(startDay) && Number.isInteger(endDay)
    && startDay >= 2 && endDay <= 31 && startDay <= endDay;

  const assetAnalysisRows: AssetAnalysisRow[] = (() => {
    switch (assetView) {
      case 'par-actif':
        return assetExtended.map(({ actif, trades, winrate, pnl }) => ({
          category: actif,
          trades,
          winrate,
          pnl,
        }));
      case 'par-session':
        return sessionPerformance.map(({ session, trades, winrate, pnl }) => ({
          category: session,
          trades,
          winrate,
          pnl,
        }));
      case 'par-jour':
        return weekdayPerformance
          .filter(({ trades }) => trades > 0)
          .map(({ day, trades, winrate }) => ({ category: day, trades, winrate }));
      case 'par-mois':
        return validDayRange
          ? technicalHistory
              .filter(({ date }) => {
                const [dayText, month] = date.split(' ');
                const day = Number(dayText);
                return day >= startDay && day <= endDay && (monthFilter === 'Tous' || month === monthFilter);
              })
              .map(({ date, winrate, pnl }) => ({ category: date, winrate, pnl }))
          : [];
      case 'par-heure':
        return hourlyPerformance;
      case 'par-side':
        return sidePerformance;
      case 'par-lot':
        return [];
    }
  })();

  const assetAnalysisCategoryLabel: Record<AssetAnalysisView, string> = {
    'par-actif': 'Actif',
    'par-session': 'Session',
    'par-jour': 'Jour',
    'par-mois': 'Date',
    'par-heure': 'Période',
    'par-lot': 'Taille du lot',
    'par-side': 'Side',
  };
  const hasTradeCounts = assetAnalysisRows.some(row => row.trades !== undefined);
  const hasWinRates = assetAnalysisRows.some(row => row.winrate !== undefined);
  const hasPnL = assetAnalysisRows.some(row => row.pnl !== undefined);

  useEffect(() => {
    void fetchTrades({ limit: 1000 });
  }, [fetchTrades]);

  return (
    <div className="technical-analysis-page text-slate-100 font-sans pb-16 space-y-5">

      {/* ── NAVIGATION TABS ── */}
      <div className="technical-analysis-tabs flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-slate-800/65">
        {[
          { id: 'vue-ensemble', label: "Vue d'ensemble" },
          { id: 'winrate',      label: 'Winrate & R:R' },
          { id: 'actif',        label: 'Analyse par actif' },
          { id: 'session',      label: 'Analyse par session' },
          { id: 'setups',       label: 'Setup & Patterns' },
          { id: 'risque',       label: 'Gestion du risque' },
          { id: 'indicateurs',  label: 'Indicateurs techniques' },
          { id: 'graphiques',   label: 'Graphiques avancés' },
        ].map(tab => (
          <button
            key={tab.id}
            aria-pressed={activeTab === tab.id}
            onClick={() => selectTab(tab.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'bg-[#111827] text-slate-400 hover:text-slate-200 border border-slate-800/80'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 1 — VUE D'ENSEMBLE KPI
      ══════════════════════════════════════════════ */}
      <div id="sec-overview">
        <SectionTitle>Vue d'ensemble — Métriques clés</SectionTitle>
      </div>

      <div className="technical-analysis-metrics grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {/* Winrate card matching the dashboard KPI style */}
        <div className="technical-analysis-primary-metric bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg relative flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Winrate global</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Award size={14} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">62.5%</div>
            <div className="flex items-center gap-1 text-[11px] font-medium mt-1">
              <span className="text-emerald-400">25 gagnants</span>
              <span className="text-slate-500">·</span>
              <span className="text-rose-400">15 perdants</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12.4%</span>
              <span className="text-slate-500">vs préc.</span>
            </div>
          </div>
        </div>

        <KpiCard label="P&L Total" value="+$1,248.50" sub="▲ +12.4% du compte" icon={<Activity size={14} />} iconBg="bg-emerald-500/10 text-emerald-400" valueColor="text-emerald-400" />
        <KpiCard label="Ratio Gain/Perte" value="1.83" sub="▲ +26.2% vs 1.45" icon={<BarChart2 size={14} />} iconBg="bg-blue-500/10 text-blue-400" />
        <KpiCard label="Profit Factor" value="1.74" sub="▲ +9.3% · ≥1.5 Bon" valueColor="text-blue-400" icon={<Gauge size={14} />} iconBg="bg-blue-500/10 text-blue-400" />
        <KpiCard label="Sharpe" value="0.48" sub="Par trade · non annualisé" subColor="text-amber-400" icon={<Gauge size={14} />} iconBg="bg-blue-500/10 text-blue-400" valueColor="text-white" />
        <KpiCard label="Drawdown max" value="8.7%" sub="▼ -38.7% maîtrisé (-$322.40)" subColor="text-emerald-400" icon={<TrendingDown size={14} />} iconBg="bg-rose-500/10 text-rose-400" />
      </div>

      <div className="technical-analysis-secondary-metrics" aria-label="Indicateurs complémentaires">
        <SecondaryMetric label="Risque moyen / trade" value="1.2%" detail="▼ 4.1% du capital" valueClassName="text-rose-400" />
        <SecondaryMetric label="Cohérence" value="68.3%" detail="▲ 11.7% sur la période" valueClassName="text-cyan-400" />
        <SecondaryMetric label="Expectancy" value="+$19.15" detail="Espérance moyenne par trade" valueClassName="text-emerald-400" />
        <SecondaryMetric label="Facteur de récupération" value="3.87" detail="P&L net / drawdown max" valueClassName="text-emerald-400" />
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 2 — ÉVOLUTION P&L (GRAPHIQUE PRINCIPAL)
      ══════════════════════════════════════════════ */}
      <SectionTitle id="sec-pnl">Évolution du P&L et des indicateurs clés</SectionTitle>

      <div className="technical-analysis-pnl-layout grid grid-cols-12 gap-4">
        {/* Grand graphique */}
        <div className="technical-analysis-pnl-chart col-span-6 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-white">Évolution du P&L — Balance · Équité · Winrate</h3>
              <p className="text-xs text-slate-400">Courbe combinée du 01 sept. au 31 oct. 2025</p>
            </div>
            <div className="flex gap-2 text-xs flex-wrap justify-end">
              {[
                { key: 'pnl',      label: 'P&L cumulé',  cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
                { key: 'balance',  label: 'Balance',      cls: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
                { key: 'winrate',  label: 'Winrate',      cls: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' },
                { key: 'drawdown', label: 'Drawdown',     cls: 'bg-rose-500/20 text-rose-400 border-rose-500/30' },
                { key: 'pips',     label: 'Pips',         cls: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
              ].map(b => (
                <button key={b.key} onClick={() => setChartView(b.key as typeof chartView)}
                  className={`px-3 py-1 rounded-lg font-semibold border transition ${chartView === b.key ? b.cls : 'text-slate-500 border-transparent'}`}>
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'winrate' ? (
                <LineChart data={technicalHistory} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid,#1e293b)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[40, 80]} tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={v => [`${v}%`, 'Winrate']} />
                  <Line type="monotone" dataKey="winrate" stroke="#06b6d4" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              ) : chartView === 'drawdown' ? (
                <AreaChart data={technicalHistory} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid,#1e293b)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[-8, 0]} tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={v => [`${v}%`, 'Drawdown']} />
                  <Area type="monotone" dataKey="drawdown" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.16} />
                </AreaChart>
              ) : chartView === 'pips' ? (
                <AreaChart data={technicalHistory} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid,#1e293b)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}p`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={v => [`${v} pips`, 'Pips']} />
                  <Area type="monotone" dataKey="pips" stroke="#f59e0b" strokeWidth={2} fill="#f59e0b" fillOpacity={0.14} />
                </AreaChart>
              ) : chartView === 'balance' ? (
                <LineChart data={technicalHistory} margin={{ top: 18, right: 16, left: -20, bottom: 4 }}>
                  <CartesianGrid stroke="rgba(148, 163, 184, 0.14)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#7c8ca4', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#7c8ca4', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} domain={['dataMin - 100', 'dataMax + 200']} />
                  <Tooltip
                    cursor={{ stroke: 'rgba(142, 170, 205, 0.4)', strokeDasharray: '4 4' }}
                    contentStyle={{
                      background: '#0b1320',
                      border: '1px solid rgba(148, 163, 184, 0.24)',
                      borderRadius: 10,
                      color: '#e2e8f0',
                      boxShadow: '0 12px 30px rgba(15, 23, 42, 0.35)',
                    }}
                    formatter={(value, name) => {
                      const safeValue = Array.isArray(value) ? Number(value[0] ?? 0) : Number(value ?? 0);
                      return [`$${safeValue.toLocaleString()}`, String(name)];
                    }}
                  />
                  <defs>
                    <linearGradient id="balanceStroke" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0.6} />
                    </linearGradient>
                    <linearGradient id="equityStroke" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.6} />
                    </linearGradient>
                  </defs>
                  <Line type="monotone" dataKey="balance" name="Solde" stroke="url(#balanceStroke)" strokeWidth={2.5} dot={false} activeDot={{ r: 4, stroke: '#38bdf8', fill: '#e0f2fe' }} />
                  <Line type="monotone" dataKey="equity" name="Équity" stroke="url(#equityStroke)" strokeWidth={2.5} dot={false} activeDot={{ r: 4, stroke: '#2dd4bf', fill: '#d1fae5' }} strokeDasharray="0 0" />
                  <ReferenceDot
                    x={technicalHistory[technicalHistory.length - 1]?.date ?? '27 oct.'}
                    y={Math.min(...technicalHistory.map(point => point.balance))}
                    r={5}
                    fill="#2dd4bf"
                    stroke="#d1fae5"
                    strokeWidth={2}
                  />
                </LineChart>
              ) : (
                <AreaChart data={technicalHistory} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid,#1e293b)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis-color,#64748b)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={v => [`$${Number(v).toLocaleString()}`, '']} />
                  <Area type="monotone" dataKey="pnl" name="P&L cumulé" stroke="#06b6d4" strokeWidth={2.5} fill="#06b6d4" fillOpacity={0.14} />
                  <Area type="monotone" dataKey="equity" name="Équité" stroke="#10b981" strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-sky-400" />
              <span>Solde</span>
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-teal-400" />
              <span>Équity</span>
            </div>
            <div className="text-[10px] text-emerald-400 font-semibold">▲ +12.4% sur la période</div>
          </div>
        </div>

        {/* Répartition résultats + signaux */}
        <div className="technical-analysis-pnl-breakdowns col-span-6 grid grid-cols-2 gap-3">
          {/* Répartition résultats */}
          <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg flex flex-col justify-between">
            <h3 className="text-xs font-bold text-white mb-2">Répartition des résultats</h3>
            <div className="relative h-28">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={[{ name: 'Gagnants', value: 25, color: '#10b981' }, { name: 'Perdants', value: 15, color: '#f43f5e' }]}
                    dataKey="value" nameKey="name" innerRadius={30} outerRadius={48} paddingAngle={4}>
                    <Cell fill="#10b981" /><Cell fill="#f43f5e" />
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-lg font-bold text-white">40</div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wider">Trades</div>
              </div>
            </div>
            <div className="flex justify-between text-xs mt-1">
              <span className="text-emerald-400">● Gagnants 25 (62.5%)</span>
              <span className="text-rose-400">● Perdants 15 (37.5%)</span>
            </div>
          </div>

          {/* Répartition signaux */}
          <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg flex flex-col justify-between">
            <h3 className="text-xs font-bold text-white mb-2">Répartition des signaux (156 signaux)</h3>
            <div className="relative h-20">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={signalDistribution} dataKey="value" innerRadius={22} outerRadius={34} paddingAngle={3}>
                    {signalDistribution.map(e => <Cell key={e.name} fill={e.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-sm font-bold text-white">156</div>
              </div>
            </div>
            <div className="text-xs space-y-1 mt-1 border-t border-slate-800/60 pt-1">
              <div className="flex justify-between"><span className="flex items-center gap-1.5 text-slate-300"><span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />Achat (Long)</span><span className="font-semibold text-white">58% · Long 64.2%</span></div>
              <div className="flex justify-between"><span className="flex items-center gap-1.5 text-slate-300"><span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />Vente (Short)</span><span className="font-semibold text-white">42% · Short 60.1%</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistiques trades (bloc 6 cases) */}
      <div className="grid grid-cols-6 gap-3">
        {[
          { label: 'Total trades', value: '40', icon: <BarChart2 size={16} />, color: 'text-white' },
          { label: 'Trades gagnants', value: '25 (62.5%)', icon: <CheckCircle size={16} />, color: 'text-emerald-400' },
          { label: 'Trades perdants', value: '15 (37.5%)', icon: <XCircle size={16} />, color: 'text-rose-400' },
          { label: 'R/R moyen', value: '1.83', icon: <Scale size={16} />, color: 'text-blue-400' },
          { label: 'Profit moyen', value: '+$49.94', icon: <TrendingUp size={16} />, color: 'text-emerald-400' },
          { label: 'Perte moyenne', value: '-$32.17', icon: <TrendingDown size={16} />, color: 'text-rose-400' },
        ].map(item => (
          <div key={item.label} className="bg-[#111827] border border-slate-800/80 p-3 rounded-xl shadow-lg text-center">
            <div className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/80 ${item.color}`} aria-hidden="true">{item.icon}</div>
            <div className={`text-base font-bold ${item.color}`}>{item.value}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{item.label}</div>
          </div>
        ))}
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 3 — PERFORMANCE PAR ACTIF
      ══════════════════════════════════════════════ */}
      <SectionTitle id="sec-assets">Performance par actif</SectionTitle>

      <div className="grid grid-cols-12 gap-4">
        {/* Répartition par actif (% barres) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Répartition par actif (%)</h3>
          <div className="space-y-3">
            {[
              { actif: 'XAUUSD', pct: 68, color: '#f59e0b' },
              { actif: 'EURUSD', pct: 18, color: '#3b82f6' },
              { actif: 'GBPUSD', pct: 8,  color: '#a855f7' },
              { actif: 'USDJPY', pct: 6,  color: '#06b6d4' },
            ].map(item => (
              <div key={item.actif}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1.5 font-semibold text-white"><AssetIcon asset={item.actif} />{item.actif}</span>
                  <span className="text-slate-400">{item.pct}%</span>
                </div>
                <ProgressBar value={item.pct} color={item.color} />
              </div>
            ))}
          </div>
          {/* Paires les plus tradées (barres horizontales) */}
          <div className="mt-4 border-t border-slate-800/60 pt-3">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Graphique paires (nombre)</h4>
            {[
              { actif: 'XAUUSD', nb: 15, pct: 37.5, color: '#f59e0b' },
              { actif: 'EURUSD', nb: 10, pct: 25.0, color: '#3b82f6' },
              { actif: 'GBPUSD', nb: 7,  pct: 17.5, color: '#a855f7' },
              { actif: 'USDJPY', nb: 5,  pct: 12.5, color: '#06b6d4' },
              { actif: 'Autres', nb: 3,  pct: 7.5,  color: '#64748b' },
            ].map(item => (
              <div key={item.actif} className="flex items-center gap-2 mb-1.5 text-xs">
                <span className="text-slate-300 w-14 shrink-0">{item.actif}</span>
                <div className="flex-1 bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${item.pct}%`, background: item.color }} />
                </div>
                <span className="text-slate-400 w-16 text-right">{item.pct}% ({item.nb})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Analyse interactive par dimension */}
        <div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <div className="mb-3">
            <h3 className="text-xs font-bold text-white">Analyse des actifs</h3>
            <div aria-label="Choisir le regroupement des actifs" className="mt-2 flex gap-1 overflow-x-auto scrollbar-none text-[10px]">
              {assetAnalysisTabs.map(({ id, label }) => (
                <button
                  key={id}
                  aria-pressed={assetView === id}
                  onClick={() => setAssetView(id)}
                  className={`shrink-0 rounded-lg px-2 py-1 font-semibold transition ${
                    assetView === id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {assetView === 'par-mois' && (
            <div className="mb-3 flex flex-wrap items-end gap-2 text-[10px]">
              <label className="grid gap-1 text-slate-400">
                Du jour
                <input
                  aria-label="Jour de début"
                  className="h-7 w-16 rounded-md border border-slate-700 bg-slate-900 px-2 text-white outline-none focus:border-blue-500"
                  max="31"
                  min="2"
                  onChange={event => setMonthDayStart(event.target.value)}
                  type="number"
                  value={monthDayStart}
                />
              </label>
              <label className="grid gap-1 text-slate-400">
                Au jour
                <input
                  aria-label="Jour de fin"
                  className="h-7 w-16 rounded-md border border-slate-700 bg-slate-900 px-2 text-white outline-none focus:border-blue-500"
                  max="31"
                  min="2"
                  onChange={event => setMonthDayEnd(event.target.value)}
                  type="number"
                  value={monthDayEnd}
                />
              </label>
              <div aria-label="Mois à analyser" className="flex gap-1">
                {([
                  { id: 'Tous', label: 'Tous' },
                  { id: 'sept.', label: 'Sept.' },
                  { id: 'oct.', label: 'Oct.' },
                ] as const).map(month => (
                  <button
                    key={month.id}
                    aria-pressed={monthFilter === month.id}
                    className={`h-7 rounded-md px-2 font-semibold ${
                      monthFilter === month.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    onClick={() => setMonthFilter(month.id)}
                  >
                    {month.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {assetAnalysisRows.length > 0 ? (
            <div className="technical-analysis-table-scroll">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800/80 text-slate-400">
                    <th className="pb-2 font-medium">{assetAnalysisCategoryLabel[assetView]}</th>
                    {hasTradeCounts && <th className="pb-2 font-medium">{assetView === 'par-side' ? 'Signaux' : 'Trades'}</th>}
                    {hasWinRates && <th className="pb-2 font-medium">Winrate</th>}
                    {hasPnL && <th className="pb-2 text-right font-medium">{assetView === 'par-mois' ? 'P&L cumulé' : 'P&L total'}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40 text-slate-300">
                  {assetAnalysisRows.map(row => (
                    <tr key={row.category}>
                      <td className="py-2 font-semibold text-white">
                        {assetView === 'par-actif'
                          ? <span className="inline-flex items-center gap-1.5"><AssetIcon asset={row.category} />{row.category}</span>
                          : row.category}
                      </td>
                      {hasTradeCounts && <td className="py-2">{row.trades}</td>}
                      {hasWinRates && (
                        <td className={`py-2 font-bold ${
                          row.winrate !== undefined && row.winrate >= 60
                            ? 'text-emerald-400'
                            : row.winrate !== undefined && row.winrate >= 50
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }`}>
                          {row.winrate !== undefined ? `${row.winrate}%` : '—'}
                        </td>
                      )}
                      {hasPnL && (
                        <td className={`py-2 text-right font-semibold ${
                          row.pnl !== undefined && row.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {row.pnl !== undefined
                            ? `${row.pnl >= 0 ? '+' : '−'}$${Math.abs(row.pnl).toFixed(2)}`
                            : '—'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p aria-live="polite" className="py-4 text-center text-xs text-slate-400">
              {assetView === 'par-lot'
                ? 'Aucune donnée de taille de lot disponible dans cette analyse.'
                : validDayRange
                  ? 'Aucune donnée pour cette plage de dates.'
                  : 'Choisissez une plage de jours valide entre 2 et 31.'}
            </p>
          )}
        </div>

        {/* Meilleurs & pires performances */}
        <div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Meilleurs & pires performances</h3>
          <div className="mb-3">
            <div className="text-[10px] font-bold text-emerald-400 uppercase mb-2 flex items-center gap-1"><TrendingUp size={10} /> Plus rentables</div>
            {bestAssets.map(a => (
              <div key={a.actif} className="flex justify-between text-xs py-1">
                <span className="text-slate-300 flex items-center gap-1"><AssetIcon asset={a.actif} />{a.actif}</span>
                <span className="font-semibold text-emerald-400">{a.pnl}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-800/60 pt-3">
            <div className="text-[10px] font-bold text-rose-400 uppercase mb-2 flex items-center gap-1"><TrendingDown size={10} /> Moins rentables</div>
            {worstAssets.map(a => (
              <div key={a.actif} className="flex justify-between text-xs py-1">
                <span className="text-slate-300 flex items-center gap-1"><AssetIcon asset={a.actif} />{a.actif}</span>
                <span className="font-semibold text-rose-400">{a.pnl}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 4 — SESSIONS & TIMEFRAMES
      ══════════════════════════════════════════════ */}
      <SectionTitle id="sec-sessions">Sessions · Timeframes · Horaires</SectionTitle>

      <div className="grid grid-cols-12 gap-4">
        {/* Répartition par session (donut/barres) */}
        <div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Répartition par session</h3>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ s: 'London', v: 68 }, { s: 'New York', v: 24 }, { s: 'Asie', v: 8 }]} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="s" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip contentStyle={tooltipStyle} formatter={v => [`${v}%`, '']} />
                <Bar dataKey="v" radius={[4, 4, 0, 0]}>
                  <Cell fill="#f59e0b" /><Cell fill="#a855f7" /><Cell fill="#06b6d4" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-xs space-y-1 mt-2 border-t border-slate-800/60 pt-2">
            <div className="flex justify-between"><span className="flex items-center gap-1.5 text-slate-300"><span className="w-2 h-2 bg-amber-400 rounded-full inline-block" />London</span><span className="text-white font-semibold">68% · 17 trades</span></div>
            <div className="flex justify-between"><span className="flex items-center gap-1.5 text-slate-300"><span className="w-2 h-2 bg-purple-500 rounded-full inline-block" />New York</span><span className="text-white font-semibold">24% · 6 trades</span></div>
            <div className="flex justify-between"><span className="flex items-center gap-1.5 text-slate-300"><span className="w-2 h-2 bg-cyan-400 rounded-full inline-block" />Asie</span><span className="text-white font-semibold">8% · 2 trades</span></div>
          </div>
        </div>

        {/* Analyse par session (détail) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-white">Analyse par session</h3>
            <div className="flex gap-1 text-[10px]">
              {(['London', 'New York', 'Asie', 'Autres'] as const).map(s => (
                <button key={s} onClick={() => setSessionTab(s)}
                  className={`px-2 py-0.5 rounded font-semibold transition ${sessionTab === s ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>{s}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-2 text-xs">
            <div className="bg-slate-900/60 rounded-xl p-3">
              <div className="text-slate-400 mb-1">Winrate</div>
              <div className="text-xl font-bold text-emerald-400">{curSession.winrate}%</div>
            </div>
            <div className="bg-slate-900/60 rounded-xl p-3">
              <div className="text-slate-400 mb-1">P&L total</div>
              <div className={`text-lg font-bold ${curSession.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{curSession.pnl >= 0 ? '+' : ''}${curSession.pnl.toFixed(2)}</div>
            </div>
            <div className="bg-slate-900/60 rounded-xl p-3">
              <div className="text-slate-400 mb-1">Ratio Gain/Perte</div>
              <div className="text-lg font-bold text-blue-400">{curSession.ratio}</div>
            </div>
            <div className="bg-slate-900/60 rounded-xl p-3">
              <div className="text-slate-400 mb-1">Drawdown session</div>
              <div className="text-lg font-bold text-rose-400">{curSession.drawdown}%</div>
            </div>
          </div>
          <div className="text-[10px] text-slate-400 mt-3 flex justify-between border-t border-slate-800/60 pt-2">
            <span>Meilleure session : <strong className="text-white">London</strong></span>
            <span>Pire session : <strong className="text-rose-400">Asie</strong></span>
          </div>
        </div>

        {/* Performance par session (barres nb trades) */}
        <div className="col-span-2 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Nb trades/session</h3>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionBarData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <XAxis dataKey="session" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="trades" radius={[4, 4, 0, 0]}>
                  <Cell fill="#06b6d4" /><Cell fill="#f59e0b" /><Cell fill="#a855f7" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[10px] text-slate-400 mt-2 text-center">Asie 12% · Londres 34% · N.York 54%</div>
        </div>

        {/* Meilleurs horaires */}
        <div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Meilleurs horaires de trading</h3>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ s: 'London\n08-11h', v: 68 }, { s: 'New York\n13-16h', v: 52 }, { s: 'Asie\n01-07h', v: 34 }]} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <XAxis dataKey="s" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 80]} />
                <Tooltip contentStyle={tooltipStyle} formatter={v => [`${v}%`, 'Winrate']} />
                <Bar dataKey="v" radius={[4, 4, 0, 0]}>
                  <Cell fill="#10b981" /><Cell fill="#06b6d4" /><Cell fill="#a855f7" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[10px] text-slate-400 mt-2 text-center">London 68% · New York 52% · Asie 34%</div>
        </div>
      </div>

      {/* Analyse par timeframe + Multi-timeframe */}
      <div className="grid grid-cols-12 gap-4">
        {/* Winrate par timeframe */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Analyse par Timeframe</h3>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeframePerformance} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="timeframe" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 80]} />
                <Tooltip contentStyle={tooltipStyle} formatter={v => [`${v}%`, 'Winrate']} />
                <Bar dataKey="winrate" radius={[3, 3, 0, 0]}>
                  {timeframePerformance.map(e => <Cell key={e.timeframe} fill={e.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[10px] text-slate-400 mt-2 flex justify-between border-t border-slate-800/60 pt-2">
            <span>Timeframe dominant : <strong className="text-white">H1 (74%)</strong></span>
            <span>Pire : <strong className="text-rose-400">D1 (42%)</strong></span>
          </div>
          <div className="mt-2 text-[10px] text-slate-400">
            M1 68% · M5 62% · M15 58% · H1 <span className="text-emerald-400 font-bold">74%</span> · H4 48% · D1 42%
          </div>
        </div>

        {/* Analyse multi-timeframe (tableau signal) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Analyse multi-timeframe</h3>
          <div className="technical-analysis-table-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800/60">
                <th className="pb-2 font-medium text-left">TF</th>
                <th className="pb-2 font-medium">Tendance</th>
                <th className="pb-2 font-medium">Force</th>
                <th className="pb-2 font-medium text-right">Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {multiTimeframe.map(r => (
                <tr key={r.tf}>
                  <td className="py-1.5 font-bold text-white">{r.tf}</td>
                  <td className="py-1.5 text-center">
                    <span className={`font-semibold ${r.tendance === 'Haussière' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {r.tendance === 'Haussière' ? '↑' : '→'} {r.tendance}
                    </span>
                  </td>
                  <td className="py-1.5 text-center">
                    <div className="flex items-center gap-1">
                      <div className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${r.force}%`, background: r.color }} /></div>
                      <span className="text-slate-300 text-[10px] w-6">{r.force}%</span>
                    </div>
                  </td>
                  <td className="py-1.5 text-right">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${r.signal === 'Achat' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'}`}>{r.signal}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        {/* Performance par jour de la semaine */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Performance par jour de la semaine</h3>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayPerformance} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 80]} />
                <Tooltip contentStyle={tooltipStyle} formatter={v => [`${v}%`, 'Winrate']} />
                <Bar dataKey="winrate" radius={[3, 3, 0, 0]}>
                  {weekdayPerformance.map(e => <Cell key={e.day} fill={e.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[10px] text-slate-400 mt-2 flex justify-between border-t border-slate-800/60 pt-2">
            <span>Meilleur jour : <strong className="text-emerald-400">Mercredi (67%)</strong></span>
            <span>Pire : <strong className="text-rose-400">Vendredi (55%)</strong></span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Lun 58% · Mar 62% · Mer <span className="text-emerald-400 font-bold">67%</span> · Jeu 60% · Ven 55%</div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 5 — SETUPS & PATTERNS
      ══════════════════════════════════════════════ */}
      <SectionTitle id="sec-setups">Setups & Patterns — Analyse complète</SectionTitle>

      <div className="grid grid-cols-12 gap-4">
        {/* Tableau setups complet */}
        <div className="col-span-7 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Analyse détaillée des Setups (R/R moyen + technique)</h3>
          <div className="technical-analysis-table-scroll">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800/80">
                <th className="pb-2 font-medium">Setup</th>
                <th className="pb-2 font-medium">Nb</th>
                <th className="pb-2 font-medium">Winrate</th>
                <th className="pb-2 font-medium">R/R moy</th>
                <th className="pb-2 font-medium text-right">P&L total</th>
                <th className="pb-2 font-medium text-right">Qualité</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-slate-300">
              {setupsData.map(s => (
                <tr key={s.setup}>
                  <td className="py-2 font-semibold text-white">
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: s.color }} />{s.setup}</div>
                  </td>
                  <td className="py-2">{s.trades}</td>
                  <td className={`py-2 font-bold ${s.winrate >= 65 ? 'text-emerald-400' : s.winrate >= 55 ? 'text-amber-400' : 'text-rose-400'}`}>{s.winrate}%</td>
                  <td className="py-2 text-blue-300">{s.rr}</td>
                  <td className={`py-2 text-right font-semibold ${s.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>+${s.pnl.toFixed(2)}</td>
                  <td className="py-2 text-right">
                    <div className="flex items-center gap-1 justify-end">
                      <div className="w-12 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${s.qualite}%`, background: s.color }} />
                      </div>
                      <span className="text-slate-400 text-[10px]">{s.qualite}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        {/* Graphiques setups */}
        <div className="col-span-5 flex flex-col gap-4">
          {/* Donut répartition setups */}
          <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex gap-4 items-center">
            <div className="relative h-28 w-28 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={setupPieData} dataKey="value" innerRadius={28} outerRadius={44} paddingAngle={3}>
                    {setupPieData.map(e => <Cell key={e.name} fill={e.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-sm font-bold text-white">40</div>
                <div className="text-[9px] text-slate-400">Trades</div>
              </div>
            </div>
            <div className="flex-1">
              <h4 className="text-xs font-bold text-white mb-2">Répartition des setups</h4>
              {setupPieData.map(e => (
                <div key={e.name} className="flex justify-between text-[10px] py-0.5">
                  <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: e.color }} />{e.name}</span>
                  <span className="font-semibold text-white">{e.value}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Qualité des zones techniques */}
          <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex-1">
            <h4 className="text-xs font-bold text-white mb-3">Qualité des zones techniques</h4>
            {[
              { name: 'Order Block', pct: 72, color: '#06b6d4' },
              { name: 'FVG',         pct: 65, color: '#10b981' },
              { name: 'Support/Résistance', pct: 58, color: '#3b82f6' },
              { name: 'Liquidité (Sweep)', pct: 49, color: '#a855f7' },
              { name: 'Trendline',   pct: 43, color: '#f59e0b' },
            ].map(item => (
              <div key={item.name} className="mb-2">
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-slate-300">{item.name}</span>
                  <span className="text-white font-semibold">{item.pct}%</span>
                </div>
                <ProgressBar value={item.pct} color={item.color} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 6 — INDICATEURS TECHNIQUES
      ══════════════════════════════════════════════ */}
      <SectionTitle id="sec-indicators">Indicateurs Techniques — Analyse complète</SectionTitle>

      <div className="grid grid-cols-12 gap-4">
        {/* Historique trades par indicateur (Top 8) */}
        <div className="col-span-7 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Historique des trades par indicateur (Top 8)</h3>
          <div className="technical-analysis-table-scroll">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800/80">
                <th className="pb-2 font-medium">Indicateur</th>
                <th className="pb-2 font-medium">Trades</th>
                <th className="pb-2 font-medium">% Réussite</th>
                <th className="pb-2 font-medium text-right">P&L total</th>
                <th className="pb-2 font-medium text-right">G. moy</th>
                <th className="pb-2 font-medium text-right">P. moy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-slate-300">
              {indicatorHistory.map(ind => (
                <tr key={ind.indicateur}>
                  <td className="py-2 font-semibold text-white">{ind.indicateur}</td>
                  <td className="py-2">{ind.trades}</td>
                  <td className={`py-2 font-bold ${ind.pct >= 65 ? 'text-emerald-400' : ind.pct >= 55 ? 'text-amber-400' : 'text-rose-400'}`}>{ind.pct}%</td>
                  <td className="py-2 text-right font-semibold text-emerald-400">+${ind.pnl.toFixed(2)}</td>
                  <td className="py-2 text-right text-emerald-400">+${ind.gainMoy.toFixed(2)}</td>
                  <td className="py-2 text-right text-rose-400">${ind.perteMoy.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        {/* Performance indicateurs (barres) + meilleur par indicateur */}
        <div className="col-span-5 flex flex-col gap-4">
          <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
            <h3 className="text-xs font-bold text-white mb-3">Performance par indicateur (% gain)</h3>
            {indicatorHistory.map(ind => (
              <div key={ind.indicateur} className="mb-2">
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-slate-300">{ind.indicateur}</span>
                  <span className="text-emerald-400 font-bold">+{ind.perf}%</span>
                </div>
                <ProgressBar value={ind.perf} max={22} color={`hsl(${150 - ind.perf * 5}, 70%, 50%)`} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Indicateurs techniques — taux de réussite & utilisation */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Analyse des indicateurs techniques (taux de réussite & utilisation)</h3>
          <div className="technical-analysis-table-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800/60">
                <th className="pb-2 font-medium text-left">Indicateur</th>
                <th className="pb-2 font-medium">Taux réussite</th>
                <th className="pb-2 font-medium text-right">Utilisation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {indicatorsTechnical.map(ind => (
                <tr key={ind.name}>
                  <td className="py-2 text-slate-300 font-medium">{ind.name}</td>
                  <td className="py-2">
                    <div className="flex items-center gap-1.5">
                      <ProgressBar value={ind.tauxReussite} color="#10b981" />
                      <span className="text-emerald-400 font-bold w-8 text-right text-[10px]">{ind.tauxReussite}%</span>
                    </div>
                  </td>
                  <td className="py-2 text-right">
                    <div className="flex items-center gap-1 justify-end">
                      <div className="w-12 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-blue-500" style={{ width: `${ind.utilisation}%` }} />
                      </div>
                      <span className="text-blue-400 font-bold text-[10px]">{ind.utilisation}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        {/* Indicateurs clés (4 donuts) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Indicateurs techniques clés</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: 'EMA', sub: '(8/21)', value: 68, color: '#10b981' },
              { name: 'RSI', sub: '(14)',   value: 55, color: '#3b82f6' },
              { name: 'MACD', sub: '(cross)', value: 48, color: '#a855f7' },
              { name: 'Bollinger', sub: 'Bands', value: 42, color: '#f59e0b' },
            ].map(ind => (
              <div key={ind.name} className="flex flex-col items-center">
                <div className="relative h-14 w-14">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={[{ value: ind.value }, { value: 100 - ind.value }]} dataKey="value" innerRadius={18} outerRadius={26} startAngle={90} endAngle={-270} paddingAngle={2}>
                        <Cell fill={ind.color} /><Cell fill="#1e293b" />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[11px] font-bold text-white">{ind.value}%</span>
                  </div>
                </div>
                <div className="text-[10px] font-bold text-white mt-0.5">{ind.name}</div>
                <div className="text-[9px] text-slate-400">{ind.sub}</div>
              </div>
            ))}
          </div>
          {/* Répartition des signaux */}
          <div className="mt-3 border-t border-slate-800/60 pt-3">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Répartition des signaux</h4>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              {[
                { label: 'Tendance', items: [{ name: 'Bullish', pct: 60, color: '#10b981' }, { name: 'Bearish', pct: 40, color: '#f43f5e' }] },
                { label: 'Momentum', items: [{ name: 'Haussier', pct: 58, color: '#3b82f6' }, { name: 'Baissier', pct: 42, color: '#f43f5e' }] },
                { label: 'Volatilité', items: [{ name: 'Élevée', pct: 35, color: '#a855f7' }, { name: 'Modérée', pct: 65, color: '#64748b' }] },
                { label: 'Volume', items: [{ name: 'Augm.', pct: 52, color: '#10b981' }, { name: 'Dimin.', pct: 48, color: '#f43f5e' }] },
              ].map(group => (
                <div key={group.label} className="bg-slate-900/50 p-2 rounded-xl">
                  <div className="text-slate-500 font-semibold mb-1">{group.label}</div>
                  {group.items.map(item => (
                    <div key={item.name} className="flex justify-between" style={{ color: item.color }}><span>{item.name}</span><span>{item.pct}%</span></div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Répartition des stratégies + types d'entrées */}
        <div className="col-span-3 flex flex-col gap-4">
          <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex-1">
            <h3 className="text-xs font-bold text-white mb-2">Répartition des stratégies (100 trades)</h3>
            <div className="relative h-24">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={strategyDistribution} dataKey="value" innerRadius={26} outerRadius={40} paddingAngle={2}>
                    {strategyDistribution.map(e => <Cell key={e.name} fill={e.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-sm font-bold text-white">100</div>
              </div>
            </div>
            {strategyDistribution.map(e => (
              <div key={e.name} className="flex justify-between text-[10px] py-0.5">
                <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: e.color }} />{e.name}</span>
                <span className="font-semibold text-white">{e.value}%</span>
              </div>
            ))}
          </div>

          <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex-1">
            <h3 className="text-xs font-bold text-white mb-2">Types d'entrées (40 trades)</h3>
            <div className="relative h-20">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={entryTypeData} dataKey="value" innerRadius={22} outerRadius={34} paddingAngle={2}>
                    {entryTypeData.map(e => <Cell key={e.name} fill={e.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-sm font-bold text-white">40</div>
              </div>
            </div>
            {entryTypeData.map(e => (
              <div key={e.name} className="flex justify-between text-[10px] py-0.5">
                <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: e.color }} />{e.name}</span>
                <span className="font-semibold text-white">{e.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 7 — GESTION DU RISQUE
      ══════════════════════════════════════════════ */}
      <SectionTitle id="sec-risk">Gestion du risque — Analyse complète</SectionTitle>

      <div className="grid grid-cols-12 gap-3">
        {/* Analyse des pourcentages (5 donuts) */}
        <div className="col-span-7 bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-2">Analyse des pourcentages</h3>
          <div className="grid grid-cols-5 gap-2">
            {[
              { label: 'Trades\npayants',    value: 62.5, detail: '25/40', color: '#10b981' },
              { label: 'Trades\nperdants',   value: 37.5, detail: '15/40', color: '#f43f5e' },
              { label: 'Trades\navec FVG',   value: 70,   detail: '28/40', color: '#06b6d4' },
              { label: 'Trades\navec OB',    value: 55,   detail: '22/40', color: '#3b82f6' },
              { label: 'Trades\navec BOS',   value: 45,   detail: '18/40', color: '#a855f7' },
            ].map(item => (
              <div key={item.label} className="flex flex-col items-center">
                <div className="relative h-16 w-16">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={[{ value: item.value }, { value: 100 - item.value }]} dataKey="value" innerRadius={22} outerRadius={30} startAngle={90} endAngle={-270} paddingAngle={2}>
                        <Cell fill={item.color} /><Cell fill="#1e293b" />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <div className="text-[11px] font-bold text-white">{item.value}%</div>
                  </div>
                </div>
                <div className="text-[9px] text-slate-400 text-center mt-1 leading-tight whitespace-pre-line">{item.label}</div>
                <div className="text-[10px] font-semibold text-white">{item.detail}</div>
              </div>
            ))}
          </div>

          {/* P&L par type de trade */}
          <div className="mt-3 border-t border-slate-800/60 pt-3">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-2">P&L par type de trade · Total +$1,248.50</h4>
            <div className="flex items-center gap-3">
              <div className="relative h-20 w-20 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pnlByTradeType} dataKey="value" innerRadius={22} outerRadius={34} paddingAngle={2}>
                      {pnlByTradeType.map(e => <Cell key={e.name} fill={e.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 grid grid-cols-2 gap-1">
                {pnlByTradeType.map(e => (
                  <div key={e.name} className="flex justify-between text-[10px]">
                    <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: e.color }} />{e.name}</span>
                    <span className="font-semibold text-white">{e.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Corrélation des actifs + R/R distribution */}
        <div className="col-span-5 flex flex-col gap-3">
          {/* Corrélation */}
          <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg flex-1" id="sec-graphiques">
            <h3 className="text-xs font-bold text-white mb-2">Matrice de corrélation des actifs</h3>
            <div className="grid grid-cols-5 gap-1 text-center text-[10px]">
              <div className="text-slate-500" />
              {['XAU', 'EUR', 'GBP', 'USD'].map(h => <div key={h} className="text-slate-400 font-semibold">{h}</div>)}

              <div className="text-slate-400 font-semibold text-left">XAU</div>
              <div className="bg-emerald-500/40 text-emerald-300 py-1.5 rounded font-bold">1.00</div>
              <div className="bg-emerald-500/20 text-emerald-300 py-1.5 rounded">0.68</div>
              <div className="bg-emerald-500/10 text-emerald-300 py-1.5 rounded">0.52</div>
              <div className="bg-rose-500/30 text-rose-300 py-1.5 rounded">-0.34</div>

              <div className="text-slate-400 font-semibold text-left">EUR</div>
              <div className="bg-emerald-500/20 text-emerald-300 py-1.5 rounded">0.68</div>
              <div className="bg-emerald-500/40 text-emerald-300 py-1.5 rounded font-bold">1.00</div>
              <div className="bg-emerald-500/30 text-emerald-300 py-1.5 rounded">0.71</div>
              <div className="bg-rose-500/20 text-rose-300 py-1.5 rounded">-0.22</div>

              <div className="text-slate-400 font-semibold text-left">GBP</div>
              <div className="bg-emerald-500/10 text-emerald-300 py-1.5 rounded">0.52</div>
              <div className="bg-emerald-500/30 text-emerald-300 py-1.5 rounded">0.71</div>
              <div className="bg-emerald-500/40 text-emerald-300 py-1.5 rounded font-bold">1.00</div>
              <div className="bg-rose-500/15 text-rose-300 py-1.5 rounded">-0.18</div>

              <div className="text-slate-400 font-semibold text-left">USD</div>
              <div className="bg-rose-500/30 text-rose-300 py-1.5 rounded">-0.34</div>
              <div className="bg-rose-500/20 text-rose-300 py-1.5 rounded">-0.22</div>
              <div className="bg-rose-500/15 text-rose-300 py-1.5 rounded">-0.18</div>
              <div className="bg-emerald-500/40 text-emerald-300 py-1.5 rounded font-bold">1.00</div>
            </div>
            <p className="text-[10px] text-slate-500 pt-2 border-t border-slate-800/60 mt-2">
              Forte corrélation EURUSD ↔ GBPUSD (0.71). La corrélation la plus forte est entre EURUSD et GBPUSD (0.71). Drawdown max reste sous contrôle (8.7%).
            </p>
          </div>

          {/* Distribution R/R + Tendance */}
          <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg">
            <h3 className="text-xs font-bold text-white mb-2">Ratio Risk/Reward — Distribution</h3>
            <div className="space-y-1.5">
              {rrDistribution.map(r => (
                <div key={r.range} className="flex items-center gap-2 text-[10px]">
                  <span className="text-slate-300 w-14">{r.range}</span>
                  <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${r.pct}%` }} />
                  </div>
                  <span className="text-white font-semibold w-6 text-right">{r.pct}%</span>
                </div>
              ))}
            </div>
            {/* Tendance générale */}
            <div className="mt-3 border-t border-slate-800/60 pt-3">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Tendance générale</h4>
              {[
                { name: 'Haussière', pct: 50, color: '#10b981' },
                { name: 'Baissière', pct: 30, color: '#f43f5e' },
                { name: 'Neutre',    pct: 20, color: '#64748b' },
              ].map(t => (
                <div key={t.name} className="flex items-center gap-2 text-[10px] mb-1">
                  <span className="text-slate-300 w-16">{t.name}</span>
                  <div className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${t.pct}%`, background: t.color }} />
                  </div>
                  <span className="font-semibold w-6 text-right" style={{ color: t.color }}>{t.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 8 — CHRONOLOGIE & GRAPHIQUES AVANCÉS
      ══════════════════════════════════════════════ */}
      <SectionTitle>Chronologie des trades & Répartition P&L</SectionTitle>

      <div className="grid grid-cols-12 gap-4">
        {/* Chronologie */}
        <div className="col-span-6 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Chronologie des trades (récents)</h3>
          <div className="technical-analysis-table-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800/60">
                <th className="pb-2 font-medium text-left">Date / Heure</th>
                <th className="pb-2 font-medium">Actif</th>
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 font-medium">R/R</th>
                <th className="pb-2 font-medium text-right">P&L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {chronologieTrades.map((t, i) => (
                <tr key={i}>
                  <td className="py-2 text-slate-400">{t.date}</td>
                  <td className="py-2 font-semibold text-white text-center">{t.actif}</td>
                  <td className="py-2 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${t.type === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>{t.type}</span>
                  </td>
                  <td className="py-2 text-center text-blue-300">{t.rr}</td>
                  <td className={`py-2 text-right font-semibold ${t.pnl.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'}`}>{t.pnl}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        {/* Répartition P&L (Profit/Perte) */}
        <div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3">Répartition du P&L</h3>
          <div className="relative h-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[{ name: 'Profit', value: 74 }, { name: 'Perte', value: 26 }]} dataKey="value" innerRadius={32} outerRadius={48} paddingAngle={4}>
                  <Cell fill="#10b981" /><Cell fill="#f43f5e" />
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="text-lg font-bold text-emerald-400">74%</div>
            </div>
          </div>
          <div className="text-xs mt-2 space-y-1">
            <div className="flex justify-between"><span className="text-emerald-400">● Profit</span><span className="font-semibold text-white">74% (+$1,248.50)</span></div>
            <div className="flex justify-between"><span className="text-rose-400">● Perte</span><span className="font-semibold text-white">26% (-$482.60)</span></div>
          </div>
        </div>

        {/* Insights techniques */}
        <div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3 flex items-center gap-1.5"><Lightbulb size={12} className="text-amber-400" />Insights techniques</h3>
          <div className="space-y-2 text-[10px]">
            {[
              'Les setups OB sont les plus rentables (R/R 2.35).',
              'Meilleure performance sur la session de New York (54%).',
              'Le mercredi et le vendredi sont les jours les plus profitables.',
              'La corrélation la plus forte est entre EURUSD et GBPUSD (0.71).',
              'Le drawdown max reste sous contrôle (8.7%).',
            ].map((insight, i) => (
              <div key={i} className="flex items-start gap-1.5 text-slate-300">
                <CheckCircle size={10} className="text-emerald-400 mt-0.5 shrink-0" />
                {insight}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          SECTION 9 — PRINCIPALES LEÇONS TECHNIQUES
      ══════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 gap-4">
        {/* Principales leçons */}
        <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2"><BookOpen size={14} className="text-blue-400" />Principales leçons techniques</h3>
          <div className="space-y-2 text-xs">
            {[
              { text: 'Privilégier les trades avec la tendance H1', ok: true },
              { text: 'Les OB + FVG donnent les meilleurs résultats', ok: true },
              { text: 'Éviter les trades en dehors de London & New York', ok: false },
              { text: 'Améliorer la gestion des pertes (SL trop serrés)', ok: false },
              { text: 'Confirmer les signaux sur plusieurs timeframes', ok: true },
            ].map((lesson, i) => (
              <div key={i} className="flex items-start gap-2 text-slate-300">
                {lesson.ok ? <CheckCircle size={12} className="text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle size={12} className="text-amber-400 shrink-0 mt-0.5" />}
                {lesson.text}
              </div>
            ))}
          </div>
        </div>

        {/* Citation + bannière insights IA */}
        <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider">
              <Lightbulb size={14} />Insights techniques générés par l'IA
            </div>
            <p className="text-xs text-slate-300">
              • Les setups <strong className="text-white">Order Block (OB)</strong> offrent les meilleures performances (<strong className="text-emerald-400">R/R 2.35</strong>).<br/>
              • Le FVG reste un excellent filtre pour éviter les faux signaux.<br/>
              • Le MACD confirme bien les tendances sur H1 et H4.<br/>
              • Les trades en session <strong className="text-white">London</strong> sont les plus rentables.
            </p>
          </div>
          <div className="mt-3 italic text-xs text-slate-400 border-t border-blue-500/20 pt-3">
            « La discipline technique transforme les probabilités en résultats. »
          </div>
          <div className="flex justify-between items-center mt-3">
            <span className="text-[10px] text-slate-500">Les signaux EMA (8/21) ont montré la meilleure régularité sur la période.</span>
            <button className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow transition shrink-0 ml-3">
              Voir le rapport détaillé →
            </button>
          </div>
        </div>
      </div>

      <SectionTitle id="sec-strategy-comparison">Comparaison des stratégies</SectionTitle>
      <section
        aria-labelledby="strategy-comparison-title"
        className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg"
      >
        <h3 id="strategy-comparison-title" className="sr-only">Comparaison des stratégies</h3>
        <p className="mb-3 text-[11px] text-slate-400">
          Statistiques calculées sur les trades clôturés avec une stratégie renseignée.
        </p>
        {tradesLoading ? (
          <p aria-live="polite" className="py-4 text-center text-xs text-slate-400">
            Chargement des performances par stratégie…
          </p>
        ) : tradesError ? (
          <p role="alert" className="py-4 text-center text-xs text-rose-400">
            Impossible de charger les performances : {tradesError}
          </p>
        ) : strategyComparisonRows.length > 0 ? (
          <div className="technical-analysis-table-scroll">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800/80 text-slate-400">
                  <th scope="col" className="pb-2 font-medium">Stratégie</th>
                  <th scope="col" className="pb-2 text-right font-medium">Nombre de trades</th>
                  <th scope="col" className="pb-2 text-right font-medium">Win rate</th>
                  <th scope="col" className="pb-2 text-right font-medium">Profit Factor</th>
                  <th scope="col" className="pb-2 text-right font-medium">R/R moyen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-300">
                {strategyComparisonRows.map(row => (
                  <tr key={row.strategy}>
                    <th scope="row" className="py-2.5 text-left font-semibold text-white">{row.strategy}</th>
                    <td className="py-2.5 text-right tabular-nums">{row.trades}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-cyan-300">{row.winRate.toFixed(1)}%</td>
                    <td className="py-2.5 text-right tabular-nums">
                      {row.profitFactor === null
                        ? '—'
                        : Number.isFinite(row.profitFactor) ? row.profitFactor.toFixed(2) : '∞'}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {row.averageRiskReward === null ? '—' : `${row.averageRiskReward.toFixed(2)}:1`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p aria-live="polite" className="py-4 text-center text-xs text-slate-400">
            Aucun trade clôturé avec une stratégie renseignée.
          </p>
        )}
      </section>

    </div>
  );
}
