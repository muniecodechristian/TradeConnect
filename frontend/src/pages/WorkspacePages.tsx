import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Brain,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Gauge,
  Plus,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import type { TradeItem } from '../store/useTradesStore';
import { useMacroStore } from '../store/useMacroStore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const MarketFlow3D = lazy(() => import('./MarketFlow3D'));

interface WorkspacePagesProps {
  page: string;
  trades: TradeItem[];
  onAddTrade: () => void;
  onNavigate: (page: string) => void;
  onSelectTrade: (trade: TradeItem) => void;
  onBackToJournal: () => void;
  selectedTrade: TradeItem | null;
}

const money = (value: number) =>
  `${value < 0 ? '-$' : '+$'}${Math.abs(value).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="workspace-heading">
      <div>
        <p className="eyebrow"><span className="status-dot" /> TRADE CONNECT · JOURNAL DE TRADING</p>
        <h1>{title}</h1>
        <p className="welcome-subtitle">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function Metric({ label, value, note, icon: Icon, tone = '' }: {
  label: string;
  value: string;
  note: string;
  icon: typeof Activity;
  tone?: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-heading"><span>{label}</span><span className="metric-icon"><Icon size={16} /></span></div>
      <strong className={`metric-value ${tone}`}>{value}</strong>
      <div className="metric-foot">{note}</div>
    </article>
  );
}

function Panel({ title, subtitle, children, className = '' }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel workspace-panel ${className}`}>
      <div className="panel-heading">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      </div>
      {children}
    </section>
  );
}

