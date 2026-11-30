import { motion, useReducedMotion } from 'framer-motion';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AssetIllustration } from '../components/AssetIllustration';
import { getIntlLocale } from '../i18n';

const capitalHistory = [
  { date: '2026-09-01', balance: 4120, equity: 4080 },
  { date: '2026-09-08', balance: 4380, equity: 4325 },
  { date: '2026-09-15', balance: 4260, equity: 4310 },
  { date: '2026-09-22', balance: 4710, equity: 4630 },
  { date: '2026-09-29', balance: 4890, equity: 4860 },
  { date: '2026-10-06', balance: 5120, equity: 5055 },
  { date: '2026-10-13', balance: 4980, equity: 5010 },
  { date: '2026-10-20', balance: 5480, equity: 5380 },
  { date: '2026-10-27', balance: 5230, equity: 5195 },
];
type DashboardFilters = { selectedDate: string; selectedAsset: string };
const assetSymbols = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY'];

const chartTooltipStyle = {
  backgroundColor: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--chart-tooltip-border)',
  borderRadius: '8px',
  color: 'var(--chart-tooltip-text)',
  fontSize: '11px',
};

const tradeDistribution = [
  { name: 'Gagnants', value: 25, color: '#06b6d4' },
  { name: 'Perdants', value: 15, color: '#f43f5e' },
];

const assetDistribution = [
  { name: 'XAUUSD', value: 68, color: '#f59e0b' },
  { name: 'EURUSD', value: 18, color: '#3b82f6' },
  { name: 'GBPUSD', value: 8, color: '#ef4444' },
  { name: 'USDJPY', value: 6, color: '#a1a1aa' },
];
const pnlDistribution = [
  { name: 'Gains', value: 82.4, color: '#34d399' },
  { name: 'Pertes', value: 17.6, color: '#f43f5e' },
];

// Illustrative 100,000-path simulation using the dashboard's sample win rate and payoff ratio.
const ruinDrawdownScenarios = [
  { risk: '0,5%', drawdown20: 0 },
  { risk: '1%', drawdown20: 0 },
  { risk: '1,5%', drawdown20: 0.023 },
  { risk: '2%', drawdown20: 0.304 },
  { risk: '3%', drawdown20: 6.797 },
  { risk: '4%', drawdown20: 28.68 },
  { risk: '5%', drawdown20: 53.219 },
];

