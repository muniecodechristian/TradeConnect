import { useState } from 'react';
import {
  TrendingDown,
  Award,
  BarChart2,
  Activity,
  Zap,
  ShieldAlert,
} from 'lucide-react';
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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const technicalHistory = [
  { date: '01 sept.', pnl: 0, equity: 0, winrate: 55, drawdown: 0 },
  { date: '08 sept.', pnl: 180, equity: 220, winrate: 58, drawdown: -3 },
  { date: '15 sept.', pnl: 120, equity: 160, winrate: 56, drawdown: -5 },
  { date: '22 sept.', pnl: 430, equity: 390, winrate: 61, drawdown: -2 },
  { date: '29 sept.', pnl: 620, equity: 580, winrate: 59, drawdown: -4 },
  { date: '06 oct.', pnl: 790, equity: 720, winrate: 63, drawdown: -3 },
  { date: '13 oct.', pnl: 710, equity: 740, winrate: 60, drawdown: -6 },
  { date: '20 oct.', pnl: 1030, equity: 980, winrate: 65, drawdown: -2 },
  { date: '27 oct.', pnl: 1248, equity: 1190, winrate: 62.5, drawdown: -1 },
];

const signalDistribution = [
  { name: 'Achat (Long)', value: 90, color: '#06b6d4' },
  { name: 'Vente (Short)', value: 66, color: '#f43f5e' },
];
const sessionPerformance = [
  { session: 'Asie', winrate: 12, color: '#06b6d4' },
  { session: 'Londres', winrate: 34, color: '#f59e0b' },
  { session: 'New York', winrate: 54, color: '#a855f7' },
];
const timeframePerformance = [
  { timeframe: 'M1', winrate: 68, color: '#22d3ee' },
  { timeframe: 'M5', winrate: 62, color: '#3b82f6' },
  { timeframe: 'M15', winrate: 58, color: '#6366f1' },
  { timeframe: 'H1', winrate: 74, color: '#10b981' },
  { timeframe: 'H4', winrate: 48, color: '#f59e0b' },
  { timeframe: 'D1', winrate: 42, color: '#f43f5e' },
];

const tooltipStyle = {
  backgroundColor: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--chart-tooltip-border)',
  borderRadius: '8px',
  color: 'var(--chart-tooltip-text)',
  fontSize: '11px',
};

