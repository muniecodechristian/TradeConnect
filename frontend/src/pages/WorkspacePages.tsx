import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Brain,
  CalendarDays,
  Download,
  Gauge,
  Plus,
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

interface WorkspacePagesProps {
  page: string;
  trades: TradeItem[];
  onAddTrade: () => void;
  onNavigate: (page: string) => void;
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
const demoTrades: TradeItem[] = demoTradeSamples.map((sample, index) => ({
  ...sample,
  id: `demo-trade-${index + 1}`,
  userId: 'demo-user',
  entryPrice: 1,
  quantity: 1,
  profit: sample.netPnL,
  commission: 0,
  swap: 0,
  openedAt: new Date(Date.now() - (demoTradeSamples.length - index) * 86_400_000).toISOString(),
  source: 'manual',
}));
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
    { label: 'Trades gagnants', value: winRate, color: '#35bda4', note: `${trades.filter((trade) => trade.netPnL > 0).length} gagnants` },
    { label: 'Trades perdants', value: lossRate, color: '#dd6679', note: `${trades.filter((trade) => trade.netPnL < 0).length} perdants` },
    { label: 'Setup renseigné', value: trades.length ? Math.round(declaredSetups / trades.length * 100) : null, color: '#5b9cdb', note: `${declaredSetups} / ${trades.length} trades` },
    { label: 'Timeframe renseigné', value: trades.length ? Math.round(declaredTimeframes / trades.length * 100) : null, color: '#a184dc', note: `${declaredTimeframes} / ${trades.length} trades` },
    { label: 'À l’équilibre', value: trades.length ? Math.round(breakeven / trades.length * 100) : null, color: '#d7a34e', note: `${breakeven} trade(s)` },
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
      <li>{bestSetup ? `Setup le plus rentable par résultat net : ${bestSetup.label} (${money(bestSetup.pnl)}).` : 'Renseignez vos setups pour comparer les stratégies.'}</li>
      <li>{weakestSetup && weakestSetup.label !== bestSetup?.label ? `Résultat net le plus faible parmi les setups documentés : ${weakestSetup.label} (${money(weakestSetup.pnl)}).` : `Repli maximal observé sur la série : ${money(-maxDrawdown)}.`}</li>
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
    const groups = new Map<string, { count: number; wins: number; pnl: number }>();
    trades.forEach((trade) => {
      const name = trade.setup?.trim();
      if (!name) return;
      const current = groups.get(name) || { count: 0, wins: 0, pnl: 0 };
      groups.set(name, {
        count: current.count + 1,
        wins: current.wins + Number(trade.netPnL > 0),
        pnl: current.pnl + trade.netPnL,
      });
    });
    return [...groups.entries()].map(([label, data], index) => ({
      label,
      count: data.count,
      pnl: data.pnl,
      winRate: Math.round(data.wins / data.count * 100),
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
  const directionStats = (['buy', 'sell'] as const).map((side) => {
    const sideTrades = trades.filter((trade) => trade.side === side);
    return {
      label: side === 'buy' ? 'Acheteur' : 'Vendeur',
      count: sideTrades.length,
      color: side === 'buy' ? '#438bd2' : '#9a7bd4',
    };
  });
  const assetCount = assets.reduce((sum, asset) => sum + asset.count, 0);

  return (
    <div className="workspace-page technical-page">
      {isDemo && <DemoDataNotice />}
      <div className="metrics-grid workspace-metrics six-metrics technical-metrics">
        <Metric label="Winrate global" value={winRate === null ? '—' : `${winRate}%`} note={`${wins} gagnants · ${losses} perdants`} icon={Target} tone={winRate === null ? '' : 'positive'} />
        <Metric label="Gain moyen" value={averageWin === null ? '—' : money(averageWin)} note={`${wins} trade(s) positif(s)`} icon={TrendingUp} tone={averageWin === null ? '' : 'positive'} />
        <Metric label="Perte moyenne" value={averageLoss === null ? '—' : money(-averageLoss)} note={`${losses} trade(s) négatif(s)`} icon={TrendingDown} tone={averageLoss === null ? '' : 'text-red'} />
        <Metric label="Profit factor" value={profitFactor === null ? '—' : profitFactor.toFixed(2)} note="Gains bruts ÷ pertes brutes" icon={BarChart3} tone={profitFactor !== null && profitFactor >= 1 ? 'positive' : ''} />
        <Metric label="Trades analysés" value={`${trades.length}`} note={isDemo ? 'Exemple de démonstration' : 'Trades du journal'} icon={Activity} />
        <Metric label="Ratio gain / perte" value={riskReward === null ? '—' : riskReward.toFixed(2)} note="Gain moyen ÷ perte moyenne" icon={SlidersHorizontal} />
      </div>

      <div className="workspace-grid technical-overview-grid">
        <Panel title="Performance du compte" subtitle="P&L net cumulé, calculé dans l’ordre chronologique">
          <div className="technical-chart-summary">
            <strong className={net >= 0 ? 'positive' : 'text-red'}>{trades.length ? money(net) : '—'}</strong>
            <span>{trades.length} trade(s) · {isDemo ? 'aperçu fictif' : 'journal'}</span>
          </div>
          <AnimatedLineChart
            color="#38b9ad"
            label="Évolution chronologique du P&L net cumulé"
            points={cumulativePnl}
          />
        </Panel>
        <Panel title="Répartition par direction" subtitle="Achats et ventes du journal">
          <div className="workspace-donut-layout">
            <AnimatedDonut
              center={<><strong>{trades.length}</strong><span>trades</span></>}
              label={`Répartition de ${directionStats[0].count} trades acheteurs et ${directionStats[1].count} trades vendeurs`}
              segments={[
                { label: 'Acheteur', value: directionStats[0].count, color: directionStats[0].color },
                { label: 'Vendeur', value: directionStats[1].count, color: directionStats[1].color },
              ]}
            />
            <div className="workspace-donut-legend">
              {directionStats.map((side) => (
                <span key={side.label}><i style={{ background: side.color }} />{side.label}<strong>{side.count} · {trades.length ? Math.round(side.count / trades.length * 100) : 0}%</strong></span>
              ))}
            </div>
          </div>
        </Panel>
        <Panel title="Répartition par actif" subtitle="Part de chaque marché dans le journal">
          {assets.length
            ? <BarList items={assets.slice(0, 5).map((asset, index) => ({
              label: asset.symbol,
              value: assetCount ? asset.count / assetCount * 100 : 0,
              detail: `${assetCount ? Math.round(asset.count / assetCount * 100) : 0}% · ${asset.count} trades`,
              color: chartColors[index % chartColors.length],
            }))} />
            : <EmptyState text="Aucun actif à analyser pour le moment." />}
        </Panel>
      </div>

      <div className="workspace-grid technical-breakdown-grid">
        <Panel title="Performance des setups" subtitle="Résultat net et taux de réussite par stratégie">
          {setups.length ? <div className="workspace-table-wrap"><table className="workspace-table technical-setups-table">
            <thead><tr><th>Setup</th><th>Trades</th><th>Winrate</th><th>P&amp;L net</th></tr></thead>
            <tbody>{setups.slice(0, 5).map((setup) => (
              <tr key={setup.label}>
                <td><span className="technical-setup-name"><i style={{ backgroundColor: setup.color }} />{setup.label}</span></td>
                <td>{setup.count}</td>
                <td>{setup.winRate}%</td>
                <td className={setup.pnl >= 0 ? 'positive' : 'text-red'}>{money(setup.pnl)}</td>
              </tr>
            ))}</tbody>
          </table></div> : <EmptyState text="Renseignez le setup lors de l’ajout d’un trade pour comparer vos stratégies." />}
        </Panel>
        <Panel title="Performance par timeframe" subtitle="Taux de réussite des unités renseignées">
          {timeframeStats.length ? <BarList items={timeframeStats.slice(0, 5).map((timeframe, index) => ({
            label: timeframe.label,
            value: timeframe.winRate,
            detail: `${timeframe.winRate}% · ${timeframe.count} trades`,
            color: chartColors[index % chartColors.length],
          }))} /> : <EmptyState text="Renseignez le timeframe pour comparer les performances par unité." />}
        </Panel>
        <Panel title="Performance par jour" subtitle="Winrate selon le jour d’ouverture">
          {weekdayStats.length ? <BarList items={weekdayStats.map((day, index) => ({
            label: day.label,
            value: day.winRate,
            detail: `${day.winRate}% · ${day.count} trades`,
            color: chartColors[index % chartColors.length],
          }))} /> : <EmptyState text="Aucune date exploitable dans les trades du journal." />}
        </Panel>
        <Panel title="P&amp;L net par actif" subtitle="Résultat net et taux gagnant">
          {assets.length ? <div className="technical-asset-results">
            {assets.slice(0, 5).map((asset) => (
              <div className="technical-asset-row" key={asset.symbol}>
                <span><strong>{asset.symbol}</strong><small>{asset.count} trade(s) · {asset.rate}% gagnants</small></span>
                <strong className={asset.pnl >= 0 ? 'positive' : 'text-red'}>{money(asset.pnl)}</strong>
              </div>
            ))}
          </div> : <EmptyState text="Aucun actif à analyser pour le moment." />}
        </Panel>
      </div>

      <div className="workspace-grid technical-insight-grid">
        <Panel title="Analyse des pourcentages" subtitle="Indicateurs calculés sur les champs renseignés">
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
        <Panel title="Lecture technique du journal" subtitle="Points factuels issus de vos opérations">
          <TechnicalInsights assets={assets} setups={setups} winRate={winRate} profitFactor={profitFactor} maxDrawdown={maxDrawdown} />
          <p className="technical-method-note">Les corrélations entre actifs nécessitent des séries de prix synchronisées, absentes du journal de trades.</p>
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

function SimpleWorkspacePage({ page, trades, onAddTrade, onNavigate }: WorkspacePagesProps) {
  const [risk, setRisk] = useState('1');
  const [stopLoss, setStopLoss] = useState('20');
  const [account, setAccount] = useState('10000');
  const [query, setQuery] = useState('');
  const filteredTrades = trades.filter((trade) => trade.symbol.toLowerCase().includes(query.toLowerCase()));
  const balance = Number(account) || 0;
  const riskAmount = balance * (Number(risk) || 0) / 100;
  const lots = (Number(stopLoss) || 0) > 0 ? riskAmount / ((Number(stopLoss) || 1) * 10) : 0;
  const headlines = [
    { tag: 'Banques centrales', title: 'Les marchés surveillent les prochaines décisions de taux', time: 'Aujourd’hui · 09:30' },
    { tag: 'Forex', title: 'EUR/USD évolue dans une zone de consolidation', time: 'Aujourd’hui · 08:15' },
    { tag: 'Matières premières', title: 'L’or reste attentif aux données macroéconomiques', time: 'Hier · 16:40' },
  ];

  if (page === 'Ajouter un trade') {
    return <div className="workspace-page"><PageHeading title="Ajouter un trade" subtitle="Enregistrez une exécution et documentez votre plan de trading." action={<button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Nouveau trade</button>} />
      <Panel title="Journalisation rapide"><EmptyState text="Le formulaire complet permet d’enregistrer le symbole, l’entrée, la sortie, le résultat et votre émotion." /><div className="workspace-center-action"><button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Ouvrir le formulaire de trade</button></div></Panel>
    </div>;
  }
  if (page === 'Liste de trade') {
    return <div className="workspace-page"><PageHeading title="Liste de trades" subtitle="Retrouvez vos exécutions et leurs résultats." action={<button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Ajouter un trade</button>} />
      <div className="panel workspace-panel"><div className="workspace-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un actif…" /></div>
        {filteredTrades.length ? <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Actif</th><th>Type</th><th>Date</th><th>Setup</th><th>Net P&L</th><th>Source</th></tr></thead><tbody>
          {filteredTrades.map((trade) => <tr key={trade.id}><td><strong>{trade.symbol}</strong></td><td>{trade.side.toUpperCase()}</td><td>{new Date(trade.openedAt).toLocaleDateString('fr-FR')}</td><td>{trade.setup || '—'}</td><td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td><td>{trade.source}</td></tr>)}
        </tbody></table></div> : <EmptyState text="Aucun trade trouvé. Ajoutez votre première exécution." />}
      </div></div>;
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
    return <div className="workspace-page"><PageHeading title="Actualités des marchés" subtitle="Un espace pour suivre le contexte macroéconomique avant vos prises de position." />
      <div className="workspace-news">{headlines.map((item) => <article className="panel news-card" key={item.title}><span className="news-tag">{item.tag}</span><h2>{item.title}</h2><p>{item.time}</p><button className="text-button" type="button" onClick={() => onNavigate('Calendrier')}>Préparer ma session <ArrowUpRight size={14} /></button></article>)}</div>
      <p className="workspace-disclaimer">Les titres présentés sont des exemples de démonstration et ne constituent pas des conseils financiers.</p>
    </div>;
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
      <div className="workspace-grid two-thirds"><Panel title="Préférences"><div className="settings-list"><label>Devise d’affichage<select defaultValue="USD"><option>USD</option><option>EUR</option><option>GBP</option></select></label><label>Fuseau horaire<select defaultValue="Automatique"><option>Automatique</option><option>UTC</option><option>Europe/Paris</option></select></label><label>Notifications de session<input type="checkbox" defaultChecked /></label></div></Panel><Panel title="Espace de trading"><div className="settings-note"><SlidersHorizontal size={19} /><p>Votre journal conserve les trades associés à votre compte. Les analyses s’appuient sur les informations que vous renseignez.</p></div><button className="secondary-button" type="button" onClick={() => onNavigate('Connecter un broker')}>Gérer les connexions broker <ArrowUpRight size={14} /></button></Panel></div>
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
      link.click();
      URL.revokeObjectURL(url);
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
