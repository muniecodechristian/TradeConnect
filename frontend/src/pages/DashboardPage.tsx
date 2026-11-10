import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Activity, ArrowUpRight, BarChart3, Bell, CalendarDays, ChevronDown, ChevronLeft,
  ChevronRight, Download, FileText, LayoutDashboard, Moon, Plus, Shield,
  SlidersHorizontal, Sun, Target, TrendingDown, TrendingUp, Wallet, Globe, Brain,
  Newspaper, Calculator, Settings, Menu, MessageCircle, X, type LucideIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AiAssistantModal } from '../components/AiAssistantModal';
import { RechargeCreditsModal } from '../components/RechargeCreditsModal';
import { TradeModal } from '../components/TradeModal';
import { type TradeItem, useTradesStore } from '../store/useTradesStore';
import { useAuthStore } from '../store/useAuthStore';
import { motion, useReducedMotion } from 'framer-motion';
import type { ECharts } from 'echarts';

const WorkspacePages = lazy(() =>
  import('./WorkspacePages').then((module) => ({ default: module.WorkspacePages })),
);

const bestAssets = [
  { name: 'XAUUSD', color: '#14d9a0' },
  { name: 'EURUSD', color: '#2d8cff' },
  { name: 'GBPUSD', color: '#a855f7' },
  { name: 'USDJPY', color: '#ffa94d' },
];

const dashboardDemoSamples: Array<Pick<TradeItem, 'symbol' | 'side' | 'netPnL' | 'emotion' | 'followedPlan' | 'setup'>> = [
  { symbol: 'EURUSD', side: 'buy', netPnL: 48, emotion: 'calm', followedPlan: true, setup: 'Order Block' },
  { symbol: 'XAUUSD', side: 'sell', netPnL: 76, emotion: 'confident', followedPlan: true, setup: 'Breakout' },
  { symbol: 'GBPUSD', side: 'buy', netPnL: -34, emotion: 'fomo', followedPlan: false, setup: 'FVG' },
  { symbol: 'EURUSD', side: 'sell', netPnL: 52, emotion: 'calm', followedPlan: true, setup: 'Order Block' },
  { symbol: 'USDJPY', side: 'buy', netPnL: -28, emotion: 'fear', followedPlan: true, setup: 'Range' },
  { symbol: 'XAUUSD', side: 'buy', netPnL: 94, emotion: 'calm', followedPlan: true, setup: 'Breakout' },
  { symbol: 'GBPUSD', side: 'sell', netPnL: 41, emotion: 'confident', followedPlan: true, setup: 'FVG' },
  { symbol: 'EURUSD', side: 'buy', netPnL: -56, emotion: 'revenge', followedPlan: false, setup: 'Liquidity sweep' },
  { symbol: 'USDJPY', side: 'sell', netPnL: 63, emotion: 'calm', followedPlan: true, setup: 'Order Block' },
  { symbol: 'XAUUSD', side: 'sell', netPnL: -39, emotion: 'anxious', followedPlan: false, setup: 'Breakout' },
  { symbol: 'EURUSD', side: 'sell', netPnL: 82, emotion: 'confident', followedPlan: true, setup: 'FVG' },
  { symbol: 'GBPUSD', side: 'buy', netPnL: 57, emotion: 'calm', followedPlan: true, setup: 'Trend pullback' },
];
const dashboardDemoTrades: TradeItem[] = dashboardDemoSamples.map((sample, index) => ({
  ...sample,
  id: `dashboard-demo-${index + 1}`,
  userId: 'demo-user',
  entryPrice: 1,
  quantity: 1,
  profit: sample.netPnL,
  commission: 0,
  swap: 0,
  openedAt: new Date(Date.now() - (dashboardDemoSamples.length - index) * 86_400_000).toISOString(),
  source: 'manual',
}));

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
  const shouldReduceMotion = useReducedMotion();
  const total = values.reduce((sum, value) => sum + value, 0);
  let offset = 0;
  const stops = total > 0 ? values.map((value, index) => {
    const start = offset;
    offset += value / total * 100;
    return `${colors[index]} ${start}% ${offset}%`;
  }).join(', ') : '#203047 0% 100%';

  return (
    <motion.div
      animate={{ opacity: 1, scale: 1 }}
      className={`tc-donut ${className}`}
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88 }}
      style={{ background: `conic-gradient(${stops})` }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
    >
      <div className="tc-donut-hole">{children}</div>
    </motion.div>
  );
}

