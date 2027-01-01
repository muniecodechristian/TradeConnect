import { type CSSProperties, type FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FINNHUB_PAIRS, formatMarketPrice } from '../lib/backtestChartHelpers';

export type OrderSide = 'buy' | 'sell';
export type OrderExecutionType = 'market' | 'limit';

export interface OrderTicketSubmitPayload {
  side: OrderSide;
  orderType: OrderExecutionType;
  lots: number;
  limitPrice?: number;
  takeProfit?: number;
  stopLoss?: number;
}

interface BacktestOrderModalProps {
  symbol: string;
  initialSide: OrderSide;
  initialLots: string;
  latestPrice: number;
  accountBalance?: number;
  theme: 'dark' | 'light';
  onClose: () => void;
  onSubmit: (payload: OrderTicketSubmitPayload) => void;
}

export function BacktestOrderModal({
  symbol,
  initialSide,
  initialLots,
  latestPrice,
  accountBalance = 10_000,
  theme,
  onClose,
  onSubmit,
}: BacktestOrderModalProps) {
  const [side, setSide] = useState<OrderSide>(initialSide);
  const [orderType, setOrderType] = useState<OrderExecutionType>('market');
  const [lotsInput, setLotsInput] = useState(initialLots || '1');
  const [limitInput, setLimitInput] = useState(() => latestPrice.toFixed(FINNHUB_PAIRS.has(symbol) ? 4 : 2));
  const [tpEnabled, setTpEnabled] = useState(false);
  const [slEnabled, setSlEnabled] = useState(false);
  const [tpInput, setTpInput] = useState('');
  const [slInput, setSlInput] = useState('');
  const [error, setError] = useState('');

  const isDark = theme === 'dark';
  const surface = isDark ? '#131722' : '#ffffff';
  const subtle = isDark ? '#1e222d' : '#f8f9fd';
  const border = isDark ? '#2a2e39' : '#e0e3eb';
  const text = isDark ? '#d1d4dc' : '#131722';
  const muted = isDark ? '#787b86' : '#6a6d78';

  const decimals = FINNHUB_PAIRS.has(symbol) ? 4 : 2;
  const tickValue = FINNHUB_PAIRS.has(symbol) ? '0.0001 USD' : '0.01 USD';
  const sellPrice = latestPrice * 0.9999;
  const buyPrice = latestPrice;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function getDefaultExit(type: 'tp' | 'sl', targetSide: OrderSide): string {
    const base = orderType === 'limit' && Number(limitInput) > 0 ? Number(limitInput) : latestPrice;
    const pct = type === 'tp' ? 0.015 : 0.01;
    const factor =
      type === 'tp'
        ? targetSide === 'buy' ? 1 + pct : 1 - pct
        : targetSide === 'buy' ? 1 - pct : 1 + pct;
    return (base * factor).toFixed(decimals);
  }

  const entryRef =
    orderType === 'limit' && Number(limitInput) > 0 ? Number(limitInput) : latestPrice;
  const parsedLots = Number(lotsInput) > 0 ? Number(lotsInput) : 0;
  const safeBalance = accountBalance > 0 ? accountBalance : 10_000;

  const parsedTpValue = tpEnabled && tpInput.trim() !== '' ? Number(tpInput) : NaN;
  const parsedSlValue = slEnabled && slInput.trim() !== '' ? Number(slInput) : NaN;

  const tpDeltaDollars =
    Number.isFinite(parsedTpValue) && parsedTpValue > 0 && parsedLots > 0
      ? Math.abs(parsedTpValue - entryRef) * parsedLots
      : null;
  const slDeltaDollars =
    Number.isFinite(parsedSlValue) && parsedSlValue > 0 && parsedLots > 0
      ? Math.abs(entryRef - parsedSlValue) * parsedLots
      : null;

  const tpPercent = tpDeltaDollars !== null ? (tpDeltaDollars / safeBalance) * 100 : null;
  const slPercent = slDeltaDollars !== null ? (slDeltaDollars / safeBalance) * 100 : null;
  const rrRatio =
    tpDeltaDollars !== null && slDeltaDollars !== null && slDeltaDollars > 0
      ? tpDeltaDollars / slDeltaDollars
      : null;

  function inferSideFromLevels(
    nextTpEnabled: boolean,
    nextTpRaw: string,
    nextSlEnabled: boolean,
    nextSlRaw: string,
    refPrice: number,
  ): OrderSide | null {
    const tpVal = nextTpEnabled && nextTpRaw.trim() !== '' ? Number(nextTpRaw) : NaN;
    const slVal = nextSlEnabled && nextSlRaw.trim() !== '' ? Number(nextSlRaw) : NaN;

    const tpSide: OrderSide | null =
      Number.isFinite(tpVal) && tpVal > 0 && tpVal !== refPrice
        ? (tpVal > refPrice ? 'buy' : 'sell')
        : null;
    const slSide: OrderSide | null =
      Number.isFinite(slVal) && slVal > 0 && slVal !== refPrice
        ? (slVal < refPrice ? 'buy' : 'sell')
        : null;

    if (tpSide && slSide) {
      return tpSide === slSide ? tpSide : null;
    }
    return tpSide ?? slSide;
  }

  function handleTpInputChange(nextValue: string) {
    setTpInput(nextValue);
    setError('');
    const inferred = inferSideFromLevels(true, nextValue, slEnabled, slInput, entryRef);
    if (inferred) setSide(inferred);
  }

  function handleSlInputChange(nextValue: string) {
    setSlInput(nextValue);
    setError('');
    const inferred = inferSideFromLevels(tpEnabled, tpInput, true, nextValue, entryRef);
    if (inferred) setSide(inferred);
  }

  function handleToggleTp() {
    const next = !tpEnabled;
    setTpEnabled(next);
    if (next && !tpInput) {
      const def = getDefaultExit('tp', side);
      setTpInput(def);
    }
  }

  function handleToggleSl() {
    const next = !slEnabled;
    setSlEnabled(next);
    if (next && !slInput) {
      const def = getDefaultExit('sl', side);
      setSlInput(def);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    const lots = Number(lotsInput);
    if (!Number.isFinite(lots) || lots <= 0 || lots > 100_000) {
      setError('Nombre de lots invalide.');
      return;
    }

    const submitEntry = orderType === 'limit' ? Number(limitInput) : latestPrice;
    if (orderType === 'limit' && (!Number.isFinite(submitEntry) || submitEntry <= 0)) {
      setError('Prix limite invalide.');
      return;
    }

    let takeProfit: number | undefined;
    if (tpEnabled) {
      const parsedTp = Number(tpInput);
      if (!Number.isFinite(parsedTp) || parsedTp <= 0 || parsedTp === submitEntry) {
        setError('Prix Take Profit invalide.');
        return;
      }
      takeProfit = parsedTp;
    }

    let stopLoss: number | undefined;
    if (slEnabled) {
      const parsedSl = Number(slInput);
      if (!Number.isFinite(parsedSl) || parsedSl <= 0 || parsedSl === submitEntry) {
        setError('Prix Stop Loss invalide.');
        return;
      }
      stopLoss = parsedSl;
    }

    // Automatically determine final side from TP/SL instead of throwing a side-mismatch error.
    let finalSide: OrderSide = side;
    if (takeProfit !== undefined && stopLoss !== undefined) {
      const tpSide: OrderSide = takeProfit > submitEntry ? 'buy' : 'sell';
      const slSide: OrderSide = stopLoss < submitEntry ? 'buy' : 'sell';
      if (tpSide !== slSide) {
        setError('Le TP et le SL sont contradictoires par rapport au prix d’entrée.');
        return;
      }
      finalSide = tpSide;
    } else if (takeProfit !== undefined) {
      finalSide = takeProfit > submitEntry ? 'buy' : 'sell';
    } else if (stopLoss !== undefined) {
      finalSide = stopLoss < submitEntry ? 'buy' : 'sell';
    }

    if (finalSide !== side) setSide(finalSide);

    onSubmit({
      side: finalSide,
      orderType,
      lots,
      limitPrice: orderType === 'limit' ? submitEntry : undefined,
      takeProfit,
      stopLoss,
    });
  }

  return (
    <div
      style={styles.backdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Ordre ${symbol}`}
        style={{ ...styles.panel, backgroundColor: surface, borderColor: border, color: text }}
      >
        <header style={{ ...styles.header, borderBottomColor: border }}>
          <div style={styles.headerTitle}>
            <span style={{ ...styles.symbolBadge, backgroundColor: subtle, borderColor: border }}>
              {symbol}
            </span>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Ordre</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            style={{ ...styles.iconBtn, color: muted }}
          >
            <X size={16} />
          </button>
        </header>

        <form onSubmit={handleSubmit} style={styles.form} noValidate>
          {/* Sell / Buy Price Cards */}
          <div style={styles.sideGrid}>
            <button
              type="button"
              onClick={() => setSide('sell')}
              style={{
                ...styles.sideCard,
                backgroundColor: side === 'sell' ? 'rgba(242, 54, 69, 0.14)' : subtle,
                borderColor: side === 'sell' ? '#f23645' : border,
              }}
            >
              <span style={{ fontSize: 11, color: muted }}>Sell</span>
              <strong style={{ fontSize: 15, color: '#f23645', fontVariantNumeric: 'tabular-nums' }}>
                {formatMarketPrice(symbol, sellPrice)}
              </strong>
            </button>

            <button
              type="button"
              onClick={() => setSide('buy')}
              style={{
                ...styles.sideCard,
                backgroundColor: side === 'buy' ? 'rgba(41, 98, 255, 0.14)' : subtle,
                borderColor: side === 'buy' ? '#2962ff' : border,
              }}
            >
              <span style={{ fontSize: 11, color: muted }}>Buy</span>
              <strong style={{ fontSize: 15, color: '#2962ff', fontVariantNumeric: 'tabular-nums' }}>
                {formatMarketPrice(symbol, buyPrice)}
              </strong>
            </button>
          </div>

          {/* Execution Type Tabs: Marché / Limite */}
          <div style={{ ...styles.tabRow, borderBottomColor: border }}>
            {(['market', 'limit'] as const).map((type) => {
              const active = orderType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  style={{
                    ...styles.tabBtn,
                    color: active ? text : muted,
                    borderBottomColor: active ? '#2962ff' : 'transparent',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {type === 'market' ? 'Marché' : 'Limite'}
                </button>
              );
            })}
          </div>

          {orderType === 'limit' && (
            <div style={styles.field}>
              <label htmlFor="bt-order-limit" style={{ ...styles.label, color: muted }}>
                Prix limite
              </label>
              <input
                id="bt-order-limit"
                type="number"
                step="any"
                min="0"
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                style={{ ...styles.input, backgroundColor: subtle, borderColor: border, color: text }}
              />
            </div>
          )}

          {/* Unités / Lots */}
          <div style={styles.field}>
            <label htmlFor="bt-order-lots" style={{ ...styles.label, color: muted }}>
              Unités (Lots)
            </label>
            <input
              id="bt-order-lots"
              type="number"
              step="any"
              min="0.01"
              value={lotsInput}
              onChange={(e) => setLotsInput(e.target.value)}
              style={{ ...styles.input, backgroundColor: subtle, borderColor: border, color: text }}
            />
            <div style={{ ...styles.tickRow, color: muted }}>
              <span>Valeur du tick</span>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>{tickValue}</span>
            </div>
          </div>

          {/* Sorties: Take Profit & Stop Loss */}
          <div style={{ ...styles.exitsBox, borderTopColor: border }}>
            <div style={styles.exitHeader}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Sorties</span>
              {rrRatio !== null && (
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(41, 98, 255, 0.16)',
                    color: '#3b82f6',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {`R:R 1:${rrRatio.toFixed(2)}`}
                </span>
              )}
            </div>

            <div style={styles.exitBlock}>
              <div style={styles.exitHeader}>
                <label htmlFor="bt-order-tp" style={{ fontSize: 12, color: muted }}>
                  Take profit prix
                </label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={tpEnabled}
                  aria-label="Activer Take Profit"
                  onClick={handleToggleTp}
                  style={{
                    ...styles.switchTrack,
                    backgroundColor: tpEnabled ? '#22ab94' : border,
                  }}
                >
                  <span
                    style={{
                      ...styles.switchThumb,
                      transform: tpEnabled ? 'translateX(14px)' : 'translateX(0)',
                    }}
                  />
                </button>
              </div>
              {tpEnabled && (
                <>
                  {tpDeltaDollars !== null && tpPercent !== null && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#22ab94',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span>Gain potentiel</span>
                      <span>{`+${tpDeltaDollars.toFixed(2)} $ (+${tpPercent.toFixed(2)}%)`}</span>
                    </div>
                  )}
                  <input
                    id="bt-order-tp"
                    type="number"
                    step="any"
                    value={tpInput}
                    onChange={(e) => handleTpInputChange(e.target.value)}
                    style={{ ...styles.input, backgroundColor: subtle, borderColor: '#22ab94', color: text }}
                  />
                </>
              )}
            </div>

            <div style={styles.exitBlock}>
              <div style={styles.exitHeader}>
                <label htmlFor="bt-order-sl" style={{ fontSize: 12, color: muted }}>
                  Stop Loss prix
                </label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={slEnabled}
                  aria-label="Activer Stop Loss"
                  onClick={handleToggleSl}
                  style={{
                    ...styles.switchTrack,
                    backgroundColor: slEnabled ? '#f23645' : border,
                  }}
                >
                  <span
                    style={{
                      ...styles.switchThumb,
                      transform: slEnabled ? 'translateX(14px)' : 'translateX(0)',
                    }}
                  />
                </button>
              </div>
              {slEnabled && (
                <>
                  {slDeltaDollars !== null && slPercent !== null && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#f23645',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span>Risque</span>
                      <span>{`-${slDeltaDollars.toFixed(2)} $ (-${slPercent.toFixed(2)}%)`}</span>
                    </div>
                  )}
                  <input
                    id="bt-order-sl"
                    type="number"
                    step="any"
                    value={slInput}
                    onChange={(e) => handleSlInputChange(e.target.value)}
                    style={{ ...styles.input, backgroundColor: subtle, borderColor: '#f23645', color: text }}
                  />
                </>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" style={styles.errorBox}>
              {error}
            </div>
          )}

          <button
            type="submit"
            style={{
              ...styles.submitBtn,
              backgroundColor: side === 'buy' ? '#2962ff' : '#f23645',
            }}
          >
            {side === 'buy' ? `Acheter ${lotsInput || 1} ${symbol}` : `Vendre ${lotsInput || 1} ${symbol}`}
          </button>
        </form>
      </aside>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 80,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    display: 'flex',
    justifyContent: 'flex-end',
    padding: 12,
  },
  panel: {
    width: '100%',
    maxWidth: 330,
    maxHeight: '100%',
    overflowY: 'auto',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'solid',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  symbolBadge: {
    padding: '3px 8px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 11.5,
    fontWeight: 700,
  },
  iconBtn: {
    border: 'none',
    background: 'transparent',
    padding: 4,
    cursor: 'pointer',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
    padding: 14,
  },
  sideGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
  },
  sideCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
    padding: '10px 12px',
    borderRadius: 8,
    borderWidth: 1.5,
    borderStyle: 'solid',
    cursor: 'pointer',
  },
  tabRow: {
    display: 'flex',
    gap: 16,
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
  },
  tabBtn: {
    border: 'none',
    borderBottomWidth: 2,
    borderBottomStyle: 'solid',
    background: 'transparent',
    padding: '6px 2px',
    fontSize: 12.5,
    cursor: 'pointer',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 11.5,
    fontWeight: 600,
  },
  input: {
    height: 36,
    padding: '0 10px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 13,
    fontVariantNumeric: 'tabular-nums',
    outline: 'none',
  },
  tickRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: 11,
    marginTop: 2,
  },
  exitsBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
  },
  exitBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  exitHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchTrack: {
    width: 32,
    height: 18,
    borderRadius: 999,
    border: 'none',
    padding: 2,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },
  switchThumb: {
    width: 14,
    height: 14,
    borderRadius: '50%',
    backgroundColor: '#ffffff',
    transition: 'transform 150ms ease',
  },
  errorBox: {
    padding: '8px 10px',
    borderRadius: 6,
    backgroundColor: 'rgba(242, 54, 69, 0.14)',
    color: '#f23645',
    fontSize: 11.5,
  },
  submitBtn: {
    height: 40,
    borderRadius: 8,
    border: 'none',
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 4,
  },
};