export default function TechnicalAnalysisPage() {
  const [activeTab, setActiveTab] = useState('vue-ensemble');
  const [chartView, setChartView] = useState<'pnl' | 'winrate' | 'drawdown'>('pnl');
  const tabTargets: Record<string, string> = {
    'vue-ensemble': 'technical-overview',
    winrate: 'performance-chart',
    actif: 'asset-correlation',
    session: 'sessions-section',
    setups: 'setups-section',
    risque: 'performance-chart',
    indicateurs: 'technical-indicators',
    graphiques: 'performance-chart',
  };
  const selectTab = (tabId: string) => {
    setActiveTab(tabId);
    if (tabId === 'winrate') setChartView('winrate');
    if (tabId === 'risque') setChartView('drawdown');
    document.getElementById(tabTargets[tabId])?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="technical-analysis-page text-slate-100 font-sans pb-12">

      {/* ================= SUB-NAVIGATION TABS ================= */}
      <div className="technical-analysis-tabs flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-slate-800/65">
        {[
          { id: 'vue-ensemble', label: 'Vue d’ensemble' },
          { id: 'winrate', label: 'Winrate & R:R' },
          { id: 'actif', label: 'Analyse par actif' },
          { id: 'session', label: 'Analyse par session' },
          { id: 'setups', label: 'Setup & Patterns' },
          { id: 'risque', label: 'Gestion du risque' },
          { id: 'indicateurs', label: 'Indicateurs techniques' },
          { id: 'graphiques', label: 'Graphiques avancés' },
        ].map((tab) => (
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

      {/* ================= TOP METRICS GRID (6 Cards Unifiées) ================= */}
      <div className="technical-analysis-metrics grid grid-cols-6 gap-4" id="technical-overview">

        {/* Card 1: Winrate Global */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Winrate global</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Award size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">62.5%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12.4%</span>
              <span className="text-slate-500">vs période préc.</span>
            </div>
          </div>
        </div>

        {/* Card 2: Ratio Gain / Perte */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Ratio Gain / Perte</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <BarChart2 size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">1.83</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +26.2%</span>
              <span className="text-slate-500">vs 1.45</span>
            </div>
          </div>
        </div>

        {/* Card 3: Profit Factor */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Profit Factor</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <Zap size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-indigo-400">1.74</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +9.3%</span>
              <span className="text-slate-500">gains/pertes</span>
            </div>
          </div>
        </div>

        {/* Card 4: Précision des signaux */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Précision signaux</span>
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <Activity size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-cyan-400">68.3%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +11.7%</span>
              <span className="text-slate-500">indicateurs</span>
            </div>
          </div>
        </div>

        {/* Card 5: Risque moyen / trade */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Risque moyen</span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <ShieldAlert size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">1.2%</div>
            <div className="flex items-center gap-1 text-[11px] text-rose-400 font-medium mt-1">
              <span>▼ -4.1%</span>
              <span className="text-slate-500">du capital</span>
            </div>
          </div>
        </div>

        {/* Card 6: Drawdown max */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Drawdown max</span>
            <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <TrendingDown size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">8.7%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▼ -38.7%</span>
              <span className="text-slate-500">maîtrisé</span>
            </div>
          </div>
        </div>

      </div>

      {/* ================= ROW 2: EVOLUTION CHART & SIGNAL/DIRECTION BREAKDOWN ================= */}
      <div className="technical-analysis-charts grid grid-cols-12 gap-4">

        {/* Évolution du P&L et des Indicateurs Clés */}
        <div className="col-span-8 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" id="performance-chart">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">Évolution du P&L et des indicateurs clés</h3>
              <p className="text-xs text-slate-400">Courbe combinée Balance, Équité et Winrate glissant</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                onClick={() => setChartView('pnl')}
                className={`px-3 py-1 rounded-lg font-semibold transition ${chartView === 'pnl' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400'}`}
              >
                P&L cumulé
              </button>
              <button
                onClick={() => setChartView('winrate')}
                className={`px-3 py-1 rounded-lg font-semibold transition ${chartView === 'winrate' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-slate-400'}`}
              >
                Winrate
              </button>
              <button
                onClick={() => setChartView('drawdown')}
                className={`px-3 py-1 rounded-lg font-semibold transition ${chartView === 'drawdown' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'text-slate-400'}`}
              >
                Drawdown
              </button>
            </div>
          </div>

          <div className="h-48 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'winrate' ? (
                <LineChart data={technicalHistory} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[40, 80]} tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}%`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Winrate']} />
                  <Line type="monotone" dataKey="winrate" name="Winrate" stroke="#06b6d4" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              ) : chartView === 'drawdown' ? (
                <AreaChart data={technicalHistory} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[-8, 0]} tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}%`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Drawdown']} />
                  <Area type="monotone" dataKey="drawdown" name="Drawdown" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.16} />
                </AreaChart>
              ) : (
                <AreaChart data={technicalHistory} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="technicalPnlFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`$${Number(value).toLocaleString()}`, '']} />
                  <Area type="monotone" dataKey="pnl" name="P&L cumulé" stroke="#06b6d4" strokeWidth={2.5} fill="url(#technicalPnlFill)" />
                  <Area type="monotone" dataKey="equity" name="Équité" stroke="#10b981" strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Répartition des signaux / trades par direction */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" id="signals-chart">
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Répartition des signaux (Indicateurs)</h3>

          <div className="relative h-36 my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={signalDistribution} dataKey="value" nameKey="name" innerRadius={42} outerRadius={58} paddingAngle={3}>
                  {signalDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center text-center pointer-events-none">
              <div className="text-xl font-bold text-white">156</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Signaux</div>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800/60 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> Achat (Long)</span>
              <span className="font-semibold text-white">58% (90)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Vente (Short)</span>
              <span className="font-semibold text-white">42% (66)</span>
            </div>
          </div>
        </div>

      </div>

      {/* ================= ROW 3: SETUPS, SESSIONS & INDICATORS PERFORMANCE ================= */}
      <div className="technical-analysis-setups grid grid-cols-12 gap-4" id="setups-section">

        {/* Analyse des Setups (Tableau Complet) */}
        <div className="col-span-6 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Analyse détaillée des Setups & Patterns</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800/80 pb-2">
                  <th className="pb-2.5 font-medium">Setup</th>
                  <th className="pb-2.5 font-medium">Trades</th>
                  <th className="pb-2.5 font-medium">Winrate</th>
                  <th className="pb-2.5 font-medium">R/R moyen</th>
                  <th className="pb-2.5 font-medium text-right">P&L total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-300">
                <tr>
                  <td className="py-2.5 font-semibold text-white flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400"></span> Order Block (OB)</td>
                  <td className="py-2.5">18</td>
                  <td className="py-2.5 text-emerald-400 font-bold">72.2%</td>
                  <td className="py-2.5">2.1</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$412.30</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-white flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500"></span> FVG (Fair Value Gap)</td>
                  <td className="py-2.5">8</td>
                  <td className="py-2.5 text-emerald-400 font-bold">62.5%</td>
                  <td className="py-2.5">1.6</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$184.70</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-white flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> Breakout</td>
                  <td className="py-2.5">6</td>
                  <td className="py-2.5 text-amber-400 font-bold">50.0%</td>
                  <td className="py-2.5">1.4</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$96.20</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-white flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400"></span> Pullback</td>
                  <td className="py-2.5">5</td>
                  <td className="py-2.5 text-emerald-400 font-bold">60.0%</td>
                  <td className="py-2.5">1.8</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$104.50</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-white flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500"></span> Rejet de prix</td>
                  <td className="py-2.5">3</td>
                  <td className="py-2.5 text-emerald-400 font-bold">66.7%</td>
                  <td className="py-2.5">1.9</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$78.40</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Performance par indicateur technique */}
        <div className="col-span-6 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" id="technical-indicators">
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Meilleure performance par indicateur</h3>
          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white">EMA (8/21)</span>
                <span className="text-emerald-400 font-bold">+18.7%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-emerald-500 to-cyan-400 h-full rounded-full" style={{ width: '85%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white">RSI (14)</span>
                <span className="text-emerald-400 font-bold">+16.3%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-blue-500 to-cyan-400 h-full rounded-full" style={{ width: '75%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white">FVG Strategy</span>
                <span className="text-emerald-400 font-bold">+14.9%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-500 to-blue-400 h-full rounded-full" style={{ width: '68%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white">MACD Crossover</span>
                <span className="text-emerald-400 font-bold">+12.6%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full" style={{ width: '58%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white">Bollinger Bands</span>
                <span className="text-emerald-400 font-bold">+10.2%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-amber-500 to-rose-400 h-full rounded-full" style={{ width: '48%' }}></div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* ================= ROW 4: SESSIONS, TIMEFRAMES & CORRELATIONS ================= */}
      <div className="technical-analysis-sessions grid grid-cols-3 gap-4" id="sessions-section">

        {/* Performance par session */}
        <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">Performance par session</h3>
          <div className="h-36 border-b border-slate-800/60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionPerformance} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="session" tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 60]} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Winrate']} />
                <Bar dataKey="winrate" radius={[4, 4, 0, 0]}>
                  {sessionPerformance.map((entry) => <Cell key={entry.session} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="pt-3 text-xs text-slate-400 flex justify-between">
            <span>Meilleure session : <strong className="text-white">New York</strong></span>
            <span className="text-emerald-400 font-semibold">+ $842.10</span>
          </div>
        </div>

        {/* Analyse par timeframe */}
        <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">Winrate par Timeframe</h3>
          <div className="h-36 border-b border-slate-800/60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeframePerformance} margin={{ top: 8, right: 2, left: 2, bottom: 0 }}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="timeframe" tick={{ fill: 'var(--chart-axis-color)', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide domain={[0, 80]} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Winrate']} />
                <Bar dataKey="winrate" radius={[3, 3, 0, 0]}>
                  {timeframePerformance.map((entry) => <Cell key={entry.timeframe} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="pt-3 text-xs text-slate-400 flex justify-between">
            <span>Timeframe dominant : <strong className="text-white">H1 (74%)</strong></span>
          </div>
        </div>

        {/* Corrélation des actifs */}
        <div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" id="asset-correlation">
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Matrice de corrélation</h3>
          <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
            <div className="text-slate-500"></div>
            <div className="text-slate-400 font-semibold">XAU</div>
            <div className="text-slate-400 font-semibold">EUR</div>
            <div className="text-slate-400 font-semibold">GBP</div>
            <div className="text-slate-400 font-semibold">USD</div>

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
          </div>
          <p className="text-[10px] text-slate-500 pt-2 border-t border-slate-800/60">Forte corrélation détectée entre EURUSD et GBPUSD.</p>
        </div>

      </div>

      {/* ================= ROW 5: TECHNICAL INSIGHTS BANNER ================= */}
      <div className="technical-analysis-insights bg-gradient-to-r from-blue-950/50 via-[#111827] to-indigo-950/50 border border-blue-500/30 p-5 rounded-2xl shadow-lg flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider">
            <Zap size={14} /> Insights techniques générés par l'IA
          </div>
          <p className="text-xs text-slate-300">
            • Les setups <strong className="text-white">Order Block (OB)</strong> offrent les meilleures performances (<strong className="text-emerald-400">R/R 2.35</strong>).<br/>
            • Le cumul <strong className="text-white">EMA (8/21) + RSI</strong> sur la session de <strong className="text-white">New York</strong> maximise votre taux de réussite à <strong className="text-cyan-400">74.2%</strong>.
          </p>
        </div>
        <button className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow transition shrink-0">
          Voir le rapport détaillé
        </button>
      </div>

    </div>
  );
}