function BarList({ items }: { items: Array<{ label: string; value: number; color?: string; detail?: string }> }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="workspace-bar-list">
      {items.map((item) => (
        <div className="workspace-bar-row" key={item.label}>
          <div className="workspace-bar-label"><span>{item.label}</span><strong>{item.detail || `${item.value}%`}</strong></div>
          <div className="workspace-bar-track">
            <motion.i
              animate={{ width: `${Math.min(100, Math.max(item.value, 0))}%` }}
              initial={shouldReduceMotion ? false : { width: 0 }}
              style={{ background: item.color }}
              transition={{ duration: 0.75, delay: shouldReduceMotion ? 0 : 0.08, ease: 'easeOut' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

interface ChartPoint {
  label: string;
  detail: string;
  value: number;
}

function AnimatedLineChart({ points, color = '#20d5b0', label }: {
  points: ChartPoint[];
  color?: string;
  label: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const sampledPoints = points.length > 60
    ? Array.from({ length: 60 }, (_, index) => points[Math.round(index * (points.length - 1) / 59)])
    : points;

  if (!sampledPoints.length) return <EmptyState text="Ajoutez des trades pour afficher une courbe basée sur vos résultats." />;

  const values = points.map((point) => point.value);
  let minimum = Math.min(0, ...values);
  let maximum = Math.max(0, ...values);
  if (minimum === maximum) {
    minimum -= 1;
    maximum += 1;
  }
  const range = maximum - minimum;
  const chartPoints = sampledPoints.map((point, index) => ({
    ...point,
    x: 18 + index * (604 / Math.max(sampledPoints.length - 1, 1)),
    y: 18 + ((maximum - point.value) / range) * 164,
  }));
  const linePath = chartPoints.map((point, index) =>
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`,
  ).join(' ');
  const areaPath = `${linePath} L ${chartPoints[chartPoints.length - 1].x} 194 L ${chartPoints[0].x} 194 Z`;
  const formatAxisValue = (value: number) => `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}`;
  const axisValues = [maximum, (maximum + minimum) / 2, minimum];
  const labelIndexes = [...new Set([0, Math.floor((sampledPoints.length - 1) / 2), sampledPoints.length - 1])];

  return (
    <div className="workspace-chart animated-workspace-chart">
      <div aria-hidden="true" className="chart-labels">
        {axisValues.map((value, index) => <span key={`${index}-${value}`}>{formatAxisValue(value)}</span>)}
      </div>
      <svg className="workspace-equity-chart" viewBox="0 0 640 220" preserveAspectRatio="none" role="img" aria-label={label}>
        {[18, 100, 182].map((y) => <line key={y} x1="18" x2="622" y1={y} y2={y} stroke="var(--tc-chart-grid)" strokeDasharray="4 6" />)}
        <motion.path
          animate={{ opacity: 1 }}
          d={areaPath}
          fill={color}
          fillOpacity=".08"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          transition={{ duration: 0.8 }}
        />
        <motion.path
          animate={{ pathLength: 1 }}
          d={linePath}
          fill="none"
          initial={shouldReduceMotion ? false : { pathLength: 0 }}
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
          transition={{ duration: 1.15, ease: 'easeInOut' }}
          vectorEffect="non-scaling-stroke"
        />
        {chartPoints.map((point, index) => (
          <circle key={`${point.label}-${index}`} cx={point.x} cy={point.y} r={index === chartPoints.length - 1 ? 4 : 2.5} fill={color}>
            <title>{`${point.label} · ${point.detail}`}</title>
          </circle>
        ))}
      </svg>
      <div className="animated-chart-dates">
        {labelIndexes.map((index) => <span key={`${index}-${sampledPoints[index].label}`}>{sampledPoints[index].label}</span>)}
      </div>
    </div>
  );
}

function AnimatedDonut({ segments, center, label }: {
  segments: Array<{ label: string; value: number; color: string }>;
  center: ReactNode;
  label: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div aria-label={label} className="workspace-donut-chart" role="img">
      <svg aria-hidden="true" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={radius} fill="none" stroke="var(--tc-chart-grid)" strokeWidth="13" />
        {total > 0 && segments.filter((segment) => segment.value > 0).map((segment) => {
          const length = circumference * segment.value / total;
          const dashOffset = -offset;
          offset += length;
          return (
            <motion.circle
              key={segment.label}
              animate={{ strokeDashoffset: dashOffset }}
              cx="55"
              cy="55"
              fill="none"
              initial={shouldReduceMotion ? false : { strokeDashoffset: circumference }}
              r={radius}
              stroke={segment.color}
              strokeDasharray={`${length} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="butt"
              strokeWidth="13"
              transform="rotate(-90 55 55)"
              transition={{ duration: 0.8, delay: shouldReduceMotion ? 0 : 0.1, ease: 'easeOut' }}
            />
          );
        })}
      </svg>
      <div className="workspace-donut-center">{center}</div>
    </div>
  );
}

const emotionLabels: Record<string, string> = {
  calm: 'Calme',
  confident: 'Confiance',
  fomo: 'FOMO',
  revenge: 'Revenge trading',
  fear: 'Peur',
  greed: 'Appât du gain',
  anxious: 'Stress',
};

const chartColors = ['#21d4b0', '#478fff', '#a16cff', '#ff6582', '#f4a548', '#40b8d8'];
const emotionColors: Record<string, string> = {
  calm: '#43b995',
  confident: '#4d8fe8',
  fomo: '#e5a84d',
  revenge: '#d96b78',
  fear: '#9477d8',
  greed: '#d98b4e',
  anxious: '#6f91a8',
};
const demoTradeSamples: Array<Pick<TradeItem, 'symbol' | 'side' | 'netPnL' | 'emotion' | 'followedPlan' | 'setup' | 'timeframe'>> = [
  { symbol: 'EURUSD', side: 'buy', netPnL: 42, emotion: 'calm', followedPlan: true, setup: 'Order Block', timeframe: '15m' },
  { symbol: 'XAUUSD', side: 'sell', netPnL: 88, emotion: 'confident', followedPlan: true, setup: 'Breakout', timeframe: '1h' },
  { symbol: 'GBPUSD', side: 'buy', netPnL: -35, emotion: 'fomo', followedPlan: false, setup: 'FVG', timeframe: '15m' },
  { symbol: 'EURUSD', side: 'sell', netPnL: 54, emotion: 'calm', followedPlan: true, setup: 'Order Block', timeframe: '1h' },
  { symbol: 'US30', side: 'buy', netPnL: -48, emotion: 'anxious', followedPlan: false, setup: 'Reversal', timeframe: '5m' },
  { symbol: 'XAUUSD', side: 'buy', netPnL: 112, emotion: 'calm', followedPlan: true, setup: 'Breakout', timeframe: '1h' },
  { symbol: 'USDJPY', side: 'sell', netPnL: 36, emotion: 'confident', followedPlan: true, setup: 'FVG', timeframe: '15m' },
  { symbol: 'EURUSD', side: 'buy', netPnL: -62, emotion: 'revenge', followedPlan: false, setup: 'Liquidity sweep', timeframe: '5m' },
  { symbol: 'GBPUSD', side: 'sell', netPnL: 41, emotion: 'calm', followedPlan: true, setup: 'Order Block', timeframe: '15m' },
  { symbol: 'XAUUSD', side: 'sell', netPnL: -55, emotion: 'greed', followedPlan: false, setup: 'Breakout', timeframe: '15m' },
  { symbol: 'NAS100', side: 'buy', netPnL: 94, emotion: 'confident', followedPlan: true, setup: 'Trend pullback', timeframe: '1h' },
  { symbol: 'USDJPY', side: 'buy', netPnL: -27, emotion: 'fear', followedPlan: true, setup: 'Range', timeframe: '15m' },
  { symbol: 'EURUSD', side: 'sell', netPnL: 67, emotion: 'calm', followedPlan: true, setup: 'FVG', timeframe: '1h' },
  { symbol: 'XAUUSD', side: 'buy', netPnL: 123, emotion: 'confident', followedPlan: true, setup: 'Order Block', timeframe: '1h' },
  { symbol: 'GBPUSD', side: 'buy', netPnL: -44, emotion: 'fomo', followedPlan: false, setup: 'Breakout', timeframe: '5m' },
  { symbol: 'NAS100', side: 'sell', netPnL: 76, emotion: 'calm', followedPlan: true, setup: 'Trend pullback', timeframe: '15m' },
];
const demoToday = new Date();
const demoSessionHours = [3, 9, 16, 22];
const demoHoldingHours = [0.5, 5, 72, 240];
const demoTrades: TradeItem[] = demoTradeSamples.map((sample, index) => {
  const openedAt = new Date(
    demoToday.getFullYear(),
    demoToday.getMonth(),
    demoToday.getDate() - (demoTradeSamples.length - index),
    demoSessionHours[index % demoSessionHours.length],
  );

  return {
    ...sample,
    id: `demo-trade-${index + 1}`,
    userId: 'demo-user',
    entryPrice: 1,
    quantity: 1,
    profit: sample.netPnL,
    commission: 0,
    swap: 0,
    openedAt: openedAt.toISOString(),
    closedAt: new Date(openedAt.getTime() + demoHoldingHours[index % demoHoldingHours.length] * 3_600_000).toISOString(),
    source: 'manual',
  };
});
const tradeTimestamp = (trade: TradeItem) => {
  const timestamp = Date.parse(trade.openedAt);
  return Number.isFinite(timestamp) ? timestamp : 0;
};
const tradeDateLabel = (trade: TradeItem, index: number) => {
  const timestamp = tradeTimestamp(trade);
  return timestamp ? new Date(timestamp).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : `Trade ${index + 1}`;
};

function DemoDataNotice() {
  return (
    <div className="workspace-demo-notice" role="status">
      <span className="workspace-demo-dot" />
      <span><strong>Aperçu avec données fictives</strong> · Ces exemples servent uniquement à visualiser les analyses et ne sont pas enregistrés.</span>
    </div>
  );
}

function EmotionTimeline({ trades }: { trades: TradeItem[] }) {
  const recentTrades = useMemo(
    () => [...trades]
      .filter((trade) => Boolean(trade.emotion))
      .sort((a, b) => tradeTimestamp(a) - tradeTimestamp(b))
      .slice(-18),
    [trades],
  );
  const categories: string[] = [...new Set(recentTrades.map((trade) => trade.emotion || ''))];
  if (!recentTrades.length) return <EmptyState text="Ajoutez une émotion à vos trades pour suivre leur évolution dans le temps." />;

  const yForEmotion = (emotion: string) => {
    const index = categories.indexOf(emotion);
    return categories.length === 1 ? 92 : 20 + index * (144 / (categories.length - 1));
  };
  const xForTrade = (index: number) => 112 + index * (510 / Math.max(recentTrades.length - 1, 1));
  const dateLabels = [...new Set([0, Math.floor((recentTrades.length - 1) / 2), recentTrades.length - 1])];

  return (
    <div className="psychology-timeline">
      <div className="psychology-emotion-legend">
        {categories.map((emotion) => (
          <span key={emotion}>
            <i style={{ backgroundColor: emotionColors[emotion] || '#78909c' }} />
            {emotionLabels[emotion] || emotion}
          </span>
        ))}
      </div>
      <svg
        aria-label="Chronologie des émotions renseignées trade par trade"
        className="psychology-timeline-chart"
        preserveAspectRatio="none"
        role="img"
        viewBox="0 0 650 190"
      >
        {categories.map((emotion) => {
          const y = yForEmotion(emotion);
          return (
            <g key={emotion}>
              <line className="psychology-grid-line" x1="106" x2="640" y1={y} y2={y} />
              <text className="psychology-axis-label" textAnchor="end" x="96" y={y + 4}>
                {emotionLabels[emotion] || emotion}
              </text>
            </g>
          );
        })}
        {recentTrades.map((trade, index) => {
          const emotion = trade.emotion || '';
          return (
            <circle
              cx={xForTrade(index)}
              cy={yForEmotion(emotion)}
              fill={emotionColors[emotion] || '#78909c'}
              key={trade.id}
              r="5"
            >
              <title>{`${tradeDateLabel(trade, index)} · ${trade.symbol} · ${emotionLabels[emotion] || emotion} · ${money(trade.netPnL)}`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="psychology-timeline-dates">
        {dateLabels.map((index) => <span key={`${index}-${recentTrades[index].id}`}>{tradeDateLabel(recentTrades[index], index)}</span>)}
      </div>
      <p className="psychology-chart-caption">Chaque point représente une émotion consignée pour un trade. Aucune intensité n’est estimée.</p>
    </div>
  );
}

function BehaviorProfile({ dimensions }: {
  dimensions: Array<{ label: string; value: number | null; note: string; color: string }>;
}) {
  return (
    <div className="psychology-profile">
      {dimensions.map(({ label, value, note, color }) => (
        <div className="psychology-profile-row" key={label}>
          <div className="psychology-profile-heading">
            <strong>{label}</strong>
            <span>{value === null ? '—' : `${value}%`}</span>
          </div>
          <div aria-label={`${label} : ${value === null ? 'données insuffisantes' : `${value}%`}`} className="psychology-profile-track" role="img">
            {value !== null && <span style={{ width: `${value}%`, backgroundColor: color }} />}
          </div>
          <small>{note}</small>
        </div>
      ))}
    </div>
  );
}

function TechnicalRatios({ trades, setups, winRate, lossRate }: {
  trades: TradeItem[];
  setups: number;
  winRate: number | null;
  lossRate: number | null;
}) {
  const declaredTimeframes = trades.filter((trade) => Boolean(trade.timeframe?.trim())).length;
  const declaredSetups = trades.filter((trade) => Boolean(trade.setup?.trim())).length;
  const breakeven = trades.length - trades.filter((trade) => trade.netPnL !== 0).length;
  const ratios = [
    { label: 'Trades gagnants', value: winRate, color: '#2fc7b2', note: `${trades.filter((trade) => trade.netPnL > 0).length} / ${trades.length}` },
    { label: 'Trades perdants', value: lossRate, color: '#f05a83', note: `${trades.filter((trade) => trade.netPnL < 0).length} / ${trades.length}` },
    { label: 'Setup renseigné', value: trades.length ? Math.round(declaredSetups / trades.length * 100) : null, color: '#2699ee', note: `${declaredSetups} / ${trades.length}` },
    { label: 'Timeframe renseigné', value: trades.length ? Math.round(declaredTimeframes / trades.length * 100) : null, color: '#9966eb', note: `${declaredTimeframes} / ${trades.length}` },
    { label: 'À l’équilibre', value: trades.length ? Math.round(breakeven / trades.length * 100) : null, color: '#efb13f', note: `${breakeven} / ${trades.length}` },
  ];

  return (
    <div className="technical-ratios">
      {ratios.map((ratio) => (
        <div className="technical-ratio" key={ratio.label}>
          <AnimatedDonut
            center={<><strong>{ratio.value === null ? '—' : `${ratio.value}%`}</strong></>}
            label={`${ratio.label} : ${ratio.value === null ? 'aucune donnée' : `${ratio.value}%`}`}
            segments={[
              { label: ratio.label, value: ratio.value ?? 0, color: ratio.color },
              { label: 'Reste', value: ratio.value === null ? 0 : 100 - ratio.value, color: 'var(--tc-chart-grid)' },
            ]}
          />
          <span>{ratio.label}</span>
          <small>{ratio.note}</small>
        </div>
      ))}
      <span className="technical-ratios-context">{setups} setup(s) distinct(s) documenté(s)</span>
    </div>
  );
}

function TechnicalKeyCharts({ setups, wins, losses, breakeven, averageWin, averageLoss, grossProfit, grossLoss }: {
  setups: Array<{ label: string; count: number; color: string }>;
  wins: number;
  losses: number;
  breakeven: number;
  averageWin: number | null;
  averageLoss: number | null;
  grossProfit: number;
  grossLoss: number;
}) {
  const setupSegments = setups.slice(0, 5).map((setup) => ({
    label: setup.label,
    value: setup.count,
    color: setup.color,
  }));
  const averageRange = Math.max(averageWin || 0, averageLoss || 0);
  const grossTotal = grossProfit + grossLoss;

  return (
    <div className="technical-key-charts">
      <div className="technical-key-chart">
        <h3>Répartition des setups</h3>
        {setupSegments.length ? <>
          <div className="technical-key-chart-donut">
            <AnimatedDonut
              center={<><strong>{setupSegments.reduce((sum, setup) => sum + setup.value, 0)}</strong><span>trades</span></>}
              label="Répartition des trades par setup renseigné"
              segments={setupSegments}
            />
            <div className="technical-key-legend">
              {setupSegments.map((setup) => (
                <span key={setup.label}><i style={{ backgroundColor: setup.color }} />{setup.label}<strong>{Math.round(setup.value / setupSegments.reduce((sum, item) => sum + item.value, 0) * 100)}%</strong></span>
              ))}
            </div>
          </div>
        </> : <EmptyState text="Renseignez vos setups pour afficher leur répartition." />}
      </div>
      <div className="technical-key-chart">
        <h3>Résultat des trades</h3>
        <div className="technical-key-chart-donut">
          <AnimatedDonut
            center={<><strong>{wins + losses + breakeven}</strong><span>trades</span></>}
            label={`Résultats : ${wins} gagnants, ${losses} perdants et ${breakeven} à l’équilibre`}
            segments={[
              { label: 'Gagnants', value: wins, color: '#2fc7b2' },
              { label: 'Perdants', value: losses, color: '#f05a83' },
              { label: 'Équilibre', value: breakeven, color: '#718096' },
            ]}
          />
          <div className="technical-key-legend">
            <span><i className="is-profit" />Gagnants<strong>{wins}</strong></span>
            <span><i className="is-loss" />Perdants<strong>{losses}</strong></span>
            <span><i className="is-neutral" />Équilibre<strong>{breakeven}</strong></span>
          </div>
        </div>
      </div>
      <div className="technical-key-chart">
        <h3>Ratio gain / perte moyen</h3>
        {averageRange ? <div className="technical-average-bars">
          <div><span>Gain moyen</span><strong>{money(averageWin || 0)}</strong><i><b className="is-profit" style={{ width: `${(averageWin || 0) / averageRange * 100}%` }} /></i></div>
          <div><span>Perte moyenne</span><strong>{money(-(averageLoss || 0))}</strong><i><b className="is-loss" style={{ width: `${(averageLoss || 0) / averageRange * 100}%` }} /></i></div>
        </div> : <EmptyState text="Les gains et pertes seront comparables après vos premiers trades clôturés." />}
      </div>
      <div className="technical-key-chart">
        <h3>Répartition du P&amp;L brut</h3>
        {grossTotal ? <div className="technical-gross-pnl">
          <div className="technical-gross-pnl-bar">
            <i className="is-profit" style={{ width: `${grossProfit / grossTotal * 100}%` }} />
            <i className="is-loss" style={{ width: `${grossLoss / grossTotal * 100}%` }} />
          </div>
          <div><span>Gains<strong>{money(grossProfit)}</strong></span><span>Pertes<strong>{money(-grossLoss)}</strong></span></div>
          <strong className={grossProfit - grossLoss >= 0 ? 'positive' : 'text-red'}>Net {money(grossProfit - grossLoss)}</strong>
        </div> : <EmptyState text="Le P&L apparaîtra dès qu’un trade sera clôturé." />}
      </div>
    </div>
  );
}

function TechnicalInsights({ assets, setups, winRate, profitFactor, maxDrawdown }: {
  assets: Array<{ symbol: string; count: number; pnl: number; rate: number }>;
  setups: Array<{ label: string; count: number; pnl: number; winRate: number; color: string }>;
  winRate: number | null;
  profitFactor: number | null;
  maxDrawdown: number;
}) {
  const bestAsset = [...assets].sort((a, b) => b.pnl - a.pnl)[0];
  const bestSetup = [...setups].filter((setup) => setup.label !== 'Non renseigné').sort((a, b) => b.pnl - a.pnl)[0];
  const weakestSetup = [...setups].filter((setup) => setup.label !== 'Non renseigné').sort((a, b) => a.pnl - b.pnl)[0];

  return (
    <ul className="technical-insights">
      <li>{winRate === null ? 'Ajoutez des trades clôturés pour calculer le taux de réussite.' : `Taux de réussite global : ${winRate}% sur ${assets.reduce((sum, asset) => sum + asset.count, 0)} trade(s).`}</li>
      <li>{bestAsset ? `${bestAsset.symbol} contribue le plus au P&L net (${money(bestAsset.pnl)} sur ${bestAsset.count} trade(s)).` : 'Les résultats par actif apparaîtront après vos premiers trades.'}</li>
      <li>{bestSetup ? `Meilleur setup par P&L net : ${bestSetup.label} (${money(bestSetup.pnl)}, ${bestSetup.winRate}% de trades gagnants).` : 'Renseignez vos setups pour comparer les stratégies.'}</li>
      <li>{weakestSetup && weakestSetup.label !== bestSetup?.label ? `P&L net le plus faible parmi les setups : ${weakestSetup.label} (${money(weakestSetup.pnl)}).` : `Repli maximal observé sur le P&L cumulé : ${money(-maxDrawdown)}.`}</li>
      <li>{profitFactor === null ? 'Le profit factor sera disponible dès qu’une perte sera enregistrée.' : `Profit factor observé : ${profitFactor.toFixed(2)}.`}</li>
    </ul>
  );
}

function TechnicalPage({ trades, isDemo }: { trades: TradeItem[]; isDemo: boolean }) {
  const wins = trades.filter((trade) => trade.netPnL > 0).length;
  const losses = trades.filter((trade) => trade.netPnL < 0).length;
  const winRate = trades.length ? Math.round((wins / trades.length) * 100) : null;
  const lossRate = trades.length ? Math.round((losses / trades.length) * 100) : null;
  const net = trades.reduce((sum, trade) => sum + trade.netPnL, 0);
  const grossProfit = trades.reduce((sum, trade) => sum + Math.max(trade.netPnL, 0), 0);
  const grossLoss = trades.reduce((sum, trade) => sum + Math.abs(Math.min(trade.netPnL, 0)), 0);
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : null;
  const averageWin = wins ? grossProfit / wins : null;
  const averageLoss = losses ? grossLoss / losses : null;
  const riskReward = averageWin !== null && averageLoss ? averageWin / averageLoss : null;
  const orderedTrades = useMemo(() => [...trades].sort((a, b) => tradeTimestamp(a) - tradeTimestamp(b)), [trades]);
  const cumulativePnl = useMemo(() => {
    let runningPnl = 0;
    return orderedTrades.map((trade, index) => {
      runningPnl += trade.netPnL;
      return {
        label: tradeDateLabel(trade, index),
        detail: `${trade.symbol} · ${money(runningPnl)}`,
        value: runningPnl,
      };
    });
  }, [orderedTrades]);
  const maxDrawdown = useMemo(() => {
    let peak = 0;
    let runningPnl = 0;
    let drawdown = 0;
    orderedTrades.forEach((trade) => {
      runningPnl += trade.netPnL;
      peak = Math.max(peak, runningPnl);
      drawdown = Math.max(drawdown, peak - runningPnl);
    });
    return drawdown;
  }, [orderedTrades]);
  const assets = useMemo(() => {
    const groups = new Map<string, { count: number; pnl: number; wins: number }>();
    trades.forEach((trade) => {
      const current = groups.get(trade.symbol) || { count: 0, pnl: 0, wins: 0 };
      groups.set(trade.symbol, {
        count: current.count + 1,
        pnl: current.pnl + trade.netPnL,
        wins: current.wins + Number(trade.netPnL > 0),
      });
    });
    return [...groups.entries()].map(([symbol, data]) => ({
      symbol,
      count: data.count,
      pnl: data.pnl,
      rate: Math.round(data.wins / data.count * 100),
    })).sort((a, b) => b.pnl - a.pnl);
  }, [trades]);
  const setups = useMemo(() => {
    const groups = new Map<string, { count: number; wins: number; losses: number; grossProfit: number; grossLoss: number; pnl: number }>();
    trades.forEach((trade) => {
      const name = trade.setup?.trim();
      if (!name) return;
      const current = groups.get(name) || { count: 0, wins: 0, losses: 0, grossProfit: 0, grossLoss: 0, pnl: 0 };
      groups.set(name, {
        count: current.count + 1,
        wins: current.wins + Number(trade.netPnL > 0),
        losses: current.losses + Number(trade.netPnL < 0),
        grossProfit: current.grossProfit + Math.max(trade.netPnL, 0),
        grossLoss: current.grossLoss + Math.abs(Math.min(trade.netPnL, 0)),
        pnl: current.pnl + trade.netPnL,
      });
    });
    return [...groups.entries()].map(([label, data], index) => ({
      label,
      count: data.count,
      pnl: data.pnl,
      winRate: Math.round(data.wins / data.count * 100),
      riskReward: data.losses && data.wins
        ? (data.grossProfit / data.wins) / (data.grossLoss / data.losses)
        : null,
      color: chartColors[index % chartColors.length],
    })).sort((a, b) => b.pnl - a.pnl);
  }, [trades]);
  const timeframeStats = useMemo(() => {
    const groups = new Map<string, { count: number; wins: number; pnl: number }>();
    trades.forEach((trade) => {
      const timeframe = trade.timeframe?.trim();
      if (!timeframe) return;
      const current = groups.get(timeframe) || { count: 0, wins: 0, pnl: 0 };
      groups.set(timeframe, {
        count: current.count + 1,
        wins: current.wins + Number(trade.netPnL > 0),
        pnl: current.pnl + trade.netPnL,
      });
    });
    return [...groups.entries()].map(([label, stats]) => ({
      label,
      ...stats,
      winRate: Math.round(stats.wins / stats.count * 100),
    })).sort((a, b) => b.pnl - a.pnl);
  }, [trades]);
  const weekdayStats = useMemo(() => {
    const labels = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const groups = labels.map((label) => ({ label, count: 0, wins: 0, pnl: 0 }));
    trades.forEach((trade) => {
      const date = new Date(trade.openedAt);
      if (Number.isNaN(date.getTime())) return;
      const group = groups[date.getDay()];
      group.count += 1;
      group.wins += Number(trade.netPnL > 0);
      group.pnl += trade.netPnL;
    });
    return groups.filter((day) => day.count).map((day) => ({
      ...day,
      winRate: Math.round(day.wins / day.count * 100),
    })).sort((a, b) => ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].indexOf(a.label)
      - ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].indexOf(b.label));
  }, [trades]);
  const sessionStats = useMemo(() => {
    const sessions = [
      { label: 'Asie · UTC 00–07', start: 0, end: 7, count: 0, wins: 0, pnl: 0 },
      { label: 'Londres · UTC 07–13', start: 7, end: 13, count: 0, wins: 0, pnl: 0 },
      { label: 'New York · UTC 13–21', start: 13, end: 21, count: 0, wins: 0, pnl: 0 },
      { label: 'Hors session · UTC 21–24', start: 21, end: 24, count: 0, wins: 0, pnl: 0 },
    ];
    trades.forEach((trade) => {
      const timestamp = Date.parse(trade.openedAt);
      if (!Number.isFinite(timestamp)) return;
      const hour = new Date(timestamp).getUTCHours();
      const session = sessions.find((item) => hour >= item.start && hour < item.end);
      if (!session) return;
      session.count += 1;
      session.wins += Number(trade.netPnL > 0);
      session.pnl += trade.netPnL;
    });
    return sessions.filter((session) => session.count).map(({ label, count, wins: sessionWins, pnl }) => ({
      label: label.split(' ·')[0],
      count,
      pnl,
      winRate: Math.round(sessionWins / count * 100),
    }));
  }, [trades]);
  const holdingStats = useMemo(() => {
    const buckets = [
      { label: 'Scalping · ≤ 1 h', maxHours: 1, count: 0, wins: 0, pnl: 0 },
      { label: 'Intraday · ≤ 24 h', maxHours: 24, count: 0, wins: 0, pnl: 0 },
      { label: 'Swing · ≤ 7 j', maxHours: 168, count: 0, wins: 0, pnl: 0 },
      { label: 'Position · > 7 j', maxHours: Infinity, count: 0, wins: 0, pnl: 0 },
    ];
    trades.forEach((trade) => {
      if (!trade.closedAt) return;
      const duration = Date.parse(trade.closedAt) - Date.parse(trade.openedAt);
      if (!Number.isFinite(duration) || duration < 0) return;
      const hours = duration / 3_600_000;
      const bucket = buckets.find((item) => hours <= item.maxHours);
      if (!bucket) return;
      bucket.count += 1;
      bucket.wins += Number(trade.netPnL > 0);
      bucket.pnl += trade.netPnL;
    });
    return buckets.filter((bucket) => bucket.count).map(({ label, count, wins: bucketWins, pnl }) => ({
      label: label.split(' ·')[0],
      count,
      pnl,
      winRate: Math.round(bucketWins / count * 100),
    }));
  }, [trades]);
  const directionStats = (['buy', 'sell'] as const).map((side) => {
    const sideTrades = trades.filter((trade) => trade.side === side);
    return {
      label: side === 'buy' ? 'Acheteur' : 'Vendeur',
      count: sideTrades.length,
      color: side === 'buy' ? '#24c9b5' : '#f05a83',
    };
  });
  const assetCount = assets.reduce((sum, asset) => sum + asset.count, 0);
  const breakeven = trades.length - wins - losses;
  const averageTrade = trades.length ? net / trades.length : null;

  return (
    <div className="workspace-page technical-page">
      {isDemo && <DemoDataNotice />}
      <div className="metrics-grid workspace-metrics six-metrics technical-metrics">
        <Metric label="Winrate global" value={winRate === null ? '—' : `${winRate}%`} note={`${wins} gagnants · ${losses} perdants`} icon={Target} tone={winRate === null ? '' : 'positive'} />
        <Metric label="Ratio gain / perte" value={riskReward === null ? '—' : riskReward.toFixed(2)} note="Gain moyen ÷ perte moyenne" icon={TrendingUp} />
        <Metric label="Profit factor" value={profitFactor === null ? '—' : profitFactor.toFixed(2)} note="Gains bruts ÷ pertes brutes" icon={BarChart3} tone={profitFactor !== null && profitFactor >= 1 ? 'positive' : ''} />
        <Metric label="Trades analysés" value={`${trades.length}`} note={isDemo ? 'Exemple de démonstration' : 'Trades du journal'} icon={Activity} />
        <Metric label="P&amp;L moyen / trade" value={averageTrade === null ? '—' : money(averageTrade)} note="P&amp;L net ÷ trades analysés" icon={SlidersHorizontal} tone={averageTrade === null ? '' : averageTrade >= 0 ? 'positive' : 'text-red'} />
        <Metric label="Repli maximal" value={trades.length ? money(-maxDrawdown) : '—'} note="Sur P&amp;L cumulé · pas un risque en %" icon={TrendingDown} tone={maxDrawdown ? 'text-red' : ''} />
      </div>

      <div className="workspace-grid technical-overview-grid">
        <Panel title="Performance du compte" subtitle="P&amp;L net cumulé · trades ordonnés chronologiquement">
          <div className="technical-chart-summary">
            <strong className={net >= 0 ? 'positive' : 'text-red'}>{trades.length ? money(net) : '—'}</strong>
            <span>{trades.length} trade(s) · {isDemo ? 'aperçu de démonstration' : 'toute l’activité'}</span>
          </div>
          <AnimatedLineChart
            color="#24c9b5"
            label="Évolution chronologique du P&L net cumulé"
            points={cumulativePnl}
          />
        </Panel>
        <Panel title="Répartition des trades par direction" subtitle="Achats et ventes enregistrés">
          <div className="workspace-donut-layout">
            <AnimatedDonut
              center={<><strong>{trades.length}</strong><span>trades</span></>}
              label={`Répartition de ${directionStats[0].count} trades acheteurs et ${directionStats[1].count} trades vendeurs`}
              segments={[
                { label: 'Acheteur', value: directionStats[0].count, color: '#24c9b5' },
                { label: 'Vendeur', value: directionStats[1].count, color: '#f05a83' },
              ]}
            />
            <div className="workspace-donut-legend">
              {directionStats.map((side) => (
                <span key={side.label}><i style={{ background: side.color }} />{side.label}<strong>{side.count} · {trades.length ? Math.round(side.count / trades.length * 100) : 0}%</strong></span>
              ))}
            </div>
          </div>
        </Panel>
        <Panel title="Répartition par actif" subtitle="Part des trades par marché">
          {assets.length
            ? <BarList items={assets.slice(0, 5).map((asset, index) => ({
              label: asset.symbol,
              value: assetCount ? asset.count / assetCount * 100 : 0,
              detail: `${assetCount ? Math.round(asset.count / assetCount * 100) : 0}% · ${asset.count} trades`,
              color: ['#f1a83b', '#229de8', '#9870ed', '#e34b9b', '#24c9b5'][index % 5],
            }))} />
            : <EmptyState text="Aucun actif à analyser pour le moment." />}
        </Panel>
      </div>

      <div className="workspace-grid technical-breakdown-grid">
        <Panel title="Meilleurs setups" subtitle="Nombre de trades · ratio moyen · winrate">
          {setups.length ? <div className="workspace-table-wrap"><table className="workspace-table technical-setups-table">
            <thead><tr><th>Setup</th><th>Trades</th><th>R/R moyen</th><th>Winrate</th></tr></thead>
            <tbody>{setups.slice(0, 5).map((setup) => (
              <tr key={setup.label}>
                <td><span className="technical-setup-name"><i style={{ backgroundColor: setup.color }} />{setup.label}</span></td>
                <td>{setup.count}</td>
                <td>{setup.riskReward === null ? '—' : setup.riskReward.toFixed(2)}</td>
                <td>{setup.winRate}%</td>
              </tr>
            ))}</tbody>
          </table></div> : <EmptyState text="Renseignez le setup lors de l’ajout d’un trade pour comparer vos stratégies." />}
        </Panel>
        <Panel title="Performance par session" subtitle="Plages UTC indicatives · horaires d’ouverture">
          {sessionStats.length ? <BarList items={sessionStats.map((session, index) => ({
            label: session.label,
            value: session.winRate,
            detail: `${session.winRate}% · ${session.count} trades`,
            color: ['#299be8', '#f0a83b', '#9966eb', '#718096'][index],
          }))} /> : <EmptyState text="Renseignez les dates d’ouverture pour comparer les sessions." />}
        </Panel>
        <Panel title="Performance par jour de la semaine" subtitle="Winrate selon le jour d’ouverture">
          {weekdayStats.length ? <BarList items={weekdayStats.map((day, index) => ({
            label: day.label,
            value: day.winRate,
            detail: `${day.winRate}% · ${day.count} trades`,
            color: chartColors[index % chartColors.length],
          }))} /> : <EmptyState text="Aucune date exploitable dans les trades du journal." />}
        </Panel>
        <Panel title="P&amp;L par durée de trade" subtitle="Durée calculée depuis les dates d’ouverture et clôture">
          {holdingStats.length ? <BarList items={holdingStats.map((holding, index) => ({
            label: holding.label,
            value: holding.winRate,
            detail: `${holding.winRate}% · ${holding.count} · ${money(holding.pnl)}`,
            color: ['#26c8b3', '#299be8', '#9966eb', '#f1a83b'][index],
          }))} /> : <EmptyState text="Ajoutez une date de clôture pour comparer les durées de détention." />}
        </Panel>
      </div>

      <div className="workspace-grid technical-insight-grid">
        <Panel title="Analyse des pourcentages" subtitle="Parts calculées sur les trades du journal">
          <TechnicalRatios trades={trades} setups={setups.length} winRate={winRate} lossRate={lossRate} />
        </Panel>
        <Panel title="Chronologie des trades" subtitle="Dernières opérations du journal">
          {orderedTrades.length ? <div className="workspace-table-wrap"><table className="workspace-table technical-trade-table">
            <thead><tr><th>Date</th><th>Actif</th><th>Direction</th><th>Setup</th><th>P&amp;L net</th></tr></thead>
            <tbody>{[...orderedTrades].reverse().slice(0, 7).map((trade, index) => (
              <tr key={trade.id}>
                <td>{tradeDateLabel(trade, index)}</td>
                <td><strong>{trade.symbol}</strong></td>
                <td><span className={`technical-side ${trade.side}`}>{trade.side === 'buy' ? 'Achat' : 'Vente'}</span></td>
                <td>{trade.setup || '—'}</td>
                <td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td>
              </tr>
            ))}</tbody>
          </table></div> : <EmptyState text="Votre chronologie apparaîtra après vos premiers trades." />}
        </Panel>
        <Panel title="Timeframes & corrélations" subtitle="Résultats du journal · corrélation indisponible">
          {timeframeStats.length
            ? <BarList items={timeframeStats.slice(0, 4).map((timeframe, index) => ({
              label: timeframe.label,
              value: timeframe.winRate,
              detail: `${timeframe.winRate}% · ${timeframe.count} trades`,
              color: chartColors[index % chartColors.length],
            }))} />
            : <EmptyState text="Renseignez le timeframe pour comparer les résultats par unité." />}
          <div className="technical-unavailable">
            <span aria-hidden="true">—</span>
            <p>Corrélation des actifs non calculable : aucune série de prix synchronisée dans le journal.</p>
          </div>
        </Panel>
      </div>

      <div className="workspace-grid technical-bottom-grid">
        <Panel title="Graphiques techniques clés" subtitle="Répartition des setups, résultats, gains et pertes">
          <TechnicalKeyCharts
            setups={setups}
            wins={wins}
            losses={losses}
            breakeven={breakeven}
            averageWin={averageWin}
            averageLoss={averageLoss}
            grossProfit={grossProfit}
            grossLoss={grossLoss}
          />
        </Panel>
        <Panel title="Insights techniques" subtitle="Synthèse issue des trades enregistrés">
          <TechnicalInsights assets={assets} setups={setups} winRate={winRate} profitFactor={profitFactor} maxDrawdown={maxDrawdown} />
          <p className="technical-method-note">Le risque moyen en % du capital n’est pas calculable sans le capital de référence et le risque initial de chaque trade.</p>
        </Panel>
      </div>
    </div>
  );
}

function PsychologyPage({ trades, isDemo }: { trades: TradeItem[]; isDemo: boolean }) {
  const emotionalTrades = useMemo(() => trades.filter((trade) => Boolean(trade.emotion)), [trades]);
  const plannedTrades = useMemo(
    () => trades.filter((trade) => trade.followedPlan !== null && trade.followedPlan !== undefined),
    [trades],
  );
  const followedPlan = plannedTrades.filter((trade) => trade.followedPlan).length;
  const planRate = plannedTrades.length ? Math.round(followedPlan / plannedTrades.length * 100) : null;
  const emotionStats = useMemo(() => {
    const groups = new Map<string, { count: number; pnl: number; wins: number }>();
    emotionalTrades.forEach((trade) => {
      const emotion = trade.emotion || 'calm';
      const current = groups.get(emotion) || { count: 0, pnl: 0, wins: 0 };
      groups.set(emotion, {
        count: current.count + 1,
        pnl: current.pnl + trade.netPnL,
        wins: current.wins + Number(trade.netPnL > 0),
      });
    });
    return [...groups.entries()].map(([emotion, data]) => ({
      emotion,
      label: emotionLabels[emotion] || emotion,
      count: data.count,
      pnl: data.pnl,
      averagePnl: data.pnl / data.count,
      winRate: Math.round(data.wins / data.count * 100),
      color: emotionColors[emotion] || '#78909c',
    })).sort((a, b) => b.count - a.count);
  }, [emotionalTrades]);
  const emotionTotals = emotionalTrades.reduce<Record<string, number>>((counts, trade) => {
    const emotion = trade.emotion || '';
    counts[emotion] = (counts[emotion] || 0) + 1;
    return counts;
  }, {});
  const emotionRate = (count: number) => emotionalTrades.length ? Math.round(count / emotionalTrades.length * 100) : null;
  const impulsiveCount = emotionalTrades.filter((trade) => ['fomo', 'revenge', 'greed'].includes(trade.emotion || '')).length;
  const stressCount = emotionalTrades.filter((trade) => ['anxious', 'fear'].includes(trade.emotion || '')).length;
  const fomoRate = emotionRate(emotionTotals.fomo || 0);
  const stressRate = emotionRate(stressCount);
  const revengeRate = emotionRate(emotionTotals.revenge || 0);
  const nonImpulsiveRate = emotionRate(emotionalTrades.length - impulsiveCount);
  const disciplineIndex = planRate === null
    ? nonImpulsiveRate
    : nonImpulsiveRate === null
      ? planRate
      : Math.round((planRate + nonImpulsiveRate) / 2);
  const emotionalJournalRate = trades.length
    ? Math.round(emotionalTrades.length / trades.length * 100)
    : null;
  const composedTrades = emotionalTrades.filter((trade) => ['calm', 'confident'].includes(trade.emotion || ''));
  const composedWins = composedTrades.filter((trade) => trade.netPnL > 0).length;
  const composedWinRate = composedTrades.length
    ? Math.round(composedWins / composedTrades.length * 100)
    : null;
  const orderedPlannedTrades = useMemo(
    () => [...plannedTrades].sort((a, b) => tradeTimestamp(a) - tradeTimestamp(b)),
    [plannedTrades],
  );
  const disciplineSeries = useMemo(() => {
    let respected = 0;
    return orderedPlannedTrades.map((trade, index) => {
      respected += Number(trade.followedPlan);
      const rate = respected / (index + 1) * 100;
      return {
        label: tradeDateLabel(trade, index),
        detail: `${trade.symbol} · ${Math.round(rate)}% de respect du plan`,
        value: rate,
      };
    });
  }, [orderedPlannedTrades]);
  const emotionSegments = emotionStats.map((emotion) => ({
    label: emotion.label,
    value: emotion.count,
    color: emotion.color,
  }));
  const latestEmotionalTrades = [...emotionalTrades]
    .sort((a, b) => tradeTimestamp(b) - tradeTimestamp(a))
    .slice(0, 7);
  const profileDimensions = [
    {
      label: 'Respect du plan',
      value: planRate,
      note: plannedTrades.length ? `${followedPlan} / ${plannedTrades.length} trades renseignés` : 'Aucun plan renseigné',
      color: '#4d8fe8',
    },
    {
      label: 'Contrôle émotionnel',
      value: nonImpulsiveRate,
      note: emotionalTrades.length ? `${emotionalTrades.length - impulsiveCount} trade(s) sans impulsivité` : 'Aucune émotion renseignée',
      color: '#43b995',
    },
    {
      label: 'Suivi émotionnel',
      value: emotionalJournalRate,
      note: `${emotionalTrades.length} / ${trades.length} trades annotés`,
      color: '#9477d8',
    },
    {
      label: 'Résultats · calme / confiance',
      value: composedWinRate,
      note: composedTrades.length ? `${composedWins} / ${composedTrades.length} trades gagnants` : 'Aucun trade calme ou confiant renseigné',
      color: '#e5a84d',
    },
  ];

  return (
    <div className="workspace-page psychology-page">
      {isDemo && <DemoDataNotice />}
      <div className="metrics-grid workspace-metrics six-metrics psychology-metrics">
        <Metric label="Indice de discipline" value={disciplineIndex === null ? '—' : `${disciplineIndex}%`} note="Respect du plan et contrôle émotionnel" icon={Target} tone={disciplineIndex === null ? '' : 'positive'} />
        <Metric label="Taux de FOMO" value={fomoRate === null ? '—' : `${fomoRate}%`} note={`${emotionTotals.fomo || 0} trade(s) concernés`} icon={Brain} />
        <Metric label="Niveau de stress" value={stressRate === null ? '—' : `${stressRate}%`} note={`${stressCount} trade(s) avec stress ou peur`} icon={Activity} />
        <Metric label="Revenge trading" value={revengeRate === null ? '—' : `${revengeRate}%`} note={`${emotionTotals.revenge || 0} trade(s) concernés`} icon={ArrowUpRight} />
        <Metric label="Respect du plan" value={planRate === null ? '—' : `${planRate}%`} note={`${followedPlan} / ${plannedTrades.length} trades renseignés`} icon={Shield} tone={planRate === null ? '' : 'positive'} />
        <Metric label="Contrôle émotionnel" value={nonImpulsiveRate === null ? '—' : `${nonImpulsiveRate}%`} note="Sans FOMO, revenge ni appât du gain" icon={CalendarDays} />
      </div>

      <div className="workspace-grid psychology-overview-grid">
        <Panel title="Évolution de l’état émotionnel" subtitle={`${emotionalTrades.length} trade(s) annoté(s), par ordre chronologique`}>
          <EmotionTimeline trades={emotionalTrades} />
        </Panel>
        <Panel title="Répartition des émotions" subtitle={`${emotionalTrades.length} trade(s) avec une émotion renseignée`}>
          {emotionStats.length ? (
            <div className="workspace-donut-layout">
              <AnimatedDonut
                center={<><strong>{emotionalTrades.length}</strong><span>trades annotés</span></>}
                label="Répartition des émotions renseignées dans le journal"
                segments={emotionSegments}
              />
              <div className="workspace-donut-legend">
                {emotionStats.map((emotion) => (
                  <span key={emotion.emotion}><i style={{ background: emotion.color }} />{emotion.label}<strong>{emotionRate(emotion.count)}%</strong></span>
                ))}
              </div>
            </div>
          ) : <EmptyState text="Renseignez votre émotion dans vos trades pour afficher la répartition." />}
        </Panel>
        <Panel title="Résultats associés aux émotions" subtitle="Fréquence, taux gagnant et résultat moyen par émotion">
          {emotionStats.length ? <div className="psychology-emotion-results">
            {emotionStats.slice(0, 5).map((emotion) => (
              <div className="psychology-emotion-row" key={emotion.emotion}>
                <div className="psychology-emotion-row-heading">
                  <span><i style={{ backgroundColor: emotion.color }} />{emotion.label}</span>
                  <strong>{emotion.count} trade(s)</strong>
                </div>
                <div className="psychology-emotion-track">
                  <span style={{ width: `${emotionRate(emotion.count)}%`, backgroundColor: emotion.color }} />
                </div>
                <small>{emotion.winRate}% gagnants · {money(emotion.averagePnl)} en moyenne</small>
              </div>
            ))}
          </div> : <EmptyState text="Les résultats par émotion seront disponibles dès que vous les renseignerez dans le journal." />}
        </Panel>
      </div>

      <div className="workspace-grid psychology-detail-grid">
        <Panel className="psychology-journal-panel" title="Journal émotionnel" subtitle="Les dernières émotions consignées, sans estimation d’intensité">
          {latestEmotionalTrades.length ? <div className="workspace-table-wrap"><table className="workspace-table psychology-journal-table">
            <thead><tr><th>Date</th><th>Actif</th><th>Émotion</th><th>Plan</th><th>Résultat</th></tr></thead>
            <tbody>{latestEmotionalTrades.map((trade) => (
              <tr key={trade.id}>
                <td>{tradeDateLabel(trade, 0)}</td>
                <td><strong>{trade.symbol}</strong></td>
                <td><span className="psychology-emotion-cell"><i style={{ backgroundColor: emotionColors[trade.emotion || ''] || '#78909c' }} />{emotionLabels[trade.emotion || ''] || 'Non renseignée'}</span></td>
                <td>{trade.followedPlan === null || trade.followedPlan === undefined ? '—' : trade.followedPlan ? 'Respecté' : 'Non respecté'}</td>
                <td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td>
              </tr>
            ))}</tbody>
          </table></div> : <EmptyState text="Votre journal émotionnel apparaîtra dès que vous aurez enregistré une émotion." />}
        </Panel>

        <Panel title="Évolution de la discipline" subtitle="Respect cumulé du plan parmi les trades renseignés">
          <AnimatedLineChart
            color="#4d8fe8"
            label="Évolution du taux cumulé de respect du plan de trading"
            points={disciplineSeries}
          />
        </Panel>

        <Panel title="Profil comportemental" subtitle="Mesures calculées à partir des champs renseignés">
          <BehaviorProfile dimensions={profileDimensions} />
        </Panel>
      </div>

      <div className="workspace-grid thirds psychology-summary-grid">
        <Panel title="État de discipline" subtitle="Basé uniquement sur les trades avec un plan renseigné">
          <div className="discipline-score">
            {planRate !== null
              ? <AnimatedDonut
                center={<><strong>{planRate}%</strong><span>plan suivi</span></>}
                label={`Plan respecté dans ${followedPlan} trades sur ${plannedTrades.length}`}
                segments={[
                  { label: 'Plan respecté', value: followedPlan, color: '#21d4b0' },
                  { label: 'Plan non respecté', value: plannedTrades.length - followedPlan, color: '#ff6582' },
                ]}
              />
              : <div className="workspace-no-score"><Target size={19} /><span>—</span></div>}
            <div>
              <strong>{planRate === null ? 'Données insuffisantes' : planRate >= 70 ? 'Bonne régularité' : 'Discipline à renforcer'}</strong>
              <p>{plannedTrades.length ? `${followedPlan} sur ${plannedTrades.length} trades documentés ont respecté le plan.` : 'Indiquez si votre plan a été respecté pour suivre cet indicateur.'}</p>
            </div>
          </div>
          <div className="discipline-tip"><Target size={16} /><span>Les résultats ne portent que sur les trades où le respect du plan a été indiqué.</span></div>
        </Panel>
        <Panel title="Qualité du journal" subtitle="Complétude des informations saisies">
          <BarList items={[
            { label: 'Trades avec émotion', value: emotionalJournalRate ?? 0, detail: `${emotionalTrades.length} / ${trades.length}`, color: '#9477d8' },
            { label: 'Trades avec plan indiqué', value: trades.length ? Math.round(plannedTrades.length / trades.length * 100) : 0, detail: `${plannedTrades.length} / ${trades.length}`, color: '#4d8fe8' },
            { label: 'Plan respecté', value: planRate ?? 0, detail: planRate === null ? '—' : `${planRate}%`, color: '#43b995' },
          ]} />
        </Panel>
        <Panel title="À retenir" subtitle="Lecture factuelle de vos données récentes">
          <div className="psychology-insights">
            <p>
              {emotionStats.length
                ? <><strong>{emotionStats[0].label}</strong> est l’émotion la plus souvent renseignée ({emotionStats[0].count} trade(s)).</>
                : 'Aucune émotion n’a encore été consignée.'}
            </p>
            <p>
              {composedTrades.length
                ? <>En état de calme ou de confiance, {composedWins} trade(s) sur {composedTrades.length} sont gagnants.</>
                : 'Renseignez votre état émotionnel pour comparer les résultats selon le contexte.'}
            </p>
            <p>
              {planRate === null
                ? 'Indiquez le respect du plan pour suivre votre régularité.'
                : `Le plan est respecté sur ${followedPlan} des ${plannedTrades.length} trades documentés.`}
            </p>
          </div>
        </Panel>
      </div>
      <p className="psychology-method-note">Les indicateurs décrivent uniquement les émotions et le respect du plan consignés dans le journal. Ils ne mesurent pas l’intensité émotionnelle.</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="workspace-empty"><Activity size={20} /><span>{text}</span></div>;
}

function JournalCalendar({ trades }: { trades: TradeItem[] }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const monthStart = month;
  const mondayOffset = (monthStart.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const calendarDays = Array.from({ length: Math.ceil((mondayOffset + daysInMonth) / 7) * 7 }, (_, index) => {
    const day = index - mondayOffset + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
  const dailyResults = trades.reduce<Record<string, { pnl: number; count: number }>>((results, trade) => {
    const date = new Date(trade.closedAt || trade.openedAt);
    if (!Number.isFinite(date.getTime())) return results;
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const day = results[key] || { pnl: 0, count: 0 };
    day.pnl += trade.netPnL;
    day.count += 1;
    results[key] = day;
    return results;
  }, {});
  const monthLabel = month.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <div className="journal-calendar">
      <div className="journal-calendar-heading">
        <span className="journal-section-kicker">ACTIVITÉ DU MOIS</span>
        <div>
          <button aria-label="Mois précédent" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} type="button"><ChevronLeft size={13} /></button>
          <strong>{monthLabel}</strong>
          <button aria-label="Mois suivant" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} type="button"><ChevronRight size={13} /></button>
        </div>
      </div>
      <div className="journal-calendar-grid" role="grid" aria-label={`Résultats journaliers, ${monthLabel}`}>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
          <span className="journal-calendar-weekday" key={`${day}-${index}`} role="columnheader">{day}</span>
        ))}
        {calendarDays.map((day, index) => {
          if (day === null) return <span aria-hidden="true" className="journal-calendar-empty" key={`empty-${index}`} />;
          const result = dailyResults[`${month.getFullYear()}-${month.getMonth()}-${day}`];
          const tone = !result ? 'quiet' : result.pnl > 0 ? 'gain' : result.pnl < 0 ? 'loss' : 'flat';
          const label = result
            ? `${day} ${monthLabel} · ${result.count} trade(s) · ${money(result.pnl)}`
            : `${day} ${monthLabel} · aucun trade`;
          return (
            <span aria-label={label} className={`journal-calendar-day ${tone}`} key={day} role="gridcell" title={label}>
              <span>{day}</span>
              {result && <small>{money(result.pnl)}</small>}
            </span>
          );
        })}
      </div>
      <div className="journal-calendar-legend"><span><i className="gain" />Profit</span><span><i className="loss" />Perte</span><span><i className="quiet" />Sans trade</span></div>
      <p className="journal-calendar-note">Résultat net par jour de clôture</p>
    </div>
  );
}

function TradeDetailsPage({ trade, onBack }: { trade: TradeItem; onBack: () => void }) {
  const openedAt = new Date(trade.openedAt);
  const closedAt = trade.closedAt ? new Date(trade.closedAt) : null;
  const isClosed = Boolean(trade.closedAt);
  const sideLabel = trade.side === 'buy' ? 'Long' : 'Short';
  const priceFormatter = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  const durationMs = closedAt ? closedAt.getTime() - openedAt.getTime() : null;
  const durationLabel = durationMs === null
    ? 'En cours'
    : durationMs < 0
      ? '—'
      : durationMs >= 86_400_000
        ? `${Math.floor(durationMs / 86_400_000)} j ${Math.floor(durationMs % 86_400_000 / 3_600_000)} h`
        : durationMs >= 3_600_000
          ? `${Math.floor(durationMs / 3_600_000)} h ${Math.floor(durationMs % 3_600_000 / 60_000)} min`
          : `${Math.max(1, Math.floor(durationMs / 60_000))} min`;
  const prices = [trade.entryPrice, ...(trade.exitPrice === undefined ? [] : [trade.exitPrice])];
  const minimum = Math.min(...prices);
  const maximum = Math.max(...prices);
  const padding = Math.max((maximum - minimum) * 0.3, Math.abs(maximum) * 0.002, 0.0001);
  const chartMinimum = minimum - padding;
  const chartRange = maximum - minimum + padding * 2;
  const entryY = 30 + ((chartMinimum + chartRange - trade.entryPrice) / chartRange) * 240;
  const exitY = trade.exitPrice === undefined
    ? null
    : 30 + ((chartMinimum + chartRange - trade.exitPrice) / chartRange) * 240;

  return (
    <div className="workspace-page trade-detail-page">
      <button className="trade-detail-back" onClick={onBack} type="button"><ArrowLeft size={15} /> Retour au journal</button>
      <div className="trade-detail-heading">
        <div>
          <p className="trade-detail-kicker"><span /> TRADECONNECT <i /> DÉTAIL D’EXÉCUTION</p>
          <h1>{trade.symbol}<span className={`journal-side ${trade.side}`}>{sideLabel}</span></h1>
          <p>{openedAt.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })} · {trade.setup || 'Setup non renseigné'} · {trade.timeframe || 'Timeframe non renseigné'}</p>
        </div>
        <span className={`trade-detail-status ${isClosed ? 'closed' : 'open'}`}>{isClosed ? 'Clôturé' : 'Ouvert'}</span>
      </div>

      <div className="trade-detail-marketbar">
        <div><span>ACTIF</span><strong>{trade.symbol}</strong></div>
        <div><span>DIRECTION</span><strong className={trade.side === 'buy' ? 'positive' : 'text-red'}>{sideLabel}</strong></div>
        <div><span>RÉSULTAT NET</span><strong className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</strong></div>
        <div><span>TAILLE</span><strong>{trade.quantity}</strong></div>
        <div><span>STATUT</span><strong>{isClosed ? 'Terminé' : 'En cours'}</strong></div>
      </div>

      <div className="trade-detail-main-grid">
        <Panel title={`${trade.symbol} · ${trade.timeframe || 'Trade'}`} subtitle="Niveaux réellement enregistrés pour cette exécution" className="trade-detail-chart-panel">
          <div className="trade-detail-chart-legend">
            <span><i className="entry" /> Entrée <b>{priceFormatter.format(trade.entryPrice)}</b></span>
            {trade.exitPrice !== undefined && <span><i className="exit" /> Sortie <b>{priceFormatter.format(trade.exitPrice)}</b></span>}
          </div>
          <div className="trade-detail-chart">
            <div className="trade-detail-price-axis" aria-hidden="true">
              <span>{priceFormatter.format(chartMinimum + chartRange)}</span>
              <span>{priceFormatter.format(chartMinimum + chartRange * .66)}</span>
              <span>{priceFormatter.format(chartMinimum + chartRange * .33)}</span>
              <span>{priceFormatter.format(chartMinimum)}</span>
            </div>
            <svg viewBox="0 0 760 300" preserveAspectRatio="none" role="img" aria-label={`Niveaux du trade ${trade.symbol}, entrée ${priceFormatter.format(trade.entryPrice)}${trade.exitPrice === undefined ? '' : `, sortie ${priceFormatter.format(trade.exitPrice)}`}`}>
              {[30, 110, 190, 270].map((y) => <line key={y} x1="0" x2="760" y1={y} y2={y} className="trade-chart-grid-line" />)}
              <line x1="0" x2="760" y1={entryY} y2={entryY} className="trade-chart-entry-line" />
              {exitY !== null && <line x1="0" x2="760" y1={exitY} y2={exitY} className="trade-chart-exit-line" />}
              {exitY !== null && <path d={`M 34 ${entryY} L 720 ${exitY}`} className={`trade-chart-trajectory ${trade.netPnL >= 0 ? 'gain' : 'loss'}`} />}
              <circle cx="34" cy={entryY} r="5" className="trade-chart-entry-point"><title>Entrée : {priceFormatter.format(trade.entryPrice)}</title></circle>
              {exitY !== null && trade.exitPrice !== undefined && <circle cx="720" cy={exitY} r="5" className={`trade-chart-exit-point ${trade.netPnL >= 0 ? 'gain' : 'loss'}`}><title>Sortie : {priceFormatter.format(trade.exitPrice)}</title></circle>}
            </svg>
          </div>
          <div className="trade-detail-chart-dates">
            <span>{openedAt.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            <span>{closedAt ? closedAt.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Pas encore clôturé'}</span>
          </div>
          <p className="trade-detail-chart-note">Les cotations historiques ne sont pas connectées. Ce graphique relie uniquement les prix d’entrée et de sortie enregistrés ; il ne représente pas les cours du marché.</p>
        </Panel>

        <Panel title="Exécution" subtitle="Données issues de votre journal" className="trade-detail-order-panel">
          <div className="trade-detail-order-summary"><span className={trade.side === 'buy' ? 'positive' : 'text-red'}>{sideLabel.toUpperCase()}</span><strong>{trade.symbol}</strong><small>{isClosed ? 'TRADE CLÔTURÉ' : 'POSITION OUVERTE'}</small></div>
          <div className="trade-detail-fields">
            <div><span>Prix d’entrée</span><strong>{priceFormatter.format(trade.entryPrice)}</strong></div>
            <div><span>Prix de sortie</span><strong>{trade.exitPrice === undefined ? '—' : priceFormatter.format(trade.exitPrice)}</strong></div>
            <div><span>Quantité</span><strong>{trade.quantity}</strong></div>
            <div><span>Durée</span><strong>{durationLabel}</strong></div>
            <div><span>Commission</span><strong>{trade.commission ? money(-trade.commission) : '$0.00'}</strong></div>
            <div><span>Swap</span><strong>{trade.swap ? money(-trade.swap) : '$0.00'}</strong></div>
            <div className="total"><span>P&amp;L net</span><strong className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</strong></div>
          </div>
          <div className="trade-detail-risk-note"><Shield size={15} /><span>Le résultat affiché est celui enregistré dans le journal. Aucun ordre réel n’est envoyé depuis cette page.</span></div>
        </Panel>
      </div>

      <div className="trade-detail-bottom-grid">
        <Panel title="Détails du trade" subtitle="Contexte enregistré lors de l’exécution">
          <div className="trade-detail-context">
            <div><span>Compte</span><strong>{trade.accountName || 'Non renseigné'}</strong></div>
            <div><span>Stratégie</span><strong>{trade.strategy || 'Non renseignée'}</strong></div>
            <div><span>Type de trade</span><strong>{trade.tradeType === 'day' ? 'Day trading' : trade.tradeType === 'scalping' ? 'Scalping' : trade.tradeType === 'swing' ? 'Swing' : 'Non renseigné'}</strong></div>
            <div><span>Taille du contrat</span><strong>{trade.contractSize ?? 'Non renseignée'}</strong></div>
            <div><span>Entrée prévue</span><strong>{trade.plannedEntryPrice === undefined ? 'Non renseignée' : priceFormatter.format(trade.plannedEntryPrice)}</strong></div>
            <div><span>Stop loss</span><strong>{trade.stopLoss === undefined ? 'Non renseigné' : priceFormatter.format(trade.stopLoss)}</strong></div>
            <div><span>Take profit</span><strong>{trade.takeProfit === undefined ? 'Non renseigné' : priceFormatter.format(trade.takeProfit)}</strong></div>
            <div><span>Risque / rendement</span><strong>{trade.riskRewardRatio === undefined ? 'Non calculé' : `1 : ${trade.riskRewardRatio.toFixed(2)}`}</strong></div>
            <div><span>Slippage défavorable (+)</span><strong>{trade.slippage === undefined ? 'Non calculé' : `${trade.slippage > 0 ? '+' : ''}${trade.slippage.toFixed(6)}`}</strong></div>
            <div><span>Setup</span><strong>{trade.setup || 'Non renseigné'}</strong></div>
            <div><span>Timeframe</span><strong>{trade.timeframe || 'Non renseigné'}</strong></div>
            <div><span>Émotion</span><strong>{trade.emotion || 'Non renseignée'}</strong></div>
            <div><span>Respect du plan</span><strong>{trade.followedPlan === undefined || trade.followedPlan === null ? 'Non renseigné' : trade.followedPlan ? 'Oui' : 'Non'}</strong></div>
            <div><span>Source</span><strong>{trade.source}</strong></div>
          </div>
        </Panel>
        <Panel title="Notes personnelles" subtitle="Observations consignées">
          <p className="trade-detail-notes">{trade.notes?.trim() || 'Aucune note n’a été ajoutée à cette exécution.'}</p>
        </Panel>
      </div>
    </div>
  );
}

function NewsWorkspacePage({ trades, onNavigate }: Pick<WorkspacePagesProps, 'trades' | 'onNavigate'>) {
  const { rates, calendar, isLoading, error, fetchMacroOverview } = useMacroStore();
  useEffect(() => {
    void fetchMacroOverview();
  }, [fetchMacroOverview]);

  const orderedTrades = useMemo(
    () => [...trades].sort((a, b) => tradeTimestamp(a) - tradeTimestamp(b)),
    [trades],
  );
  const marketFlow = useMemo(() => {
    let running = 0;
    return orderedTrades.map((trade, index) => {
      running += trade.netPnL;
      return {
        label: tradeDateLabel(trade, index),
        detail: `${trade.symbol} · ${money(running)}`,
        value: running,
      };
    });
  }, [orderedTrades]);
  const watchlist = useMemo(() => {
    const markets = new Map<string, { count: number; pnl: number; wins: number }>();
    trades.forEach((trade) => {
      const current = markets.get(trade.symbol) || { count: 0, pnl: 0, wins: 0 };
      markets.set(trade.symbol, {
        count: current.count + 1,
        pnl: current.pnl + trade.netPnL,
        wins: current.wins + Number(trade.netPnL > 0),
      });
    });
    return [...markets.entries()]
      .map(([symbol, stats]) => ({ symbol, ...stats }))
      .sort((a, b) => b.pnl - a.pnl)
      .slice(0, 6);
  }, [trades]);
  const net = trades.reduce((sum, trade) => sum + trade.netPnL, 0);
  const winners = trades.filter((trade) => trade.netPnL > 0).length;
  const winRate = trades.length ? Math.round(winners / trades.length * 100) : null;
  const eventItems = [...calendar]
    .filter((event) => Number.isFinite(Date.parse(event.date)))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(0, 6);

  return (
    <div className="workspace-page news-terminal-page">
      <div className="news-terminal-statusbar">
        <span><i /> MARKET DESK <b>·</b> JOURNAL SYNC</span>
        <span>{isLoading ? 'Synchronisation macro…' : rates ? `DONNÉES MACRO · ${new Date(rates.lastUpdated).toLocaleString('fr-FR')}` : 'FLUX MACRO EN ATTENTE'}</span>
        <span className="news-terminal-clock">{new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
      </div>
      <PageHeading
        title="News & marchés"
        subtitle="Briefing macroéconomique, activité du journal et flux de marché."
        action={<div className="news-terminal-actions">
          <button className="secondary-button" type="button" onClick={() => void fetchMacroOverview()} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spinning' : ''} /> Actualiser le flux
          </button>
          <button className="primary-button" type="button" onClick={() => onNavigate('Calendrier')}>
            <CalendarDays size={14} /> Calendrier
          </button>
        </div>}
      />
      {error && <div className="news-terminal-error"><strong>Flux macro indisponible</strong><span>{error}</span></div>}

      <div className="news-market-ticker" aria-label="Résumé des marchés suivis dans le journal">
        <span className="news-market-ticker-title"><i /> JOURNAL · P&amp;L NET</span>
        {watchlist.length ? watchlist.map((market, index) => (
          <span className="news-market-ticker-item" key={market.symbol}>
            <b className={`news-market-dot tone-${index % 5}`} />
            <strong>{market.symbol}</strong>
            <em className={market.pnl >= 0 ? 'positive' : 'text-red'}>{money(market.pnl)}</em>
          </span>
        )) : <span className="news-market-ticker-empty">Aucune exécution enregistrée</span>}
        <span className="news-market-ticker-note">Données de trades · pas de cotations en direct</span>
      </div>

      <div className="news-terminal-metrics">
        <Metric label="P&amp;L net journalisé" value={trades.length ? money(net) : '—'} note="Cumul des trades enregistrés" icon={TrendingUp} tone={trades.length ? net >= 0 ? 'positive' : 'text-red' : ''} />
        <Metric label="Taux de réussite" value={winRate === null ? '—' : `${winRate}%`} note={`${winners} trade(s) positif(s) sur ${trades.length}`} icon={Target} />
        <Metric label="Trades suivis" value={`${trades.length}`} note="Données de votre journal" icon={Activity} />
        <Metric label="Taux Fed" value={rates ? `${rates.fedFundsRate.toFixed(2)}%` : '—'} note={rates ? 'Source macro connectée' : 'En attente du flux macro'} icon={BarChart3} />
      </div>

      <div className="workspace-grid news-terminal-main-grid">
        <Panel title="Market flow · P&amp;L cumulé" subtitle="Performance issue du journal · visualisation 3D abstraite" className="news-flow-panel">
          <div className="news-flow-stage">
            <div className="news-flow-canvas">
              <Suspense fallback={<div className="market-flow-fallback" />}>
                <MarketFlow3D />
              </Suspense>
              <span className="news-flow-orbit-label news-flow-orbit-label-top">MARKET FLOW / NETWORK</span>
              <span className="news-flow-orbit-label news-flow-orbit-label-bottom">VISUALISATION · PAS DE COTATIONS</span>
              {watchlist.slice(0, 4).map((market, index) => (
                <span className={`news-flow-callout news-flow-callout-${index + 1}`} key={market.symbol}>
                  <i className={`news-market-dot tone-${index}`} />{market.symbol}<b className={market.pnl >= 0 ? 'positive' : 'text-red'}>{money(market.pnl)}</b>
                </span>
              ))}
            </div>
            <div className="news-flow-chart">
              <div><span>Évolution du P&amp;L net</span><strong className={net >= 0 ? 'positive' : 'text-red'}>{trades.length ? money(net) : '—'}</strong></div>
              <AnimatedLineChart color="#827cff" label="P&L net cumulé du journal de trades" points={marketFlow} />
            </div>
          </div>
        </Panel>
        <div className="news-terminal-side-stack">
          <Panel title="Marchés suivis" subtitle="Résultats agrégés du journal">
            {watchlist.length ? <div className="news-watchlist">
              {watchlist.map((market, index) => (
                <div className="news-watchlist-row" key={market.symbol}>
                  <span><i className={`news-market-dot tone-${index % 5}`} /><strong>{market.symbol}</strong></span>
                  <small>{market.count} trade(s) · {Math.round(market.wins / market.count * 100)}% gagnants</small>
                  <b className={market.pnl >= 0 ? 'positive' : 'text-red'}>{money(market.pnl)}</b>
                </div>
              ))}
            </div> : <EmptyState text="Les marchés suivis apparaîtront après vos premières exécutions." />}
          </Panel>
          <Panel title="Repères macro" subtitle="Source API · données non simulées">
            <div className="news-macro-grid">
              <div><span>Fed Funds</span><strong>{rates ? `${rates.fedFundsRate.toFixed(2)}%` : '—'}</strong></div>
              <div><span>US 10 ans</span><strong>{rates ? `${rates.us10yYield.toFixed(2)}%` : '—'}</strong></div>
              <div><span>US 2 ans</span><strong>{rates ? `${rates.us02yYield.toFixed(2)}%` : '—'}</strong></div>
              <div><span>Courbe 10Y–2Y</span><strong className={rates?.yieldCurveInversion ? 'text-red' : ''}>{rates ? `${(rates.us10yYield - rates.us02yYield).toFixed(2)}%` : '—'}</strong></div>
            </div>
          </Panel>
        </div>
      </div>

      <div className="workspace-grid news-terminal-bottom-grid">
        <Panel title="Agenda économique" subtitle="Événements fournis par le flux macro">
          {eventItems.length ? <div className="news-event-list">
            {eventItems.map((event, index) => (
              <article className="news-event-row" key={event.id || `${event.title}-${event.date}-${index}`}>
                <time dateTime={event.date}>{new Date(event.date).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
                <span className={`news-event-impact ${event.impact}`}>{event.impact === 'high' ? 'ÉLEVÉ' : event.impact === 'medium' ? 'MOYEN' : 'FAIBLE'}</span>
                <strong>{event.title}</strong>
                <span>{event.country}</span>
                <small>Actuel {event.actual ?? '—'} · Prévision {event.estimate ?? '—'} · Précédent {event.previous ?? '—'}</small>
              </article>
            ))}
          </div> : <EmptyState text={isLoading ? 'Chargement des annonces macroéconomiques…' : 'Aucun événement macro disponible. Actualisez le flux ou consultez le calendrier.'} />}
        </Panel>
        <Panel title="Tape des exécutions" subtitle="Trades récents · activité réelle du journal">
          {orderedTrades.length ? <div className="workspace-table-wrap news-tape-wrap">
            <table className="workspace-table news-tape-table">
              <thead><tr><th>Heure</th><th>Actif</th><th>Sens</th><th>Setup</th><th>P&amp;L net</th></tr></thead>
              <tbody>{[...orderedTrades].reverse().slice(0, 7).map((trade) => (
                <tr key={trade.id}>
                  <td>{new Date(trade.openedAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td><strong>{trade.symbol}</strong></td>
                  <td><span className={`journal-side ${trade.side}`}>{trade.side === 'buy' ? 'Achat' : 'Vente'}</span></td>
                  <td>{trade.setup || '—'}</td>
                  <td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div> : <EmptyState text="La tape des exécutions se remplira avec vos trades journalisés." />}
        </Panel>
      </div>
    </div>
  );
}

function SimpleWorkspacePage({
  page,
  trades,
  onAddTrade,
  onNavigate,
  onSelectTrade,
  onBackToJournal,
  selectedTrade,
}: WorkspacePagesProps) {
  const [risk, setRisk] = useState('1');
  const [stopLoss, setStopLoss] = useState('20');
  const [account, setAccount] = useState('10000');
  const [query, setQuery] = useState('');
  const [journalSide, setJournalSide] = useState<'all' | 'buy' | 'sell'>('all');
  const [journalOutcome, setJournalOutcome] = useState<'all' | 'win' | 'loss'>('all');
  const [journalPeriod, setJournalPeriod] = useState<'all' | 'day' | 'month' | 'year' | 'custom'>('all');
  const [journalDay, setJournalDay] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [journalMonth, setJournalMonth] = useState(() => new Date().toLocaleDateString('sv-SE', { year: 'numeric', month: '2-digit' }));
  const [journalYear, setJournalYear] = useState(() => String(new Date().getFullYear()));
  const [journalDateFrom, setJournalDateFrom] = useState('');
  const [journalDateTo, setJournalDateTo] = useState('');
  const isDemo = trades.length === 0;
  const journalSourceTrades = isDemo ? demoTrades : trades;
  const yearOptions = [...new Set([new Date().getFullYear(), ...journalSourceTrades.map((trade) => new Date(trade.openedAt).getFullYear()).filter(Number.isFinite)])]
    .sort((a, b) => b - a);
  const periodTrades = journalSourceTrades.filter((trade) => {
    const date = new Date(trade.openedAt);
    if (!Number.isFinite(date.getTime())) return false;
    const dateKey = date.toLocaleDateString('sv-SE');
    if (journalPeriod === 'day') return dateKey === journalDay;
    if (journalPeriod === 'month') return dateKey.slice(0, 7) === journalMonth;
    if (journalPeriod === 'year') return String(date.getFullYear()) === journalYear;
    if (journalPeriod === 'custom') return (!journalDateFrom || dateKey >= journalDateFrom) && (!journalDateTo || dateKey <= journalDateTo);
    return true;
  });
  const filteredTrades = periodTrades.filter((trade) => trade.symbol.toLowerCase().includes(query.toLowerCase()));
  const journalTrades = filteredTrades.filter((trade) =>
    (journalSide === 'all' || trade.side === journalSide)
    && (journalOutcome === 'all' || (journalOutcome === 'win' ? trade.netPnL > 0 : trade.netPnL < 0)),
  );
  const exportTrades = (items: TradeItem[]) => {
    if (!items.length) return;
    const header = ['ID', 'Actif', 'Direction', 'Entrée', 'Sortie', 'Volume', 'Profit', 'Commission', 'Swap', 'P&L net', 'Émotion', 'Respect du plan', 'Setup', 'Timeframe', 'Ouverture', 'Clôture', 'Source'];
    const rows = items.map((trade) => [
      trade.id,
      trade.symbol,
      trade.side,
      trade.entryPrice,
      trade.exitPrice ?? '',
      trade.quantity,
      trade.profit,
      trade.commission,
      trade.swap,
      trade.netPnL,
      trade.emotion || '',
      trade.followedPlan === null || trade.followedPlan === undefined ? '' : trade.followedPlan ? 'Oui' : 'Non',
      trade.setup || '',
      trade.timeframe || '',
      trade.openedAt,
      trade.closedAt || '',
      trade.source,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((field) => {
        const value = String(field);
        const safeValue = typeof field === 'string' && /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
        return `"${safeValue.replaceAll('"', '""')}"`;
      }).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tradeconnect-trades.csv';
    document.body.append(link);
    link.click();
    window.setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  };
  const balance = Number(account) || 0;
  const riskAmount = balance * (Number(risk) || 0) / 100;
  const lots = (Number(stopLoss) || 0) > 0 ? riskAmount / ((Number(stopLoss) || 1) * 10) : 0;
  if (page === 'Détail du trade' && selectedTrade) {
    return <TradeDetailsPage onBack={onBackToJournal} trade={selectedTrade} />;
  }
  if (page === 'Détail du trade') {
    return <div className="workspace-page"><PageHeading title="Trade introuvable" subtitle="Cette exécution n’est plus disponible dans la sélection actuelle." /><button className="secondary-button trade-detail-back" onClick={onBackToJournal} type="button"><ArrowLeft size={15} /> Retour au journal</button></div>;
  }
  if (page === 'Ajouter un trade') {
    return <div className="workspace-page"><PageHeading title="Ajouter un trade" subtitle="Enregistrez une exécution et documentez votre plan de trading." action={<button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Nouveau trade</button>} />
      <Panel title="Journalisation rapide"><EmptyState text="Le formulaire complet permet d’enregistrer le symbole, l’entrée, la sortie, le résultat et votre émotion." /><div className="workspace-center-action"><button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Ouvrir le formulaire de trade</button></div></Panel>
    </div>;
  }
  if (page === 'Liste de trade' || page === 'Journal de trades') {
    const wins = journalTrades.filter((trade) => trade.netPnL > 0).length;
    const losses = journalTrades.filter((trade) => trade.netPnL < 0).length;
    const breakeven = journalTrades.length - wins - losses;
    const journalPnl = journalTrades.reduce((sum, trade) => sum + trade.netPnL, 0);
    const grossWins = journalTrades.reduce((sum, trade) => sum + Math.max(0, trade.netPnL), 0);
    const grossLosses = Math.abs(journalTrades.reduce((sum, trade) => sum + Math.min(0, trade.netPnL), 0));
    const averageWin = wins ? grossWins / wins : null;
    const averageLoss = losses ? grossLosses / losses : null;
    const expectancy = journalTrades.length ? journalPnl / journalTrades.length : null;
    const orderedJournalTrades = [...journalTrades].sort((a, b) => tradeTimestamp(a) - tradeTimestamp(b));
    let runningPnl = 0;
    const equityPoints = orderedJournalTrades.map((trade, index) => {
      runningPnl += trade.netPnL;
      return {
        label: tradeDateLabel(trade, index),
        detail: `${trade.symbol} · ${money(runningPnl)}`,
        value: runningPnl,
      };
    });
    const sessionResults = ['Asie', 'Londres', 'New York', 'Hors session'].map((session) => {
      const sessionTrades = journalTrades.filter((trade) => {
        const hour = new Date(trade.openedAt).getUTCHours();
        const tradeSession = hour < 7 ? 'Asie' : hour < 13 ? 'Londres' : hour < 21 ? 'New York' : 'Hors session';
        return tradeSession === session;
      });
      return {
        label: session,
        count: sessionTrades.length,
        pnl: sessionTrades.reduce((sum, trade) => sum + trade.netPnL, 0),
      };
    });
    const columns = [
      { label: 'N°', render: (_trade: TradeItem, index: number) => <span className="journal-row-number">{String(index + 1).padStart(2, '0')}</span> },
      { label: 'Date', render: (trade: TradeItem) => new Date(trade.openedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' }) },
      { label: 'Actif', render: (trade: TradeItem) => <strong className="journal-symbol">{trade.symbol}</strong> },
      { label: 'Session', render: (trade: TradeItem) => {
        const hour = new Date(trade.openedAt).getUTCHours();
        return hour < 7 ? 'Asie' : hour < 13 ? 'Londres' : hour < 21 ? 'New York' : 'Hors session';
      } },
      { label: 'Sens', render: (trade: TradeItem) => <span className={`journal-side ${trade.side}`}>{trade.side === 'buy' ? 'Long' : 'Short'}</span> },
      { label: 'Volume', render: (trade: TradeItem) => trade.quantity },
      { label: 'P&L net', render: (trade: TradeItem) => <strong className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</strong> },
      { label: 'Frais', render: (trade: TradeItem) => {
        const fees = trade.commission + trade.swap;
        return <span className="journal-fees">{fees ? money(-fees) : '$0.00'}</span>;
      } },
      { label: 'Durée', render: (trade: TradeItem) => {
        if (!trade.closedAt) return 'Ouvert';
        const duration = Date.parse(trade.closedAt) - Date.parse(trade.openedAt);
        if (!Number.isFinite(duration) || duration < 0) return '—';
        const hours = Math.floor(duration / 3_600_000);
        return hours >= 24 ? `${Math.floor(hours / 24)}j ${hours % 24}h` : hours ? `${hours}h` : `${Math.max(1, Math.floor(duration / 60_000))}m`;
      } },
      { label: 'Setup', render: (trade: TradeItem) => <span className="journal-setup">{trade.setup || '—'}</span> },
      { label: 'Note', render: (trade: TradeItem) => <span className="journal-notes">{trade.notes || trade.emotion || '—'}</span> },
    ];
    return <div className="workspace-page journal-page journal-terminal">
      <div className="journal-terminal-heading">
        <div>
          <p className="journal-terminal-kicker"><span /> TRADECONNECT <i /> TRADING JOURNAL</p>
          <h1>Journal de trades</h1>
          <p className="journal-terminal-subtitle">Chaque exécution, chaque résultat, une seule vue.</p>
        </div>
        <div className="journal-header-actions">
          <div className="journal-period"><CalendarDays size={13} />
            <Select
              onValueChange={(value) => {
                const nextPeriod = (['all', 'day', 'month', 'year', 'custom'] as const).find((period) => period === value);
                if (nextPeriod) setJournalPeriod(nextPeriod);
              }}
              value={journalPeriod}
            >
              <SelectTrigger aria-label="Période du journal" className="journal-select-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start">
                <SelectItem value="all">Tout l’historique</SelectItem>
                <SelectItem value="day">Par jour</SelectItem>
                <SelectItem value="month">Par mois</SelectItem>
                <SelectItem value="year">Par année</SelectItem>
                <SelectItem value="custom">Période personnalisée</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {journalPeriod === 'day' && <label className="journal-date-control"><span>Jour</span><input aria-label="Jour du journal" type="date" value={journalDay} onChange={(event) => setJournalDay(event.target.value)} /></label>}
          {journalPeriod === 'month' && <label className="journal-date-control"><span>Mois</span><input aria-label="Mois du journal" type="month" value={journalMonth} onChange={(event) => setJournalMonth(event.target.value)} /></label>}
          {journalPeriod === 'year' && (
            <label className="journal-date-control">
              <span>Année</span>
              <Select onValueChange={setJournalYear} value={journalYear}>
                <SelectTrigger aria-label="Année du journal" className="journal-select-trigger journal-year-select-trigger"><SelectValue /></SelectTrigger>
                <SelectContent align="end">{yearOptions.map((year) => <SelectItem key={year} value={String(year)}>{year}</SelectItem>)}</SelectContent>
              </Select>
            </label>
          )}
          {journalPeriod === 'custom' && <>
            <label className="journal-date-control"><span>Du</span><input aria-label="Date de début du journal" type="date" value={journalDateFrom} onChange={(event) => setJournalDateFrom(event.target.value)} /></label>
            <label className="journal-date-control"><span>Au</span><input aria-label="Date de fin du journal" type="date" value={journalDateTo} onChange={(event) => setJournalDateTo(event.target.value)} /></label>
          </>}
          <button className="secondary-button journal-export-button" type="button" onClick={() => exportTrades(journalTrades)} disabled={!journalTrades.length}><Download size={14} /> Exporter</button>
          <button className="primary-button" type="button" onClick={onAddTrade}><Plus size={15} /> Ajouter un trade</button>
        </div>
      </div>
      {isDemo && <DemoDataNotice />}
      <div aria-label="Indicateurs de performance" className="journal-metrics">
        <article><span>Net après frais</span><strong className={journalPnl >= 0 ? 'positive' : 'text-red'}>{journalTrades.length ? money(journalPnl) : '—'}</strong><small>{journalTrades.length} exécution(s) · frais inclus</small></article>
        <article><span>Taux de réussite</span><strong>{journalTrades.length ? `${(wins / journalTrades.length * 100).toFixed(1)}%` : '—'}</strong><small>{wins} gagnant(s) · {losses} perdant(s)</small></article>
        <article><span>Facteur de profit</span><strong>{grossLosses ? (grossWins / grossLosses).toFixed(2) : grossWins ? '∞' : '—'}</strong><small>Gains bruts / pertes brutes</small></article>
        <article><span>Gain / perte moyen</span><strong className="journal-average-value">{averageWin === null ? '—' : money(averageWin)}<i> / </i>{averageLoss === null ? '—' : money(-averageLoss)}</strong><small>Par trade clôturé</small></article>
        <article><span>Espérance</span><strong className={expectancy === null ? '' : expectancy >= 0 ? 'positive' : 'text-red'}>{expectancy === null ? '—' : money(expectancy)}</strong><small>Résultat moyen par trade</small></article>
      </div>
      <div className="journal-overview-grid">
        <Panel title="Courbe de capital" subtitle="P&amp;L net cumulé · frais déduits" className="journal-equity-panel">
          <div className="journal-equity-summary">
            <strong className={journalPnl >= 0 ? 'positive' : 'text-red'}>{journalTrades.length ? money(journalPnl) : '—'}</strong>
            <span>{journalTrades.length} trades</span>
          </div>
          <AnimatedLineChart color={journalPnl >= 0 ? '#4ce0b1' : '#f05a83'} label="Évolution du P&L net cumulé" points={equityPoints} />
        </Panel>
        <Panel title="Calendrier" subtitle="Résultat net par jour de clôture" className="journal-calendar-panel">
          <JournalCalendar trades={journalTrades} />
        </Panel>
      </div>
      <div className="journal-breakdown-grid">
        <Panel title="Résultats" subtitle={`${journalTrades.length} trade(s) analysé(s)`} className="journal-breakdown-panel">
          <div className="journal-outcome-summary">
            <strong>{journalTrades.length}</strong><span>TRADES</span>
            <div className="journal-outcome-bar" aria-label={`${wins} gagnants, ${losses} perdants, ${breakeven} à l’équilibre`}>
              {journalTrades.length > 0 && <>
                <i className="gain" style={{ width: `${wins / journalTrades.length * 100}%` }} />
                <i className="loss" style={{ width: `${losses / journalTrades.length * 100}%` }} />
                <i className="flat" style={{ width: `${breakeven / journalTrades.length * 100}%` }} />
              </>}
            </div>
            <div className="journal-outcome-legend">
              <span><i className="gain" /> Gagnants <b>{wins}</b></span>
              <span><i className="loss" /> Perdants <b>{losses}</b></span>
              <span><i className="flat" /> Équilibre <b>{breakeven}</b></span>
            </div>
          </div>
        </Panel>
        <Panel title="Performance par session" subtitle="Basée sur l’heure UTC d’ouverture" className="journal-breakdown-panel">
          <div className="journal-session-list">
            {sessionResults.map((session) => (
              <div className="journal-session-row" key={session.label}>
                <span>{session.label}</span><small>{session.count} trade(s)</small>
                <strong className={session.pnl >= 0 ? 'positive' : 'text-red'}>{session.count ? money(session.pnl) : '—'}</strong>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="À revoir" subtitle="Trades clôturés en perte" className="journal-breakdown-panel journal-review-panel">
          {losses ? <div className="journal-review-list">
            {journalTrades.filter((trade) => trade.netPnL < 0).sort((a, b) => tradeTimestamp(b) - tradeTimestamp(a)).slice(0, 3).map((trade) => (
              <div className="journal-review-row" key={trade.id}>
                <span><strong>{trade.symbol}</strong><small>{trade.setup || 'Setup non renseigné'}</small></span>
                <b className="text-red">{money(trade.netPnL)}</b>
              </div>
            ))}
          </div> : <p className="journal-review-empty">{journalTrades.length ? 'Aucun trade perdant dans cette sélection.' : 'Ajoutez des trades pour commencer votre revue.'}</p>}
        </Panel>
      </div>
      <Panel title="Historique des exécutions" subtitle="Vos trades · exportables en CSV">
        <div className="journal-toolbar">
          <label className="workspace-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un actif…" /></label>
          <div className="journal-filter"><span>Sens</span>
            <Select
              onValueChange={(value) => {
                if (value === 'all' || value === 'buy' || value === 'sell') setJournalSide(value);
              }}
              value={journalSide}
            >
              <SelectTrigger aria-label="Filtrer par direction" className="journal-select-trigger"><SelectValue /></SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">Tous les sens</SelectItem>
                <SelectItem value="buy">Achats</SelectItem>
                <SelectItem value="sell">Ventes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="journal-filter"><span>Résultat</span>
            <Select
              onValueChange={(value) => {
                if (value === 'all' || value === 'win' || value === 'loss') setJournalOutcome(value);
              }}
              value={journalOutcome}
            >
              <SelectTrigger aria-label="Filtrer par résultat" className="journal-select-trigger"><SelectValue /></SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">Tous les résultats</SelectItem>
                <SelectItem value="win">Gagnants</SelectItem>
                <SelectItem value="loss">Perdants</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <span className="journal-result-count">{journalTrades.length} résultat(s)</span>
        </div>
        {journalTrades.length ? <div className="workspace-table-wrap journal-table-wrap">
          <table className="workspace-table journal-table"><thead><tr>{columns.map((column) => <th key={column.label}>{column.label}</th>)}</tr></thead>
            <tbody>{journalTrades.map((trade, index) => <tr
              aria-label={`Afficher les détails du trade ${trade.symbol}`}
              className={`journal-clickable-row ${trade.netPnL < 0 ? 'journal-loss-row' : ''}`}
              key={trade.id}
              onClick={() => onSelectTrade(trade)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectTrade(trade);
                }
              }}
              role="button"
              tabIndex={0}
            >
              {columns.map((column) => <td key={column.label}>{column.render(trade, index)}</td>)}
            </tr>)}</tbody>
          </table>
        </div> : <EmptyState text="Aucun trade ne correspond à ces filtres. Ajustez la recherche ou ajoutez une exécution." />}
      </Panel>
    </div>;
  }
  if (page === 'Calendrier') {
    return <div className="workspace-page"><PageHeading title="Calendrier économique" subtitle="Préparez vos sessions en gardant un œil sur les annonces susceptibles d’animer les marchés." />
      <div className="metrics-grid workspace-metrics"><Metric label="Aujourd’hui" value="3 annonces" note="Événements à surveiller" icon={CalendarDays} /><Metric label="Impact élevé" value="2 événements" note="Vérifiez votre risque" icon={Activity} /><Metric label="Prochaine annonce" value="14:30" note="Données économiques · USD" icon={TrendingUp} /><Metric label="Fuseau horaire" value="Local" note={Intl.DateTimeFormat().resolvedOptions().timeZone} icon={Gauge} /></div>
      <Panel title="Événements à venir"><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Heure</th><th>Devise</th><th>Événement</th><th>Impact</th></tr></thead><tbody>
        <tr><td>14:30</td><td>USD</td><td>Publication des données économiques</td><td className="text-red">Élevé</td></tr><tr><td>16:00</td><td>USD</td><td>Indice de confiance des consommateurs</td><td>Modéré</td></tr><tr><td>Demain · 10:00</td><td>EUR</td><td>Indicateur de climat économique</td><td>Modéré</td></tr>
      </tbody></table></div><p className="workspace-disclaimer">Calendrier indicatif de démonstration ; vérifiez les horaires auprès de votre source économique habituelle.</p></Panel>
    </div>;
  }
  if (page === 'News') {
    return <NewsWorkspacePage trades={trades} onNavigate={onNavigate} />;
  }
  if (page === 'Calculateur (Lot x Swap)') {
    return <div className="workspace-page"><PageHeading title="Calculateur de risque & swap" subtitle="Estimez votre taille de position à partir du capital, du risque et du stop." />
      <div className="workspace-grid two-thirds"><Panel title="Paramètres du calcul"><div className="calculator-fields">
        <label>Capital du compte ($)<input type="number" min="0" value={account} onChange={(event) => setAccount(event.target.value)} /></label>
        <label>Risque par trade (%)<input type="number" min="0" max="100" step="0.1" value={risk} onChange={(event) => setRisk(event.target.value)} /></label>
        <label>Stop-loss (pips)<input type="number" min="0" value={stopLoss} onChange={(event) => setStopLoss(event.target.value)} /></label>
      </div></Panel><Panel title="Résultat estimé"><div className="calculator-result"><span>Montant risqué</span><strong>${riskAmount.toFixed(2)}</strong><span>Taille indicative</span><strong>{lots.toFixed(2)} lots</strong></div><p className="workspace-disclaimer">Estimation simplifiée : la valeur du pip varie selon l’instrument, la devise et le broker.</p></Panel></div>
    </div>;
  }
  if (page === 'Prix et Comparaisons') {
    return <div className="workspace-page"><PageHeading title="Prix & comparaisons" subtitle="Comparez les actifs suivis dans votre journal." />
      <Panel title="Vue des actifs"><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Actif</th><th>Trades</th><th>Taux de réussite</th><th>P&L net</th><th>Dernière exécution</th></tr></thead><tbody>
        {[...new Set(trades.map((trade) => trade.symbol))].map((symbol) => { const items = trades.filter((trade) => trade.symbol === symbol); const wins = items.filter((trade) => trade.netPnL > 0).length; const pnl = items.reduce((sum, trade) => sum + trade.netPnL, 0); return <tr key={symbol}><td><strong>{symbol}</strong></td><td>{items.length}</td><td>{Math.round(wins / items.length * 100)}%</td><td className={pnl >= 0 ? 'positive' : 'text-red'}>{money(pnl)}</td><td>{new Date(items[0].openedAt).toLocaleDateString('fr-FR')}</td></tr>; })}
      </tbody></table></div>{trades.length === 0 && <EmptyState text="Vos actifs apparaîtront ici après l’ajout de trades." />}</Panel>
    </div>;
  }
  if (page === 'Hebdomadaire' || page === 'Mensuel (Téléchargeable)') {
    const pnl = trades.reduce((sum, trade) => sum + trade.netPnL, 0);
    return <div className="workspace-page"><PageHeading title={page === 'Hebdomadaire' ? 'Rapport hebdomadaire' : 'Rapport mensuel'} subtitle="Synthèse de vos résultats, de vos habitudes et de vos axes de progression." action={<button className="secondary-button" type="button" onClick={() => onNavigate('Télécharger les Trades')}><Download size={15} /> Exporter les trades</button>} />
      <div className="metrics-grid workspace-metrics"><Metric label="Trades enregistrés" value={`${trades.length}`} note="Période sélectionnée" icon={BarChart3} /><Metric label="Résultat net" value={money(pnl)} note="Après frais et swaps" icon={Wallet} tone={pnl >= 0 ? 'positive' : 'text-red'} /><Metric label="Taux de réussite" value={`${trades.length ? Math.round(trades.filter((trade) => trade.netPnL > 0).length / trades.length * 100) : 0}%`} note="Trades gagnants" icon={Target} /><Metric label="Discipline" value={`${trades.length ? Math.round(trades.filter((trade) => trade.followedPlan).length / trades.length * 100) : 0}%`} note="Trades conformes au plan" icon={Shield} /></div>
      <Panel title="Résumé de période"><p className="report-summary">{trades.length ? `Vous avez enregistré ${trades.length} trade(s), pour un résultat net de ${money(pnl)}. Utilisez l’analyse technique et psychologique pour examiner vos setups et votre discipline.` : 'Aucun trade sur cette période. Ajoutez vos exécutions pour générer une synthèse personnalisée.'}</p></Panel>
    </div>;
  }
  if (page === 'Paramètres') {
    return <div className="workspace-page"><PageHeading title="Paramètres" subtitle="Gérez vos préférences et la configuration de votre espace de trading." />
      <div className="workspace-grid two-thirds"><Panel title="Préférences"><div className="settings-list">
        <div className="settings-select-field"><span>Devise d’affichage</span><Select defaultValue="USD"><SelectTrigger aria-label="Devise d’affichage" className="settings-select-trigger"><SelectValue /></SelectTrigger><SelectContent align="start"><SelectItem value="USD">USD</SelectItem><SelectItem value="EUR">EUR</SelectItem><SelectItem value="GBP">GBP</SelectItem></SelectContent></Select></div>
        <div className="settings-select-field"><span>Fuseau horaire</span><Select defaultValue="Automatique"><SelectTrigger aria-label="Fuseau horaire" className="settings-select-trigger"><SelectValue /></SelectTrigger><SelectContent align="start"><SelectItem value="Automatique">Automatique</SelectItem><SelectItem value="UTC">UTC</SelectItem><SelectItem value="Europe/Paris">Europe/Paris</SelectItem></SelectContent></Select></div>
        <label>Notifications de session<input type="checkbox" defaultChecked /></label>
      </div></Panel><Panel title="Espace de trading"><div className="settings-note"><SlidersHorizontal size={19} /><p>Votre journal conserve les trades associés à votre compte. Les analyses s’appuient sur les informations que vous renseignez.</p></div><button className="secondary-button" type="button" onClick={() => onNavigate('Connecter un broker')}>Gérer les connexions broker <ArrowUpRight size={14} /></button></Panel></div>
    </div>;
  }
  if (page === 'Télécharger les Trades') {
    const exportTrades = () => {
      const header = ['Actif', 'Direction', 'Entrée', 'Sortie', 'Volume', 'Profit', 'Commission', 'Swap', 'P&L net', 'Émotion', 'Setup', 'Date'];
      const rows = trades.map((trade) => [trade.symbol, trade.side, trade.entryPrice, trade.exitPrice ?? '', trade.quantity, trade.profit, trade.commission, trade.swap, trade.netPnL, trade.emotion || '', trade.setup || '', trade.openedAt]);
      const csv = [header, ...rows].map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tradeconnect-trades.csv';
      document.body.append(link);
      link.click();
      window.setTimeout(() => {
        link.remove();
        URL.revokeObjectURL(url);
      }, 1000);
    };
    return <div className="workspace-page"><PageHeading title="Exporter les trades" subtitle="Téléchargez une copie CSV de vos exécutions journalisées." />
      <Panel title="Export du journal"><div className="export-card"><div className="metric-icon"><Download size={18} /></div><div><strong>{trades.length} trade(s) à exporter</strong><p>Le fichier comprend actif, direction, prix, volume, frais, P&L net, émotion et setup.</p></div><button className="primary-button" type="button" onClick={exportTrades} disabled={!trades.length}><Download size={15} /> Télécharger CSV</button></div>{!trades.length && <p className="workspace-disclaimer">Ajoutez des trades avant de lancer un export.</p>}</Panel>
    </div>;
  }
  return null;
}

export function WorkspacePages(props: WorkspacePagesProps) {
  const isDemo = props.trades.length === 0;
  const analysisTrades = isDemo ? demoTrades : props.trades;
  if (props.page === 'Analyse Technique') return <TechnicalPage trades={analysisTrades} isDemo={isDemo} />;
  if (props.page === 'Analyse Psychologique') return <PsychologyPage trades={analysisTrades} isDemo={isDemo} />;
  return <SimpleWorkspacePage {...props} />;
}
