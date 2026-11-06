import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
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
        <defs>
          <linearGradient id="workspace-chart-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity=".25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[18, 100, 182].map((y) => <line key={y} x1="18" x2="622" y1={y} y2={y} stroke="#ffffff12" strokeDasharray="4 6" />)}
        <motion.path
          animate={{ opacity: 1 }}
          d={areaPath}
          fill="url(#workspace-chart-fill)"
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
        <circle cx="55" cy="55" r={radius} fill="none" stroke="#1b2b40" strokeWidth="13" />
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

function TechnicalPage({ trades, isDemo }: { trades: TradeItem[]; isDemo: boolean }) {
  const wins = trades.filter((trade) => trade.netPnL > 0).length;
  const losses = trades.filter((trade) => trade.netPnL < 0).length;
  const winRate = trades.length ? Math.round((wins / trades.length) * 100) : 0;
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
      const name = trade.setup?.trim() || 'Non renseigné';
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
  const sides = (['buy', 'sell'] as const).map((side) => {
    const sideTrades = trades.filter((trade) => trade.side === side);
    const sideWins = sideTrades.filter((trade) => trade.netPnL > 0).length;
    return {
      label: side === 'buy' ? 'Acheteur' : 'Vendeur',
      count: sideTrades.length,
      winRate: sideTrades.length ? Math.round(sideWins / sideTrades.length * 100) : 0,
      pnl: sideTrades.reduce((sum, trade) => sum + trade.netPnL, 0),
      color: side === 'buy' ? '#21d4b0' : '#ff6582',
    };
  });

  return (
    <div className="workspace-page">
      <PageHeading title="Analyse technique avancée" subtitle={isDemo ? 'Explorez les indicateurs avec un exemple complet de journal de trading.' : 'Des indicateurs calculés à partir de vos trades enregistrés.'} />
      {isDemo && <DemoDataNotice />}
      <div className="metrics-grid workspace-metrics six-metrics">
        <Metric label="Winrate global" value={trades.length ? `${winRate}%` : '—'} note={`${wins} gagnants · ${losses} perdants`} icon={Target} tone={trades.length ? 'positive' : ''} />
        <Metric label="Ratio gain / perte" value={riskReward !== null ? riskReward.toFixed(2) : '—'} note={riskReward !== null ? 'Gain moyen ÷ perte moyenne' : 'Un gain et une perte requis'} icon={BarChart3} />
        <Metric label="Profit factor" value={profitFactor !== null ? profitFactor.toFixed(2) : '—'} note={profitFactor !== null ? 'Gains bruts ÷ pertes brutes' : 'Une perte est requise'} icon={TrendingUp} tone={profitFactor !== null ? 'positive' : ''} />
        <Metric label="Trades analysés" value={`${trades.length}`} note={isDemo ? 'Données fictives' : 'Dans votre journal'} icon={Activity} />
        <Metric label="Repli maximal" value={trades.length ? money(-maxDrawdown) : '—'} note="Du pic au creux du P&L cumulé" icon={ArrowDownRight} tone="text-red" />
        <Metric label="P&L net" value={trades.length ? money(net) : '—'} note="Profit + commissions + swap" icon={Wallet} tone={trades.length ? (net >= 0 ? 'positive' : 'text-red') : ''} />
      </div>

      <div className="workspace-grid two-thirds">
        <Panel title="Évolution du P&L cumulé" subtitle="Chaque point correspond au résultat cumulé de vos trades, dans l’ordre chronologique.">
          <AnimatedLineChart label="Courbe du profit et de la perte cumulé, calculée sur les trades enregistrés" points={cumulativePnl} />
        </Panel>
        <Panel title="Répartition des résultats" subtitle="Trades gagnants, perdants et à l’équilibre.">
          <div className="workspace-donut-layout">
            <AnimatedDonut
              center={<><strong>{trades.length}</strong><span>trades</span></>}
              label={`Résultats de ${wins} trades gagnants et ${losses} trades perdants`}
              segments={[
                { label: 'Gagnants', value: wins, color: '#21d4b0' },
                { label: 'Perdants', value: losses, color: '#ff6582' },
                { label: 'À zéro', value: Math.max(0, trades.length - wins - losses), color: '#478fff' },
              ]}
            />
            <div className="workspace-donut-legend">
              <span><i style={{ background: '#21d4b0' }} />Gagnants <strong>{wins} · {winRate}%</strong></span>
              <span><i style={{ background: '#ff6582' }} />Perdants <strong>{losses} · {trades.length ? Math.round(losses / trades.length * 100) : 0}%</strong></span>
              <span><i style={{ background: '#478fff' }} />À zéro <strong>{trades.length - wins - losses}</strong></span>
            </div>
          </div>
        </Panel>
      </div>

      <div className="workspace-grid thirds">
        <Panel title="Performance par actif" subtitle="Taux de réussite par marché">
          {assets.length
            ? <BarList items={assets.slice(0, 5).map((asset, index) => ({
              label: asset.symbol,
              value: asset.rate,
              detail: `${asset.rate}% · ${asset.count} trades`,
              color: chartColors[index % chartColors.length],
            }))} />
            : <EmptyState text="Aucun actif à analyser pour le moment." />}
        </Panel>
        <Panel title="Performance des setups" subtitle="Calculée uniquement sur vos setups renseignés">
          {setups.length
            ? <BarList items={setups.slice(0, 5).map((setup) => ({
              label: setup.label,
              value: setup.winRate,
              detail: `${setup.winRate}% · ${setup.count} trades`,
              color: setup.color,
            }))} />
            : <EmptyState text="Renseignez le setup lors de l’ajout d’un trade pour comparer vos résultats." />}
        </Panel>
        <Panel title="Acheteur vs vendeur" subtitle="Comparaison des positions journalisées">
          <BarList items={sides.filter((side) => side.count > 0).map((side) => ({
            label: side.label,
            value: side.winRate,
            detail: `${side.winRate}% · ${side.count} trades`,
            color: side.color,
          }))} />
          {sides.some((side) => side.count > 0) && (
            <div className="workspace-side-results">
              {sides.filter((side) => side.count > 0).map((side) => (
                <span key={side.label}>{side.label}<strong className={side.pnl >= 0 ? 'positive' : 'text-red'}>{money(side.pnl)}</strong></span>
              ))}
            </div>
          )}
          {!trades.length && <EmptyState text="Les comparaisons apparaîtront après vos premiers trades." />}
        </Panel>
      </div>

      <div className="workspace-grid two-thirds">
        <Panel title="Résultats par actif" subtitle="Volume, taux de réussite et P&L net">
          {assets.length ? <div className="asset-performance-list">
            {assets.map((asset) => <div className="asset-performance-row" key={asset.symbol}>
              <strong>{asset.symbol}</strong><span>{asset.count} trades</span>
              <span>{asset.rate}%</span><b className={asset.pnl >= 0 ? 'positive' : 'text-red'}>{money(asset.pnl)}</b>
            </div>)}
          </div> : <EmptyState text="Aucun actif à analyser pour le moment." />}
        </Panel>
        <Panel title="Trades les plus récents" subtitle="Dernières opérations consignées">
          {orderedTrades.length ? <div className="workspace-table-wrap"><table className="workspace-table">
            <thead><tr><th>Date</th><th>Actif</th><th>Direction</th><th>Setup</th><th>P&L net</th><th>Plan</th></tr></thead>
            <tbody>{[...orderedTrades].reverse().slice(0, 8).map((trade) => <tr key={trade.id}>
              <td>{new Date(trade.openedAt).toLocaleDateString('fr-FR')}</td><td><strong>{trade.symbol}</strong></td>
              <td>{trade.side.toUpperCase()}</td><td>{trade.setup || '—'}</td>
              <td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td>
              <td>{trade.followedPlan === null || trade.followedPlan === undefined ? '—' : trade.followedPlan ? 'Respecté' : 'Non respecté'}</td>
            </tr>)}</tbody>
          </table></div> : <EmptyState text="Votre analyse technique apparaîtra ici après vos premières exécutions." />}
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
    return [...groups.entries()].map(([emotion, data], index) => ({
      emotion,
      label: emotionLabels[emotion] || emotion,
      count: data.count,
      pnl: data.pnl,
      averagePnl: data.pnl / data.count,
      winRate: Math.round(data.wins / data.count * 100),
      color: chartColors[index % chartColors.length],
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

  return (
    <div className="workspace-page">
      <PageHeading title="Analyse psychologique avancée" subtitle={isDemo ? 'Découvrez les indicateurs émotionnels et de discipline sur un exemple de journal.' : 'Comprenez vos émotions et votre discipline à partir des informations que vous consignez.'} />
      {isDemo && <DemoDataNotice />}
      <div className="metrics-grid workspace-metrics six-metrics">
        <Metric label="Indice de discipline" value={planRate === null ? '—' : `${planRate}%`} note={`${plannedTrades.length} trades avec le plan renseigné`} icon={Target} tone={planRate === null ? '' : 'positive'} />
        <Metric label="Taux de FOMO" value={fomoRate === null ? '—' : `${fomoRate}%`} note={`${emotionTotals.fomo || 0} trades tagués FOMO`} icon={Brain} />
        <Metric label="Stress / peur" value={stressRate === null ? '—' : `${stressRate}%`} note="Parmi les émotions renseignées" icon={Activity} />
        <Metric label="Revenge trading" value={revengeRate === null ? '—' : `${revengeRate}%`} note={`${emotionTotals.revenge || 0} trades tagués`} icon={ArrowUpRight} />
        <Metric label="Trades sans impulsivité" value={nonImpulsiveRate === null ? '—' : `${nonImpulsiveRate}%`} note="Sans FOMO, revenge ni appât du gain" icon={Shield} tone={nonImpulsiveRate === null ? '' : 'positive'} />
        <Metric label="Journal émotionnel" value={trades.length ? `${Math.round(emotionalTrades.length / trades.length * 100)}%` : '—'} note={`${emotionalTrades.length} émotion(s) renseignée(s) sur ${trades.length} trades`} icon={CalendarDays} />
      </div>
      <div className="workspace-grid two-thirds">
        <Panel title="Évolution de la discipline" subtitle="Respect cumulé du plan parmi les trades où cette donnée est renseignée.">
          <AnimatedLineChart
            color="#4b9aff"
            label="Évolution du taux cumulé de respect du plan de trading"
            points={disciplineSeries}
          />
        </Panel>
        <Panel title="Répartition des émotions" subtitle={`${emotionalTrades.length} trade(s) avec une émotion renseignée`}>
          {emotionStats.length ? (
            <div className="workspace-donut-layout">
              <AnimatedDonut
                center={<><Brain size={21} /><strong>{emotionalTrades.length}</strong><span>journalisés</span></>}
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
      </div>
      <div className="workspace-grid thirds">
        <Panel title="Résultats par émotion" subtitle="P&L et winrate des trades annotés">
          {emotionStats.length ? <div className="workspace-emotion-results">
            {emotionStats.slice(0, 5).map((emotion) => (
              <div key={emotion.emotion}>
                <span><i style={{ background: emotion.color }} />{emotion.label}<small>{emotion.count} trade(s) · {emotion.winRate}% gagnants</small></span>
                <strong className={emotion.averagePnl >= 0 ? 'positive' : 'text-red'}>{money(emotion.averagePnl)}<small>moyenne</small></strong>
              </div>
            ))}
          </div> : <EmptyState text="Ajoutez des émotions à vos trades pour comparer vos résultats." />}
        </Panel>
        <Panel title="État de discipline" subtitle="Basé sur les trades avec un plan renseigné">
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
          <div className="discipline-tip"><Brain size={16} /><span>Les pourcentages portent sur les trades où le plan a été renseigné.</span></div>
        </Panel>
        <Panel title="Qualité du journal" subtitle="Complétude des informations saisies">
          <BarList items={[
            { label: 'Trades avec émotion', value: trades.length ? Math.round(emotionalTrades.length / trades.length * 100) : 0, detail: `${emotionalTrades.length} / ${trades.length}`, color: '#a16cff' },
            { label: 'Trades avec plan indiqué', value: trades.length ? Math.round(plannedTrades.length / trades.length * 100) : 0, detail: `${plannedTrades.length} / ${trades.length}`, color: '#3aa2ff' },
            { label: 'Plan respecté', value: planRate ?? 0, detail: planRate === null ? '—' : `${planRate}%`, color: '#21d4b0' },
          ]} />
        </Panel>
      </div>
      <Panel title="Journal émotionnel par trade">
        {trades.length ? <div className="workspace-table-wrap"><table className="workspace-table">
          <thead><tr><th>Date</th><th>Actif</th><th>Émotion</th><th>Plan</th><th>Résultat</th></tr></thead>
          <tbody>{[...trades].sort((a, b) => tradeTimestamp(b) - tradeTimestamp(a)).slice(0, 8).map((trade) => <tr key={trade.id}>
            <td>{new Date(trade.openedAt).toLocaleDateString('fr-FR')}</td><td><strong>{trade.symbol}</strong></td>
            <td>{emotionLabels[trade.emotion || ''] || 'Non renseignée'}</td>
            <td>{trade.followedPlan === null || trade.followedPlan === undefined ? 'Non renseigné' : trade.followedPlan ? 'Respecté' : 'Non respecté'}</td>
            <td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td>
          </tr>)}</tbody>
        </table></div> : <EmptyState text="Votre journal émotionnel apparaîtra dès que vous aurez enregistré un trade." />}
      </Panel>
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