function ProgressBar({ value, color, className = '' }: { value: number; color: string; className?: string }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <span className={`tc-progress ${className}`}>
      <motion.span
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        initial={shouldReduceMotion ? false : { width: 0 }}
        style={{ '--bar-color': color } as CSSProperties}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      />
    </span>
  );
}

function WebGlPnlChart({ points, color }: {
  points: Array<{ label: string; symbol: string; value: number }>;
  color: string;
}) {
  const chartElement = useRef<HTMLDivElement>(null);
  const [chartStatus, setChartStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const shouldReduceMotion = useReducedMotion();
  const values = points.map((point) => point.value);
  let minimum = Math.min(0, ...values);
  let maximum = Math.max(0, ...values);
  if (minimum === maximum) {
    minimum -= 1;
    maximum += 1;
  }
  const normalizedPoints = useMemo(() => points.map((point, index) => [
    index,
    Math.sin(index / 2.7) * (maximum - minimum) * 0.008,
    point.value,
  ]), [points, maximum, minimum]);
  const svgCoordinates = useMemo(() => points.map((point, index) => ({
    x: 24 + index * (952 / Math.max(points.length - 1, 1)),
    y: 18 + ((maximum - point.value) / (maximum - minimum)) * 168,
  })), [points, maximum, minimum]);
  const svgPath = useMemo(() => svgCoordinates.map((point, index) =>
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`,
  ).join(' '), [svgCoordinates]);

  useEffect(() => {
    let chart: ECharts | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let disposed = false;

    const showFallback = (error?: unknown) => {
      if (disposed) return;
      if (error) console.error('Le graphique WebGL n’a pas pu être initialisé.', error);
      setChartStatus('fallback');
    };

    const initializeChart = async () => {
      const element = chartElement.current;
      if (!element) return;

      const canvas = document.createElement('canvas');
      if (!canvas.getContext('webgl2') && !canvas.getContext('webgl')) {
        showFallback();
        return;
      }

      try {
        const [echartsModule] = await Promise.all([
          import('echarts'),
          import('echarts-gl'),
        ]);
        if (disposed || !chartElement.current) return;

        chart = echartsModule.init(chartElement.current, undefined, { renderer: 'canvas' });
        chart.setOption({
          animation: !shouldReduceMotion,
          animationDuration: shouldReduceMotion ? 0 : 1100,
          backgroundColor: 'transparent',
          tooltip: {
            trigger: 'axis',
            formatter: (items: unknown) => {
              const item = Array.isArray(items) ? items[0] as { dataIndex?: number } : undefined;
              const point = points[item?.dataIndex ?? 0];
              return point ? `${point.label}<br/>${point.symbol} · $${point.value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '';
            },
          },
          grid3D: {
            boxWidth: Math.max(320, points.length * 30),
            boxHeight: 65,
            boxDepth: 12,
            top: 5,
            bottom: 8,
            left: 0,
            right: 0,
            environment: 'none',
            viewControl: {
              alpha: 8,
              beta: 0,
              projection: 'orthographic',
              distance: 180,
              rotateSensitivity: 0,
              zoomSensitivity: 0,
              panSensitivity: 0,
            },
            light: {
              main: { intensity: 1.1, shadow: false },
              ambient: { intensity: 0.8 },
            },
          },
          xAxis3D: {
            type: 'value',
            name: '',
            min: 0,
            max: Math.max(points.length - 1, 1),
            axisLine: { show: true, lineStyle: { opacity: 0 } },
            axisLabel: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
          },
          yAxis3D: {
            type: 'value',
            name: '',
            min: -(maximum - minimum) * 0.02,
            max: (maximum - minimum) * 0.02,
            axisLine: { show: true, lineStyle: { opacity: 0 } },
            axisLabel: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
          },
          zAxis3D: {
            type: 'value',
            name: '',
            min: minimum,
            max: maximum,
            axisLine: { show: true, lineStyle: { opacity: 0 } },
            axisLabel: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
          },
          series: [{
            type: 'line3D',
            data: normalizedPoints,
            lineStyle: { width: 4, color, opacity: 0.96 },
            silent: false,
          }],
        });

        const resizeChart = () => chart?.resize({
          width: element.clientWidth,
          height: element.clientHeight,
        });
        resizeObserver = new ResizeObserver(resizeChart);
        resizeObserver.observe(element);
        window.addEventListener('resize', resizeChart);
        setChartStatus('ready');
        return () => window.removeEventListener('resize', resizeChart);
      } catch (error) {
        showFallback(error);
      }
    };

    let removeResizeListener: (() => void) | undefined;
    void initializeChart().then((cleanup) => {
      removeResizeListener = cleanup;
      if (disposed) cleanup?.();
    });

    return () => {
      disposed = true;
      removeResizeListener?.();
      resizeObserver?.disconnect();
      chart?.dispose();
    };
  }, [color, normalizedPoints, points, shouldReduceMotion, minimum, maximum]);

  return (
    <div className="tc-webgl-chart-wrap">
      <div aria-label="Graphique de performance WebGL" className="tc-webgl-chart" ref={chartElement} role="img" />
      {chartStatus === 'loading' && <span className="tc-chart-loading">Initialisation du graphique…</span>}
      {chartStatus === 'fallback' && (
        <svg aria-label="Graphique de performance" className="tc-chart-svg-fallback" preserveAspectRatio="none" role="img" viewBox="0 0 1000 220">
          {[18, 102, 186].map((y) => <line key={y} x1="24" x2="976" y1={y} y2={y} stroke="#ffffff12" strokeDasharray="4 7" />)}
          {svgCoordinates.length > 1 && <path d={`${svgPath} L ${svgCoordinates[svgCoordinates.length - 1].x} 204 L ${svgCoordinates[0].x} 204 Z`} fill={color} fillOpacity=".08" />}
          {svgCoordinates.length > 1 && <path d={svgPath} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" vectorEffect="non-scaling-stroke" />}
          {svgCoordinates.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={index === svgCoordinates.length - 1 ? 4 : 2.5} fill={color} />)}
        </svg>
      )}
      {chartStatus === 'fallback' && <span className="tc-chart-fallback-label">WebGL indisponible · rendu standard</span>}
    </div>
  );
}

