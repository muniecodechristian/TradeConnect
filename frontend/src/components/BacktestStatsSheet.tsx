import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, X } from 'lucide-react';
import type { BacktestChartPosition } from '../pages/BacktestPage';
import { FINNHUB_PAIRS } from '../lib/backtestChartHelpers';

interface StatsOrderItem {
  id: number;
  side: 'buy' | 'sell';
  time: number;
  price: number;
  amount: number;
}

type StatsTab = 'analytics' | 'positions' | 'orders' | 'history';

interface BacktestStatsSheetProps {
  open: boolean;
  onClose: () => void;
  symbol: string;
  theme: 'dark' | 'light';
  initialBalance: number;
  currentBalance: number;
  currentEquity: number;
  unrealizedPnL: number;
  realizedPnL: number;
  latestPrice: number | null;
  positions: BacktestChartPosition[];
  orders: StatsOrderItem[];
  onClosePosition: (positionId: number) => void;
}

function fmtMoney(value: number, signed = false): string {
  const formatted = Math.abs(value).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (!signed) return `${value < 0 ? '-' : ''}${formatted} USD`;
  return `${value >= 0 ? '+' : '-'}${formatted} USD`;
}

export function BacktestStatsSheet({
  open,
  onClose,
  symbol,
  theme,
  initialBalance,
  currentBalance,
  currentEquity,
  unrealizedPnL,
  realizedPnL,
  latestPrice,
  positions,
  orders,
  onClosePosition,
}: BacktestStatsSheetProps) {
  const [activeTab, setActiveTab] = useState<StatsTab>('analytics');
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartYRef = useRef(0);

  const isDark = theme === 'dark';
  const surface = isDark ? '#131722' : '#ffffff';
  const subtle = isDark ? '#1e222d' : '#f8f9fd';
  const border = isDark ? '#2a2e39' : '#e0e3eb';
  const text = isDark ? '#d1d4dc' : '#131722';
  const muted = isDark ? '#787b86' : '#6a6d78';
  const decimals = FINNHUB_PAIRS.has(symbol) ? 4 : 2;

  useEffect(() => {
    if (!open) {
      setDragOffsetY(0);
      setIsDragging(false);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const openPositions = useMemo(
    () => positions.filter((p) => p.status === 'open'),
    [positions],
  );
  const closedPositions = useMemo(
    () => positions.filter((p) => p.status === 'closed'),
    [positions],
  );

  const analytics = useMemo(() => {
    const pnls = closedPositions.map((p) => p.realizedPnL ?? 0);
    const wins = pnls.filter((v) => v > 0);
    const losses = pnls.filter((v) => v < 0);
    const grossProfit = wins.reduce((s, v) => s + v, 0);
    const grossLossAbs = Math.abs(losses.reduce((s, v) => s + v, 0));
    const winRate = pnls.length > 0 ? (wins.length / pnls.length) * 100 : null;
    const profitFactor = grossLossAbs > 0 ? grossProfit / grossLossAbs : null;
    const expectancy = pnls.length > 0 ? pnls.reduce((s, v) => s + v, 0) / pnls.length : null;
    const avgWin = wins.length > 0 ? grossProfit / wins.length : null;
    const avgLoss = losses.length > 0 ? grossLossAbs / losses.length : null;
    const avgRR = avgWin !== null && avgLoss !== null && avgLoss > 0 ? avgWin / avgLoss : null;

    // Build cumulative PnL series from oldest to newest closed trade
    const ordered = [...closedPositions].reverse();
    let acc = 0;
    const points = [0];
    for (const pos of ordered) {
      acc += pos.realizedPnL ?? 0;
      points.push(acc);
    }

    return {
      totalClosed: pnls.length,
      winCount: wins.length,
      winRate,
      profitFactor,
      expectancy,
      avgRR,
      points,
    };
  }, [closedPositions]);

  if (!open) return null;

  function handleHandlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartYRef.current = event.clientY;
    setIsDragging(true);
  }

  function handleHandlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;
    const delta = Math.max(0, event.clientY - dragStartYRef.current);
    setDragOffsetY(delta);
  }

  function handleHandlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    setIsDragging(false);
    if (dragOffsetY > 90) {
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  }

  const chartPoints = analytics.points;
  const minVal = Math.min(...chartPoints, 0);
  const maxVal = Math.max(...chartPoints, 0);
  const span = Math.max(1, maxVal - minVal);
  const svgWidth = 520;
  const svgHeight = 92;
  const polyline = chartPoints
    .map((val, idx) => {
      const x = chartPoints.length <= 1 ? 0 : (idx / (chartPoints.length - 1)) * svgWidth;
      const y = svgHeight - 8 - ((val - minVal) / span) * (svgHeight - 16);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const areaPoints = `0,${svgHeight - 8} ${polyline} ${svgWidth},${svgHeight - 8}`;
  const curveColor = realizedPnL >= 0 ? '#2962ff' : '#f23645';

  return (
    <div
      style={styles.backdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Backtest statistique"
        style={{
          ...styles.sheet,
          backgroundColor: surface,
          borderColor: border,
          color: text,
          transform: `translateY(${dragOffsetY}px)`,
          transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Swipe-down drag handle (mobile / TikTok comments style) */}
        <div
          style={styles.dragZone}
          onPointerDown={handleHandlePointerDown}
          onPointerMove={handleHandlePointerMove}
          onPointerUp={handleHandlePointerUp}
          onPointerCancel={handleHandlePointerUp}
          title="Glisser vers le bas pour fermer"
        >
          <span style={{ ...styles.dragPill, backgroundColor: isDark ? '#434651' : '#cbd5e1' }} />
        </div>

        <header style={{ ...styles.header, borderBottomColor: border }}>
          <div style={styles.headerLeft}>
            <BarChart3 size={15} color="#2962ff" />
            <strong style={{ fontSize: 13.5 }}>Backtest statistique</strong>
            <span style={{ ...styles.symbolTag, backgroundColor: subtle, color: muted }}>
              {symbol}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les statistiques"
            style={{ ...styles.closeBtn, color: muted }}
          >
            <X size={16} />
          </button>
        </header>

        <div style={styles.body}>
          {/* Account summary bar (TradingView Replay style) */}
          <div style={{ ...styles.summaryPillBar, backgroundColor: subtle, borderColor: border }}>
            <div style={styles.summaryItem}>
              <span style={{ color: muted, fontSize: 11 }}>Solde</span>
              <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtMoney(currentBalance)}</strong>
            </div>
            <div style={styles.summaryItem}>
              <span style={{ color: muted, fontSize: 11 }}>P&L non réalisé</span>
              <strong
                style={{
                  color: unrealizedPnL >= 0 ? '#22ab94' : '#f23645',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {fmtMoney(unrealizedPnL, true)}
              </strong>
            </div>
            <div style={styles.summaryItem}>
              <span style={{ color: muted, fontSize: 11 }}>P&L réalisé</span>
              <strong
                style={{
                  color: realizedPnL >= 0 ? '#22ab94' : '#f23645',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {fmtMoney(realizedPnL, true)}
              </strong>
            </div>
            <div style={styles.summaryItem}>
              <span style={{ color: muted, fontSize: 11 }}>Actif (Équité)</span>
              <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtMoney(currentEquity)}</strong>
            </div>
            <div style={styles.summaryItem}>
              <span style={{ color: muted, fontSize: 11 }}>Capital initial</span>
              <strong style={{ color: muted, fontVariantNumeric: 'tabular-nums' }}>
                {fmtMoney(initialBalance)}
              </strong>
            </div>
          </div>

          {/* Sub-tabs */}
          <div style={styles.tabBar} role="tablist">
            {(
              [
                { id: 'positions', label: `Positions ${openPositions.length}` },
                { id: 'orders', label: `Ordres ${orders.length}` },
                { id: 'history', label: `Historique des trades ${closedPositions.length}` },
                { id: 'analytics', label: 'Données analytiques' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    ...styles.tabPill,
                    backgroundColor: active
                      ? isDark ? '#f0f3fa' : '#131722'
                      : subtle,
                    color: active
                      ? isDark ? '#131722' : '#ffffff'
                      : muted,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab content */}
          {activeTab === 'analytics' && (
            <div style={styles.analyticsWrap}>
              <div style={styles.metricsGrid}>
                <div style={styles.metricCell}>
                  <span style={{ fontSize: 11.5, color: muted }}>Trades rentables</span>
                  <strong style={{ fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>
                    {analytics.winRate === null
                      ? '—'
                      : `${analytics.winRate.toFixed(1)}% (${analytics.winCount}/${analytics.totalClosed})`}
                  </strong>
                </div>
                <div style={styles.metricCell}>
                  <span style={{ fontSize: 11.5, color: muted }}>Facteur de profit</span>
                  <strong style={{ fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>
                    {analytics.profitFactor === null ? '—' : analytics.profitFactor.toFixed(2)}
                  </strong>
                </div>
                <div style={styles.metricCell}>
                  <span style={{ fontSize: 11.5, color: muted }}>Prévisions</span>
                  <strong style={{ fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>
                    {analytics.expectancy === null ? '—' : fmtMoney(analytics.expectancy, true)}
                  </strong>
                </div>
                <div style={styles.metricCell}>
                  <span style={{ fontSize: 11.5, color: muted }}>R:R moyen</span>
                  <strong style={{ fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>
                    {analytics.avgRR === null ? '—' : analytics.avgRR.toFixed(2)}
                  </strong>
                </div>
              </div>

              <div style={{ ...styles.perfBox, borderColor: border, backgroundColor: subtle }}>
                <div style={styles.perfHeader}>
                  <strong style={{ fontSize: 12.5 }}>Performance</strong>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: realizedPnL >= 0 ? '#2962ff' : '#f23645',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    ● P&L cumulé {fmtMoney(realizedPnL, true)}
                  </span>
                </div>
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  style={{ width: '100%', height: 96, display: 'block' }}
                  preserveAspectRatio="none"
                  aria-label="Courbe P&L cumulé"
                >
                  <polygon points={areaPoints} fill={curveColor} fillOpacity={0.14} />
                  <polyline
                    points={polyline}
                    fill="none"
                    stroke={curveColor}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          )}

          {activeTab === 'positions' && (
            <div style={styles.tableWrap}>
              {openPositions.length === 0 ? (
                <p style={{ ...styles.emptyText, color: muted }}>Aucune position ouverte.</p>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={{ color: muted, borderBottom: `1px solid ${border}` }}>
                      <th style={styles.th}>Sens</th>
                      <th style={styles.th}>Lots</th>
                      <th style={styles.th}>Entrée</th>
                      <th style={styles.th}>SL</th>
                      <th style={styles.th}>TP</th>
                      <th style={styles.th}>PnL latent</th>
                      <th style={styles.th} />
                    </tr>
                  </thead>
                  <tbody>
                    {openPositions.map((pos) => {
                      const mark = latestPrice ?? pos.entryPrice;
                      const pnl = (mark - pos.entryPrice) * pos.lots * (pos.side === 'buy' ? 1 : -1);
                      return (
                        <tr key={pos.id} style={{ borderBottom: `1px solid ${border}` }}>
                          <td style={{ ...styles.td, color: pos.side === 'buy' ? '#2962ff' : '#f23645', fontWeight: 700 }}>
                            {pos.side.toUpperCase()}
                          </td>
                          <td style={styles.td}>{pos.lots}</td>
                          <td style={styles.td}>{pos.entryPrice.toFixed(decimals)}</td>
                          <td style={styles.td}>{pos.stopLoss !== undefined ? pos.stopLoss.toFixed(decimals) : '—'}</td>
                          <td style={styles.td}>{pos.takeProfit !== undefined ? pos.takeProfit.toFixed(decimals) : '—'}</td>
                          <td style={{ ...styles.td, color: pnl >= 0 ? '#22ab94' : '#f23645', fontWeight: 700 }}>
                            {fmtMoney(pnl, true)}
                          </td>
                          <td style={styles.td}>
                            <button
                              type="button"
                              onClick={() => onClosePosition(pos.id)}
                              aria-label="Clôturer la position"
                              style={{ ...styles.closePosBtn, borderColor: border, color: text }}
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div style={styles.tableWrap}>
              {orders.length === 0 ? (
                <p style={{ ...styles.emptyText, color: muted }}>Aucun ordre enregistré.</p>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={{ color: muted, borderBottom: `1px solid ${border}` }}>
                      <th style={styles.th}>Sens</th>
                      <th style={styles.th}>Prix</th>
                      <th style={styles.th}>Montant</th>
                      <th style={styles.th}>Heure</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((ord) => (
                      <tr key={ord.id} style={{ borderBottom: `1px solid ${border}` }}>
                        <td style={{ ...styles.td, color: ord.side === 'buy' ? '#2962ff' : '#f23645', fontWeight: 700 }}>
                          {ord.side.toUpperCase()}
                        </td>
                        <td style={styles.td}>{ord.price.toFixed(decimals)}</td>
                        <td style={styles.td}>{fmtMoney(ord.amount)}</td>
                        <td style={{ ...styles.td, color: muted }}>
                          {new Date(ord.time).toLocaleTimeString('fr-FR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div style={styles.tableWrap}>
              {closedPositions.length === 0 ? (
                <p style={{ ...styles.emptyText, color: muted }}>Aucun trade clôturé.</p>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={{ color: muted, borderBottom: `1px solid ${border}` }}>
                      <th style={styles.th}>Sens</th>
                      <th style={styles.th}>Lots</th>
                      <th style={styles.th}>Entrée</th>
                      <th style={styles.th}>Sortie</th>
                      <th style={styles.th}>PnL réalisé</th>
                    </tr>
                  </thead>
                  <tbody>
                    {closedPositions.map((pos) => {
                      const pnl = pos.realizedPnL ?? 0;
                      return (
                        <tr key={pos.id} style={{ borderBottom: `1px solid ${border}` }}>
                          <td style={{ ...styles.td, color: pos.side === 'buy' ? '#2962ff' : '#f23645', fontWeight: 700 }}>
                            {pos.side.toUpperCase()}
                          </td>
                          <td style={styles.td}>{pos.lots}</td>
                          <td style={styles.td}>{pos.entryPrice.toFixed(decimals)}</td>
                          <td style={styles.td}>{pos.closePrice !== undefined ? pos.closePrice.toFixed(decimals) : '—'}</td>
                          <td style={{ ...styles.td, color: pnl >= 0 ? '#22ab94' : '#f23645', fontWeight: 700 }}>
                            {fmtMoney(pnl, true)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 85,
    backgroundColor: 'rgba(2, 6, 23, 0.5)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sheet: {
    width: '100%',
    minHeight: '72dvh',
    maxHeight: '90dvh',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    boxShadow: '0 -16px 48px rgba(0, 0, 0, 0.45)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  dragZone: {
    width: '100%',
    padding: '10px 0 6px',
    display: 'flex',
    justifyContent: 'center',
    cursor: 'grab',
    touchAction: 'none',
    flexShrink: 0,
  },
  dragPill: {
    width: 44,
    height: 4.5,
    borderRadius: 999,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '4px 16px 10px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    flexShrink: 0,
  },
  headerLeft: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
  },
  symbolTag: {
    fontSize: 11,
    fontWeight: 600,
    padding: '2px 7px',
    borderRadius: 999,
  },
  closeBtn: {
    border: 'none',
    background: 'transparent',
    padding: 4,
    cursor: 'pointer',
  },
  body: {
    padding: '12px 16px 18px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  summaryPillBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 18,
    padding: '10px 14px',
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'solid',
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    fontSize: 12.5,
  },
  tabBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  tabPill: {
    border: 'none',
    borderRadius: 8,
    padding: '6px 12px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  analyticsWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: 12,
  },
  metricCell: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  perfBox: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderRadius: 10,
    padding: '10px 12px',
  },
  perfHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tableWrap: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 12,
    fontVariantNumeric: 'tabular-nums',
  },
  th: {
    textAlign: 'left',
    padding: '6px 8px',
    fontWeight: 600,
    fontSize: 11,
  },
  td: {
    padding: '8px',
  },
  closePosBtn: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderRadius: 4,
    background: 'transparent',
    padding: '2px 7px',
    fontSize: 11,
    cursor: 'pointer',
  },
  emptyText: {
    margin: '16px 0',
    fontSize: 12.5,
    textAlign: 'center',
  },
};