export default function DashboardPage() {
  const shouldReduceMotion = useReducedMotion();
  const { t, i18n } = useTranslation();
  const { selectedDate, selectedAsset } = useOutletContext<DashboardFilters>();
  const visibleCapitalHistory = capitalHistory.filter((entry) => entry.date <= selectedDate);
  const firstVisibleBalance = visibleCapitalHistory[0]?.balance;
  const lastVisibleBalance = visibleCapitalHistory[visibleCapitalHistory.length - 1]?.balance;
  const capitalChangePercent = firstVisibleBalance && lastVisibleBalance !== undefined
    ? ((lastVisibleBalance - firstVisibleBalance) / firstVisibleBalance) * 100
    : null;
  const capitalIsDown = capitalChangePercent !== null && capitalChangePercent < 0;
  const capitalTrendColor = capitalIsDown ? '#f43f5e' : '#10b981';
  const visibleAssetDistribution = selectedAsset === 'ALL'
    ? assetDistribution
    : assetDistribution.filter((entry) => entry.name === selectedAsset);
  const selectedAssets = selectedAsset === 'ALL' ? assetSymbols : [selectedAsset];
  const formatChartDate = (date: string) => new Intl.DateTimeFormat(getIntlLocale(i18n.resolvedLanguage ?? 'fr'), {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`));
  return (
    <div className="legacy-dashboard-page min-h-full bg-[#070b14] text-slate-100 font-sans p-3 space-y-3 overflow-y-auto">

      {/* ================= ROW 1: METRIC CARDS (6 items) ================= */}
      <div className="legacy-dashboard-metrics grid grid-cols-6 gap-3">

        {/* Card 1: Solde actuel */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.000, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">{t('dashboard.currentBalance')}</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">$5,230.00</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12.4%</span>
              <span className="text-slate-500">{t('dashboard.previousPeriod')}</span>
            </div>
          </div>
        </motion.div>

        {/* Card 2: P&L Total */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.055, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">{t('dashboard.totalPnl')}</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-emerald-400">+$1,248.50</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12.4%</span>
              <span className="text-slate-500">{t('dashboard.previousPeriod')}</span>
            </div>
          </div>
        </motion.div>

        {/* Card 3: Taux de réussite */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.110, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">{t('dashboard.winRate')}</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xl font-bold tracking-tight text-white">62.5%</div>
              <div className="text-[11px] text-slate-400 mt-1">25/40 trades</div>
            </div>
            <div className="relative w-10 h-10 flex items-center justify-center">
              <svg className="w-10 h-10 transform -rotate-90">
                <circle cx="20" cy="20" r="16" stroke="#1e293b" strokeWidth="4" fill="transparent" />
                <circle cx="20" cy="20" r="16" stroke="#06b6d4" strokeWidth="4" fill="transparent" strokeDasharray="100" strokeDashoffset="37.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </motion.div>

        {/* Card 4: Profit factor */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.165, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">{t('dashboard.profitFactor')}</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-emerald-400">4.67</div>
            <div className="text-[11px] text-slate-400 mt-1">{t('dashboard.grossProfitLoss')}</div>
          </div>
        </motion.div>

        {/* Card 5: Ratio Risk/Reward */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.220, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">{t('dashboard.riskReward')}</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="text-xl font-bold tracking-tight text-white">1.83</div>
            <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md font-medium">{t('dashboard.moderate')}</span>
          </div>
        </motion.div>

        {/* Card 6: Taux de FOMO */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.275, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">{t('dashboard.fomoRate')}</span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">22%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▼ -14%</span>
              <span className="text-slate-500">{t('dashboard.previousPeriod')}</span>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ================= ROW 2: CHARTS & STATS (4 columns grid) ================= */}
      <div className="legacy-dashboard-wide-grid grid grid-cols-12 gap-3">

        {/* Évolution du capital (col-span-5) */}
        <motion.div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.330, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white tracking-wide">{t('dashboard.capitalEvolution')}</h3>
            <span className={`text-[11px] border px-2 py-0.5 rounded-md font-semibold ${
              capitalChangePercent === null
                ? 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                : capitalIsDown
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}>
              {capitalChangePercent === null
                ? '—'
                : `${capitalIsDown ? '▼' : '▲'} ${capitalChangePercent > 0 ? '+' : ''}${capitalChangePercent.toFixed(1)}%`}
            </span>
          </div>

          <div className="relative h-36 w-full mt-2">
            <div className="absolute inset-0 flex flex-col justify-between text-[10px] text-slate-500 pointer-events-none">
              <div className="border-b border-slate-800/60 pb-0.5">$6,000</div>
              <div className="border-b border-slate-800/60 pb-0.5">$5,500</div>
              <div className="border-b border-slate-800/60 pb-0.5">$5,000</div>
              <div className="border-b border-slate-800/60 pb-0.5">$4,500</div>
              <div className="border-b border-slate-800/60 pb-0.5">$4,000</div>
              <div className="pb-0.5">$3,500</div>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleCapitalHistory} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="capitalGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={capitalTrendColor} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={capitalTrendColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="date" hide />
                <YAxis domain={[3500, 6000]} hide />
                <Tooltip cursor={false} contentStyle={chartTooltipStyle} formatter={(value) => [`$${Number(value).toLocaleString()}`, '']} />
                {visibleCapitalHistory.length > 0 && <>
                  <Area type="monotone" data={visibleCapitalHistory} dataKey="balance" name={t('dashboard.balance')} stroke={capitalTrendColor} strokeWidth={2.5} fill="url(#capitalGradient)" activeDot={{ r: 3, fill: capitalTrendColor, stroke: capitalTrendColor }} />
                  <Area type="monotone" data={visibleCapitalHistory} dataKey="equity" name={t('dashboard.equity')} stroke="#06b6d4" strokeWidth={1.5} strokeDasharray="4 4" fill="none" activeDot={{ r: 3, fill: '#06b6d4', stroke: '#06b6d4' }} />
                </>}
              </AreaChart>
            </ResponsiveContainer>
            {visibleCapitalHistory.length === 0 && <div className="dashboard-chart-empty">{t('dashboard.noDataBeforeDate')}</div>}
          </div>

          <div className="flex justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/60">
            {visibleCapitalHistory.map((entry) => <span key={entry.date}>{formatChartDate(entry.date)}</span>)}
          </div>
        </motion.div>

        {/* Répartition des trades (col-span-3) */}
        <motion.div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.385, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">{t('dashboard.tradeDistribution')}</h3>
          <div className="relative h-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={tradeDistribution} dataKey="value" nameKey="name" innerRadius={42} outerRadius={58} paddingAngle={3}>
                  {tradeDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip cursor={false} contentStyle={chartTooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center text-center pointer-events-none">
              <div className="text-xl font-bold text-white">40</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">{t('dashboard.trades')}</div>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800/60 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-cyan-400"></span>
                <span className="text-slate-300">{t('dashboard.winners')}</span>
              </div>
              <span className="font-semibold text-white">25 (62.5%)</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                <span className="text-slate-300">{t('dashboard.losers')}</span>
              </div>
              <span className="font-semibold text-white">15 (37.5%)</span>
            </div>
          </div>
        </motion.div>

        {/* Meilleurs actifs (col-span-2) */}
        <motion.div className="col-span-2 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.440, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">{selectedAsset === 'ALL' ? t('dashboard.topAssets') : t('dashboard.selectedAsset', { asset: selectedAsset })}</h3>
          <div className="space-y-4 text-xs">
            {assetDistribution.filter((asset) => selectedAssets.includes(asset.name)).map((asset) => (
              <div key={asset.name}>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-white flex items-center gap-1.5"><AssetIllustration symbol={asset.name} />{asset.name}</span>
                  <span className="text-slate-400">{asset.value}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${asset.value}%`, backgroundColor: asset.color }}></div>
                </div>
              </div>
            ))}
          </div>
          <div></div>
        </motion.div>

        {/* Performance par session (col-span-2) */}
        <motion.div className="col-span-2 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.495, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">{t('dashboard.sessionPerformance')}</h3>
          <div className="h-32 border-b border-slate-800/60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ session: t('dashboard.asia'), winrate: 12 }, { session: t('dashboard.london'), winrate: 34 }, { session: t('dashboard.newYork'), winrate: 54 }]} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="session" tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 60]} />
                <Tooltip cursor={false} contentStyle={chartTooltipStyle} formatter={(value) => [`${value}%`, t('dashboard.winRate')]} />
                <Bar dataKey="winrate" radius={[5, 5, 0, 0]}>
                  <Cell fill="#38bdf8" />
                  <Cell fill="#f59e0b" />
                  <Cell fill="#a855f7" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 text-center text-[10px] text-slate-400 pt-3">
            <div>
              <div className="font-semibold text-white">{t('dashboard.asia')}</div>
              <div className="text-cyan-400 font-bold mt-0.5">12%</div>
            </div>
            <div>
              <div className="font-semibold text-white">{t('dashboard.london')}</div>
              <div className="text-amber-400 font-bold mt-0.5">34%</div>
            </div>
            <div>
              <div className="font-semibold text-white">{t('dashboard.newYork')}</div>
              <div className="text-purple-400 font-bold mt-0.5">54%</div>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ================= ROW 3: TABLE, STATS & MOTIVATION BANNER ================= */}
      <div className="legacy-dashboard-wide-grid grid grid-cols-12 gap-3">

        {/* Derniers trades ($) (col-span-5) */}
        <motion.div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">{t('dashboard.latestTrades')} ($)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800/80 pb-2">
                  <th className="pb-2.5 font-medium">{t('dashboard.dateTime')}</th>
                  <th className="pb-2.5 font-medium">{t('dashboard.pair')}</th>
                  <th className="pb-2.5 font-medium">{t('dashboard.direction')}</th>
                  <th className="pb-2.5 font-medium">{t('dashboard.result')}</th>
                  <th className="pb-2.5 font-medium">{t('dashboard.rr')}</th>
                  <th className="pb-2.5 font-medium text-right">
                    <Link className="text-cyan-400 hover:text-cyan-300" to="/trades">{t('dashboard.seeAll')} →</Link>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-300">
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">26 Sep 2025 14:23</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="EURUSD" />EURUSD</span></td>
                  <td className="py-2.5"><span className="text-emerald-400 font-bold text-[11px]">BUY</span></td>
                  <td className="py-2.5 text-emerald-400">+48.20$</td>
                  <td className="py-2.5">1:2.1</td>
                  <td className="py-2.5 text-right font-semibold"><Link className="text-cyan-400 hover:text-cyan-300" to="/trades">{t('dashboard.viewDetail')}</Link></td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">25 Sep 2025 10:12</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="XAUUSD" />XAUUSD</span></td>
                  <td className="py-2.5"><span className="text-rose-500 font-bold text-[11px]">SELL</span></td>
                  <td className="py-2.5 text-rose-400">-22.50$</td>
                  <td className="py-2.5">1:1.2</td>
                  <td className="py-2.5 text-right font-semibold"><Link className="text-cyan-400 hover:text-cyan-300" to="/trades">{t('dashboard.viewDetail')}</Link></td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">24 Sep 2025 16:45</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="GBPUSD" />GBPUSD</span></td>
                  <td className="py-2.5"><span className="text-emerald-400 font-bold text-[11px]">BUY</span></td>
                  <td className="py-2.5 text-emerald-400">+64.30$</td>
                  <td className="py-2.5">1:2.8</td>
                  <td className="py-2.5 text-right font-semibold"><Link className="text-cyan-400 hover:text-cyan-300" to="/trades">{t('dashboard.viewDetail')}</Link></td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">23 Sep 2025 11:30</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="XAUUSD" />XAUUSD</span></td>
                  <td className="py-2.5"><span className="text-rose-500 font-bold text-[11px]">SELL</span></td>
                  <td className="py-2.5 text-emerald-400">+37.10$</td>
                  <td className="py-2.5">1:1.8</td>
                  <td className="py-2.5 text-right font-semibold"><Link className="text-cyan-400 hover:text-cyan-300" to="/trades">{t('dashboard.viewDetail')}</Link></td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">22 Sep 2025 15:20</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="EURUSD" />EURUSD</span></td>
                  <td className="py-2.5"><span className="text-emerald-400 font-bold text-[11px]">BUY</span></td>
                  <td className="py-2.5 text-rose-400">-18.40$</td>
                  <td className="py-2.5">1:1.3</td>
                  <td className="py-2.5 text-right font-semibold"><Link className="text-cyan-400 hover:text-cyan-300" to="/trades">{t('dashboard.viewDetail')}</Link></td>
                </tr>
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Statistiques globales (col-span-4) */}
        <motion.div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">{t('dashboard.globalStats')}</h3>
          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.totalTrades')}</div>
              <div className="text-lg font-bold text-white">{visibleAssetDistribution.length === 1 ? `${visibleAssetDistribution[0].value}%` : '40'}</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.winners')}</div>
              <div className="text-lg font-bold text-emerald-400">25</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.losers')}</div>
              <div className="text-lg font-bold text-rose-500">15</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.winRate')}</div>
              <div className="text-lg font-bold text-cyan-400">62.5%</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.averageRR')}</div>
              <div className="text-lg font-bold text-white">1.83</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.averagePnl')}</div>
              <div className="text-base font-bold text-emerald-400">+$49.94</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.averageLoss')}</div>
              <div className="text-base font-bold text-rose-400">-$32.17</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">{t('dashboard.averageDuration')}</div>
              <div className="text-sm font-bold text-white">2h 14m</div>
            </div>
          </div>
        </motion.div>

        {/* Risk of ruin, with drawdown stress scenarios by risk per trade */}
        <motion.div className="col-span-3 bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[9px] uppercase tracking-wider text-slate-400">{t('dashboard.accountRiskTitle')}</span>
              <div className="mt-1 text-2xl font-bold tracking-tight text-emerald-400">{t('dashboard.ruinProbability')}</div>
              <p className="mt-1 text-[9px] leading-relaxed text-slate-400">{t('dashboard.ruinAssumption')}</p>
            </div>
            <span className="shrink-0 rounded-md border border-slate-700 px-2 py-1 text-[8px] font-semibold text-slate-400">{t('dashboard.riskEstimate')}</span>
          </div>

          <p className="mt-2 text-[8px] leading-relaxed text-slate-500">{t('dashboard.ruinDescription')} {t('dashboard.drawdownCurve')}</p>

          <div className="mt-3 h-24 min-h-24">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ruinDrawdownScenarios} margin={{ top: 5, right: 3, bottom: 0, left: -22 }}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="risk" tick={{ fill: 'var(--chart-axis-color)', fontSize: 8 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 60]} ticks={[0, 20, 40, 60]} tick={{ fill: 'var(--chart-axis-color)', fontSize: 8 }} tickFormatter={(value) => `${value}%`} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${Number(value).toFixed(2)}%`, t('dashboard.drawdownTooltip')]} labelFormatter={(label) => `${t('dashboard.riskPerTrade')} : ${label}`} />
                <Area type="monotone" dataKey="drawdown20" name={t('dashboard.drawdownTooltip')} stroke="#f59e0b" strokeWidth={2} fill="#f59e0b" fillOpacity={0.16} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 border-t border-slate-800/70 pt-2">
            <p className="text-[9px] font-medium text-amber-300">{t('dashboard.atThreePercent')}</p>
            <p className="mt-1 text-[8px] leading-relaxed text-slate-500">{t('dashboard.simulationDisclaimer')}</p>
          </div>
        </motion.div>

      </div>

      {/* ================= ROW 4: P&L BREAKDOWN, SETUP & PAIRS ================= */}
      <div className="legacy-dashboard-quad-grid grid grid-cols-4 gap-3">

        {/* Répartition du P&L */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">{t('dashboard.pnlBreakdown')}</h3>
          <div className="relative h-24">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pnlDistribution} dataKey="value" nameKey="name" innerRadius={34} outerRadius={48} paddingAngle={3}>
                  {pnlDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${value}%`, '']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center text-center pointer-events-none">
              <div className="text-sm font-bold text-emerald-400">$1,248.50</div>
              <div className="text-[9px] text-slate-400 uppercase tracking-wider">{t('dashboard.totalPnl')}</div>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800/60 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                <span className="text-slate-300">{t('dashboard.gains')}</span>
              </div>
              <div className="text-right">
                <span className="font-semibold text-white">82.4%</span>
                <div className="text-[10px] text-emerald-400">+1,027.60$</div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="text-slate-300">{t('dashboard.losses')}</span>
              </div>
              <div className="text-right">
                <span className="font-semibold text-white">17.6%</span>
                <div className="text-[10px] text-rose-400">-220.10$</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Performance par stratégie */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">{t('dashboard.strategyPerformance')}</h3>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Order Block (OB)</span>
                <span className="font-semibold text-white">72.4%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-cyan-400 h-full rounded-full" style={{ width: '72.4%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">FVG</span>
                <span className="font-semibold text-white">64.1%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full rounded-full" style={{ width: '64.1%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Breakout</span>
                <span className="font-semibold text-white">58.7%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full" style={{ width: '58.7%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Rejet de prix</span>
                <span className="font-semibold text-white">51.1%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: '51.1%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Autres</span>
                <span className="font-semibold text-white">43.6%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: '43.6%' }}></div>
              </div>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* Répartition des paires */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">{t('dashboard.pairDistribution')}</h3>
          <div className="relative h-28">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={visibleAssetDistribution} dataKey="value" nameKey="name" innerRadius={34} outerRadius={50} paddingAngle={2}>
                  {visibleAssetDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${value}%`, t('dashboard.trades')]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center text-center pointer-events-none">
              <div className="text-lg font-bold text-white">{visibleAssetDistribution.length === 1 ? `${visibleAssetDistribution[0].value}%` : '40'}</div>
              <div className="text-[9px] text-slate-400 uppercase tracking-wider">{visibleAssetDistribution.length === 1 ? t('dashboard.shareOfJournal') : t('dashboard.trades')}</div>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-slate-800/60 text-xs">
            {visibleAssetDistribution.map((asset) => (
              <div className="flex items-center justify-between" key={asset.name}>
                <span className="text-slate-300 flex items-center gap-1.5"><AssetIllustration symbol={asset.name} />{asset.name}</span>
                <span className="font-semibold text-white">{asset.value}%</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Graphique des résultats par type de trade */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">{t('dashboard.pnlBySide')}</h3>
          <div className="h-24 border-b border-slate-800/60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ side: t('dashboard.buyer'), winrate: 52 }, { side: t('dashboard.seller'), winrate: 48 }]} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="side" tick={{ fill: 'var(--chart-axis-color)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 60]} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${value}%`, t('dashboard.winRate')]} />
                <Bar dataKey="winrate" radius={[5, 5, 0, 0]}>
                  <Cell fill="#10b981" />
                  <Cell fill="#f43f5e" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="pt-3 space-y-1 text-xs">
            <div className="text-[11px] font-semibold text-slate-400 mb-1">{t('dashboard.rrByType')}</div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1 text-emerald-400">↗ {t('dashboard.buyer')}</span>
              <span className="font-bold text-white">1.9</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1 text-rose-400">↘ {t('dashboard.seller')}</span>
              <span className="font-bold text-white">1.7</span>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ================= ROW 5: BEHAVIORAL ANALYSIS & GENERAL STATUS ================= */}
      <div className="legacy-dashboard-quad-grid legacy-dashboard-behavior-grid grid grid-cols-4 gap-3">

        {/* Analyse du comportement de trading (col-span-1) */}
        <motion.div className="col-span-1 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">{t('dashboard.behaviorAnalysis')}</h3>
          <div className="grid grid-cols-5 gap-3">
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">{t('dashboard.planAdherence')}</div>
              <div>
                <div className="text-xl font-bold text-white">78%</div>
                <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">▲ 12%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-emerald-400 h-full rounded-full" style={{ width: '78%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">{t('dashboard.overtrading')}</div>
              <div>
                <div className="text-xl font-bold text-white">18%</div>
                <div className="text-[10px] text-rose-400 font-semibold mt-0.5">▼ -6%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: '18%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">{t('dashboard.emotionalControl')}</div>
              <div>
                <div className="text-xl font-bold text-white">71%</div>
                <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">▲ +9%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-emerald-400 h-full rounded-full" style={{ width: '71%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">{t('dashboard.fomoRate')}</div>
              <div>
                <div className="text-xl font-bold text-white">22%</div>
                <div className="text-[10px] text-rose-400 font-semibold mt-0.5">▼ -14%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: '22%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">{t('dashboard.revengeTrading')}</div>
              <div>
                <div className="text-xl font-bold text-white">12%</div>
                <div className="text-[10px] text-rose-400 font-semibold mt-0.5">▼ -8%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: '12%' }}></div>
              </div>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* Force psychologique */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">{t('dashboard.psychologicalStrength')}</h3>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ {t('dashboard.discipline')}</span>
              <span className="font-bold text-emerald-400">82%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ {t('dashboard.riskManagement')}</span>
              <span className="font-bold text-emerald-400">76%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ {t('dashboard.patience')}</span>
              <span className="font-bold text-emerald-400">71%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ {t('dashboard.technicalAnalysis')}</span>
              <span className="font-bold text-emerald-400">68%</span>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* Faiblesse psychologique */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">{t('dashboard.psychologicalWeakness')}</h3>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ FOMO</span>
              <span className="font-bold text-rose-400">42%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ {t('dashboard.impulsivity')}</span>
              <span className="font-bold text-rose-400">38%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ {t('dashboard.stress')}</span>
              <span className="font-bold text-rose-400">34%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ {t('dashboard.overtrading')}</span>
              <span className="font-bold text-rose-400">22%</span>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* État général */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">État général</h3>
          <div className="flex items-center justify-between my-auto">
            <div>
              <div className="text-lg font-bold text-emerald-400">Bon</div>
              <div className="text-xs text-slate-400 font-semibold">71/100</div>
            </div>
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle cx="32" cy="32" r="26" stroke="#1e293b" strokeWidth="6" fill="transparent" />
                <circle cx="32" cy="32" r="26" stroke="#10b981" strokeWidth="6" fill="transparent" strokeDasharray="163" strokeDashoffset="47" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-800/60 text-[11px] text-emerald-400 font-semibold">
            ▲ +8% vs mois précédent
          </div>
        </motion.div>

      </div>

    </div>
  );
}