function DashboardOverview({ trades, isLoading, isDemo, onAddTrade }: {
  trades: TradeItem[];
  isLoading: boolean;
  isDemo: boolean;
  onAddTrade: () => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const orderedTrades = useMemo(
    () => [...trades].sort((a, b) => Date.parse(a.openedAt) - Date.parse(b.openedAt)),
    [trades],
  );
  const wins = trades.filter((trade) => trade.netPnL > 0);
  const losses = trades.filter((trade) => trade.netPnL < 0);
  const breakeven = trades.length - wins.length - losses.length;
  const netPnl = trades.reduce((sum, trade) => sum + trade.netPnL, 0);
  const grossWins = wins.reduce((sum, trade) => sum + trade.netPnL, 0);
  const grossLosses = Math.abs(losses.reduce((sum, trade) => sum + trade.netPnL, 0));
  const averageWin = wins.length ? grossWins / wins.length : null;
  const averageLoss = losses.length ? grossLosses / losses.length : null;
  const winRate = trades.length ? wins.length / trades.length * 100 : null;
  const rewardRisk = averageWin !== null && averageLoss ? averageWin / averageLoss : null;
  const emotionCount = trades.filter((trade) => Boolean(trade.emotion)).length;
  const plannedTrades = trades.filter((trade) => trade.followedPlan !== null && trade.followedPlan !== undefined);
  const planRate = plannedTrades.length
    ? plannedTrades.filter((trade) => trade.followedPlan).length / plannedTrades.length * 100
    : null;

  const { pnlPoints, maxDrawdown } = useMemo(() => {
    let runningPnl = 0;
    let peakPnl = 0;
    let drawdown = 0;
    const points = orderedTrades.map((trade) => {
      runningPnl += trade.netPnL;
      peakPnl = Math.max(peakPnl, runningPnl);
      drawdown = Math.max(drawdown, peakPnl - runningPnl);
      return { trade, value: runningPnl };
    });
    return { pnlPoints: points, maxDrawdown: drawdown };
  }, [orderedTrades]);
  const chartValues = pnlPoints.map((point) => point.value);
  let chartMin = Math.min(0, ...chartValues);
  let chartMax = Math.max(0, ...chartValues);
  if (chartMin === chartMax) {
    chartMin -= 1;
    chartMax += 1;
  }
  const formatMoney = (value: number) => `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const dateLabel = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
  };
  const webGlPoints = useMemo(() => pnlPoints.map(({ trade, value }) => ({
    label: dateLabel(trade.openedAt),
    symbol: trade.symbol,
    value,
  })), [pnlPoints]);
  const axisValues = [chartMax, (chartMax + chartMin) / 2, chartMin];
  const assets = useMemo(() => {
    const groups = new Map<string, { count: number; wins: number; pnl: number }>();
    trades.forEach((trade) => {
      const current = groups.get(trade.symbol) || { count: 0, wins: 0, pnl: 0 };
      groups.set(trade.symbol, {
        count: current.count + 1,
        wins: current.wins + Number(trade.netPnL > 0),
        pnl: current.pnl + trade.netPnL,
      });
    });
    return [...groups.entries()]
      .map(([symbol, result]) => ({ symbol, ...result, winRate: result.wins / result.count * 100 }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);
  const setups = useMemo(() => {
    const groups = new Map<string, { count: number; wins: number; pnl: number }>();
    trades.forEach((trade) => {
      if (!trade.setup?.trim()) return;
      const current = groups.get(trade.setup.trim()) || { count: 0, wins: 0, pnl: 0 };
      groups.set(trade.setup.trim(), {
        count: current.count + 1,
        wins: current.wins + Number(trade.netPnL > 0),
        pnl: current.pnl + trade.netPnL,
      });
    });
    return [...groups.entries()]
      .map(([name, result]) => ({ name, ...result, winRate: result.wins / result.count * 100 }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);
  const emotionDistribution = useMemo(() => {
    const labels: Record<string, string> = {
      calm: 'Calme', confident: 'Confiance', fomo: 'FOMO', revenge: 'Revenge',
      fear: 'Peur', greed: 'Appât du gain', anxious: 'Stress',
    };
    const groups = new Map<string, number>();
    trades.forEach((trade) => {
      if (trade.emotion) groups.set(trade.emotion, (groups.get(trade.emotion) || 0) + 1);
    });
    return [...groups.entries()].map(([key, count]) => ({ label: labels[key] || key, count }))
      .sort((a, b) => b.count - a.count);
  }, [trades]);
  const latestTrades = [...trades].sort((a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt)).slice(0, 6);
  const kpis = [
    { label: 'P&L net', value: trades.length ? formatMoney(netPnl) : '—', note: isDemo ? 'Exemple de démonstration' : `${trades.length} trade(s) journalisé(s)`, icon: Wallet, color: 'teal', tone: netPnl < 0 ? 'tc-red' : 'tc-green' },
    { label: 'Taux de réussite', value: winRate === null ? '—' : `${winRate.toFixed(1)}%`, note: `${wins.length} gagnant(s) sur ${trades.length}`, icon: Target, color: 'blue', tone: '' },
    { label: 'Gain moyen', value: averageWin === null ? '—' : formatMoney(averageWin), note: `${wins.length} trade(s) positif(s)`, icon: TrendingUp, color: 'purple', tone: 'tc-green' },
    { label: 'Perte moyenne', value: averageLoss === null ? '—' : formatMoney(-averageLoss), note: `${losses.length} trade(s) négatif(s)`, icon: TrendingDown, color: 'red', tone: 'tc-red' },
    { label: 'Ratio gain / perte', value: rewardRisk === null ? '—' : rewardRisk.toFixed(2), note: 'Gain moyen ÷ perte moyenne', icon: SlidersHorizontal, color: 'cyan', tone: '' },
    { label: 'Repli maximal', value: trades.length ? formatMoney(-maxDrawdown) : '—', note: 'Depuis le pic du P&L cumulé', icon: Shield, color: 'navy', tone: 'tc-red' },
  ];

  return (
    <div className="tc-dashboard">
      <div className="tc-dashboard-intro">
        <div>
          <p className="tc-dashboard-eyebrow"><span /> VOTRE ACTIVITÉ</p>
          <h2>Vue d’ensemble</h2>
          <p>{isDemo ? 'Explorez le dashboard grâce à un exemple interactif de journal.' : 'Une lecture claire de vos performances, basée sur les trades de votre journal.'}</p>
        </div>
        <div className="tc-dashboard-intro-actions">
          {isDemo && <span className="tc-dashboard-demo-label">APERÇU · DONNÉES FICTIVES</span>}
          <button className="tc-dashboard-add" type="button" onClick={onAddTrade}><Plus size={16} /> Nouveau trade</button>
        </div>
      </div>

      <section aria-label="Indicateurs clés" className="tc-kpi-grid">
        {kpis.map(({ label, value, note, icon: Icon, color, tone }, index) => (
          <motion.article
            animate={{ opacity: 1, y: 0 }}
            className="tc-kpi"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            key={label}
            transition={{ duration: 0.35, delay: shouldReduceMotion ? 0 : index * 0.045 }}
          >
            <span className={`tc-kpi-icon ${color}`}><Icon size={16} /></span>
            <span className="tc-kpi-label">{label}</span>
            <strong className={tone}>{value}</strong>
            <small>{note}</small>
          </motion.article>
        ))}
      </section>

      <section aria-label="Performance et répartition" className="tc-grid tc-dashboard-primary">
        <DashboardCard className="tc-dashboard-chart-card" icon={Activity} title="Évolution du P&L cumulé">
          <div className="tc-dashboard-chart-summary">
            <strong className={netPnl >= 0 ? 'tc-green' : 'tc-red'}>{trades.length ? formatMoney(netPnl) : '—'}</strong>
            <span>{trades.length ? `${trades.length} trade(s) · ordre chronologique` : 'En attente de vos premiers trades'}</span>
          </div>
          {isLoading && !trades.length ? <div className="tc-dashboard-empty">Chargement de vos trades…</div>
            : pnlPoints.length ? (
              <div className="tc-real-chart">
                <div className="tc-chart-y-axis">{axisValues.map((value, index) => <span key={index}>{formatMoney(value)}</span>)}</div>
                <WebGlPnlChart points={webGlPoints} color={netPnl >= 0 ? '#21d4b0' : '#ff6582'} />
                <div className="tc-chart-x-axis">
                  <span>{dateLabel(orderedTrades[0].openedAt)}</span>
                  <span>{dateLabel(orderedTrades[Math.floor((orderedTrades.length - 1) / 2)].openedAt)}</span>
                  <span>{dateLabel(orderedTrades[orderedTrades.length - 1].openedAt)}</span>
                </div>
              </div>
            ) : <div className="tc-dashboard-empty">Ajoutez des trades clôturés pour tracer votre performance réelle.</div>}
        </DashboardCard>

        <DashboardCard icon={Target} title="Résultats des trades">
          <div className="tc-dashboard-donut-layout">
            <Donut values={[wins.length, losses.length, breakeven]} colors={['#21d4b0', '#ff6582', '#478fff']}>
              <strong>{trades.length}</strong><span>Trades</span>
            </Donut>
            <div className="tc-dashboard-legend">
              <span><i className="tc-dot green" />Gagnants <b>{wins.length} · {winRate === null ? '—' : `${winRate.toFixed(1)}%`}</b></span>
              <span><i className="tc-dot red" />Perdants <b>{losses.length} · {trades.length ? `${(losses.length / trades.length * 100).toFixed(1)}%` : '—'}</b></span>
              <span><i className="tc-dot blue" />À l’équilibre <b>{breakeven}</b></span>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard icon={Globe} title="Performance par actif">
          {assets.length ? <div className="tc-dashboard-bars">
            {assets.slice(0, 5).map((asset, index) => {
              const color = bestAssets[index % bestAssets.length].color;
              return <div className="tc-dashboard-bar-row" key={asset.symbol}>
                <div><strong>{asset.symbol}</strong><span className={asset.pnl >= 0 ? 'tc-green' : 'tc-red'}>{formatMoney(asset.pnl)}</span></div>
                <ProgressBar color={color} value={asset.winRate} />
                <small>{asset.winRate.toFixed(0)}% gagnants · {asset.count} trade(s)</small>
              </div>;
            })}
          </div> : <div className="tc-dashboard-empty">Les résultats par actif apparaîtront ici après vos premières exécutions.</div>}
        </DashboardCard>
      </section>

      <section aria-label="Trades et discipline" className="tc-grid tc-dashboard-secondary">
        <DashboardCard className="tc-dashboard-trades-card" icon={Activity} title="Trades récents">
          {latestTrades.length ? <div className="tc-dashboard-table-wrap"><table className="tc-dashboard-table">
            <thead><tr><th>Date</th><th>Actif</th><th>Direction</th><th>Setup</th><th>P&amp;L net</th></tr></thead>
            <tbody>{latestTrades.map((trade) => <tr key={trade.id}>
              <td>{dateLabel(trade.openedAt)}</td><td><strong>{trade.symbol}</strong></td>
              <td><span className={`tc-dashboard-side ${trade.side}`}>{trade.side === 'buy' ? 'ACHAT' : 'VENTE'}</span></td>
              <td>{trade.setup || '—'}</td>
              <td className={trade.netPnL >= 0 ? 'tc-green' : 'tc-red'}>{formatMoney(trade.netPnL)}</td>
            </tr>)}</tbody>
          </table></div> : <div className="tc-dashboard-empty">{isLoading ? 'Chargement de vos trades…' : 'Votre journal apparaîtra ici après vos premières exécutions.'}</div>}
        </DashboardCard>

        <DashboardCard icon={SlidersHorizontal} title="Performance des setups">
          {setups.length ? <div className="tc-dashboard-bars">
            {setups.slice(0, 5).map((setup, index) => <div className="tc-dashboard-bar-row" key={setup.name}>
              <div><strong>{setup.name}</strong><span className={setup.pnl >= 0 ? 'tc-green' : 'tc-red'}>{formatMoney(setup.pnl)}</span></div>
              <ProgressBar color={bestAssets[index % bestAssets.length].color} value={setup.winRate} />
              <small>{setup.winRate.toFixed(0)}% gagnants · {setup.count} trade(s)</small>
            </div>)}
          </div> : <div className="tc-dashboard-empty">Renseignez le setup de vos trades pour comparer vos stratégies.</div>}
        </DashboardCard>

        <DashboardCard icon={Brain} title="Discipline & journal">
          <div className="tc-dashboard-discipline">
            <div className="tc-dashboard-discipline-score">
              <Donut values={[plannedTrades.filter((trade) => trade.followedPlan).length, plannedTrades.filter((trade) => !trade.followedPlan).length]} colors={['#21d4b0', '#ff6582']}>
                <strong>{planRate === null ? '—' : `${planRate.toFixed(0)}%`}</strong><span>Plan suivi</span>
              </Donut>
              <div><strong>{plannedTrades.length} trade(s) documenté(s)</strong><span>Respect du plan parmi les trades annotés</span></div>
            </div>
            <div className="tc-dashboard-emotions">
              <span>Journal émotionnel <strong>{trades.length ? `${emotionCount}/${trades.length}` : '—'}</strong></span>
              {emotionDistribution.slice(0, 4).map((emotion, index) => (
                <div key={emotion.label}><small>{emotion.label}</small><ProgressBar color={bestAssets[index % bestAssets.length].color} value={emotionCount ? emotion.count / emotionCount * 100 : 0} /><small>{emotion.count}</small></div>
              ))}
              {!emotionDistribution.length && <small className="tc-dashboard-muted">Aucune émotion renseignée pour le moment.</small>}
            </div>
          </div>
        </DashboardCard>
      </section>
    </div>
  );
}

export function DashboardPage({ onSignOut }: { onSignOut?: () => Promise<void> }) {
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('tc-theme') === 'light' ? 'light' : 'dark',
  );
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [collapsedNavGroups, setCollapsedNavGroups] = useState<string[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    localStorage.getItem('tc-sidebar-collapsed') === 'true',
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [tradeToEdit, setTradeToEdit] = useState<TradeItem | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<TradeItem | null>(null);
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false);
  const [symbolFilter, setSymbolFilter] = useState('');

  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const { trades, total, stats, isLoading, fetchTrades, fetchStats } = useTradesStore();
  useEffect(() => {
    localStorage.setItem('tc-theme', theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem('tc-sidebar-collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  const availableAssets = useMemo(
    () => [...new Set([
      ...(trades.length ? trades : !isLoading && !symbolFilter ? dashboardDemoTrades : []).map((trade) => trade.symbol),
      ...(symbolFilter ? [symbolFilter] : []),
    ])].sort(),
    [trades, symbolFilter, isLoading],
  );

  useEffect(() => {
    if (isAuthenticated) {
      fetchTrades({ symbol: symbolFilter || undefined, limit: 1000 });
      fetchStats();
    }
  }, [isAuthenticated, symbolFilter, fetchTrades, fetchStats]);

  const isDemoDashboard = !trades.length && !isLoading;
  const navGroups = [
    { title: '', items: [
      { label: 'Dashboard', displayLabel: 'Dashboard', icon: LayoutDashboard },
    ] },
    { title: 'Analyse Avancée', items: [
      { label: 'Analyse Technique', displayLabel: 'Technique', icon: BarChart3 },
      { label: 'Analyse Psychologique', displayLabel: 'Psychologique', icon: Brain },
    ] },
    { title: 'Trades', items: [
    { label: 'Journal de trades', displayLabel: 'Journal de trades', icon: Activity, count: total || (isDemoDashboard ? dashboardDemoTrades.length : 0) },
      { label: 'Ajouter un trade', displayLabel: 'Ajouter un trade', icon: Plus },
      { label: 'Télécharger les Trades', displayLabel: 'Exporter les trades', icon: Download },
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

  const computedNetPnL = stats?.totalNetPnL ?? 0;
  const computedWinRate = stats?.winRate ?? 0;
  const dashboardTotalTrades = stats?.totalTrades ?? total;
  const averageNetPnL = dashboardTotalTrades > 0
    ? (stats?.totalNetPnL ?? computedNetPnL) / dashboardTotalTrades
    : null;
  const overviewTrades = isDemoDashboard
    ? dashboardDemoTrades.filter((trade) => !symbolFilter || trade.symbol === symbolFilter)
    : trades;
  const openTradeForm = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setTradeToEdit(null);
    setIsTradeModalOpen(true);
  };

  return (
    <div className={`app-shell tc-app-shell h-screen w-screen overflow-hidden flex bg-[#070b12] text-slate-100 antialiased selection:bg-teal-500/30 ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${mobileNavOpen ? 'mobile-nav-open' : ''}`} data-theme={theme}>
      {mobileNavOpen && <button aria-label="Fermer le menu" className="tc-mobile-nav-backdrop" onClick={() => setMobileNavOpen(false)} type="button" />}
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
        <button
          aria-label={sidebarCollapsed ? 'Développer la barre latérale' : 'Réduire la barre latérale'}
          aria-pressed={sidebarCollapsed}
          className="tc-sidebar-toggle"
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          title={sidebarCollapsed ? 'Développer la barre latérale' : 'Réduire la barre latérale'}
          type="button"
        >
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
        <button
          aria-label="Ajouter un trade"
          className="tc-sidebar-add-trade"
          onClick={openTradeForm}
          title="Ajouter un trade"
          type="button"
        >
          <Plus aria-hidden="true" size={16} />
          <span>Ajouter un trade</span>
        </button>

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
                  aria-label={displayLabel}
                  className={`nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 group ${group.title ? 'nested' : ''} ${
                    activeNav === label
                      ? 'active bg-teal-500/12 text-teal-400 border border-teal-500/25 shadow-sm shadow-teal-500/5'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                  key={label}
                  onClick={() => {
                    setMobileNavOpen(false);
                    if (label === 'Connecter un broker') {
                      navigate('/connect-broker');
                      return;
                    }
                    if (label === 'Ajouter un trade' && !isAuthenticated) {
                      navigate('/login');
                      return;
                    }
                    if (label === 'Ajouter un trade') openTradeForm();
                    setActiveNav(label);
                  }}
                  title={displayLabel}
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
          <button
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="tc-mobile-nav-toggle"
            onClick={() => setMobileNavOpen((open) => !open)}
            type="button"
          >
            {mobileNavOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <div className="dashboard-page-title">
            <h1 className="text-lg font-bold text-slate-100 tracking-tight">
              {activeNav === 'Analyse Psychologique'
                ? 'Analyse psychologique avancée'
                : activeNav === 'Analyse Technique'
                  ? 'Analyse Avancée – Technique'
                  : activeNav}
            </h1>
            <p className="text-xs text-slate-400">
              {activeNav === 'Analyse Psychologique'
                ? 'Repérez les émotions qui accompagnent vos trades et renforcez votre discipline.'
                : activeNav === 'Analyse Technique'
                ? 'Toutes vos statistiques et données techniques au même endroit.'
                : activeNav === 'Détail du trade'
                  ? 'Consultez les niveaux et les informations enregistrés pour cette exécution.'
                : 'Vue d’ensemble de votre performance et de votre progression.'}
            </p>
          </div>
          <div className="topbar-actions flex items-center gap-3">
            <div className="tc-header-select tc-period-badge flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300" aria-label="Période : toute l’activité">
              <CalendarDays size={13} className="text-teal-400" />
              <span>Toute l’activité</span>
            </div>

            <label className="tc-header-select tc-asset-select flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300 cursor-pointer hover:border-slate-700 transition-colors">
              <select 
                aria-label="Actif sélectionné" 
                value={symbolFilter || 'Tous les actifs'} 
                onChange={(event) => setSymbolFilter(event.target.value === 'Tous les actifs' ? '' : event.target.value)}
                className="bg-transparent text-slate-200 outline-none cursor-pointer"
              >
                <option className="bg-slate-900">Tous les actifs</option>
                {availableAssets.map((asset) => <option key={asset} className="bg-slate-900">{asset}</option>)}
              </select>
              <ChevronDown size={12} className="text-slate-400" />
            </label>

            <button
              className="icon-button tc-theme-button p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all"
              aria-label={`Activer le thème ${theme === 'dark' ? 'clair' : 'sombre'}`}
              onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
              title={`Activer le thème ${theme === 'dark' ? 'clair' : 'sombre'}`}
              type="button"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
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
              <span className="profile-avatar small flex items-center justify-center w-7 h-7 rounded-lg bg-teal-500/20 text-teal-400 font-bold text-xs border border-teal-500/30">{isAuthenticated ? user?.displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'LN' : 'VI'}</span>
              <div className="flex flex-col text-left">
                <strong className="text-xs font-semibold text-slate-200 leading-tight">{user?.displayName || (isAuthenticated ? 'Lesdy Ntima' : 'Visiteur')}</strong>
                <small className="tc-account-plan text-[10px] text-slate-400">{!isAuthenticated ? 'Aperçu' : user?.plan === 'pro' ? 'Premium' : 'Gratuit'}</small>
              </div>
              <ChevronDown size={12} className="text-slate-400 ml-1" />
            </button>
          </div>
        </header>

        {/* Contenu principal scrollable */}
        <div className="page-content flex-1 overflow-y-auto p-8 custom-scrollbar">
          {activeNav === 'Dashboard' && (
            <DashboardOverview
              trades={overviewTrades}
              isLoading={isLoading}
              isDemo={isDemoDashboard}
              onAddTrade={openTradeForm}
            />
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
                  onClick={openTradeForm}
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
          {activeNav !== 'Dashboard' && activeNav !== 'legacy dashboard' && (
            <Suspense fallback={<div className="workspace-empty">Chargement de votre analyse…</div>}>
              <WorkspacePages
                page={activeNav}
                trades={trades}
                onAddTrade={openTradeForm}
                onNavigate={setActiveNav}
                onSelectTrade={(trade) => {
                  setSelectedTrade(trade);
                  setActiveNav('Détail du trade');
                }}
                onBackToJournal={() => {
                  setSelectedTrade(null);
                  setActiveNav('Journal de trades');
                }}
                selectedTrade={selectedTrade}
              />
            </Suspense>
          )}
        </div>
      </main>

      {!isAiAssistantOpen && (
        <button
          aria-label="Ouvrir l’assistant TradeConnect"
          className="tc-ai-launcher"
          onClick={() => setIsAiAssistantOpen(true)}
          title="Assistant TradeConnect"
          type="button"
        >
          <MessageCircle aria-hidden="true" size={21} />
          <span>Assistant</span>
        </button>
      )}
      {isAiAssistantOpen && (
        <AiAssistantModal
          isAuthenticated={isAuthenticated}
          onClose={() => setIsAiAssistantOpen(false)}
          onSignIn={() => {
            setIsAiAssistantOpen(false);
            navigate('/login');
          }}
        />
      )}
      {/* Modales système */}
      {isTradeModalOpen && (
        <TradeModal
          isOpen={isTradeModalOpen}
          tradeToEdit={tradeToEdit}
          onClose={() => {
            setIsTradeModalOpen(false);
            setTradeToEdit(null);
          }}
        />
      )}
      <RechargeCreditsModal isOpen={isRechargeModalOpen} onClose={() => setIsRechargeModalOpen(false)} />
    </div>
  );
}