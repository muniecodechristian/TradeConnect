import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ArrowUpRight, ChevronDown, ChevronUp, RotateCcw, Search } from 'lucide-react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import { api } from '../lib/api';
import './BacktestPage.css';

const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d'] as const;
type MarketTimeframe = (typeof timeframes)[number];
type TradeSide = 'buy' | 'sell';
type OrderType = 'market' | 'limit';
type DataTab = 'candles' | 'simulations';

interface MarketCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface MarketCandlesResponse {
  candles: MarketCandle[];
}

interface SimulatedOrder {
  id: number;
  side: TradeSide;
  time: number;
  price: number;
  amount: number;
}

interface ChartState {
  chart: IChartApi;
  candles: ISeriesApi<'Candlestick'>;
  volume: ISeriesApi<'Histogram'>;
}

function CandleChart({
  candles,
  theme,
  loading,
  error,
  onRetry,
}: {
  candles: MarketCandle[];
  theme: 'dark' | 'light';
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  const chartElement = useRef<HTMLDivElement>(null);
  const [chartState, setChartState] = useState<ChartState | null>(null);

  useEffect(() => {
    if (!chartElement.current) return;

    const isLight = theme === 'light';
    const instance = createChart(chartElement.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: isLight ? '#ffffff' : '#0b0d13' },
        textColor: isLight ? '#667586' : '#8a91a1',
        fontFamily: 'Geist, sans-serif',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isLight ? '#26384b0d' : '#ffffff08' },
        horzLines: { color: isLight ? '#26384b12' : '#ffffff0b' },
      },
      rightPriceScale: { borderColor: isLight ? '#26384b20' : '#ffffff12', scaleMargins: { top: 0.08, bottom: 0.2 } },
      timeScale: { borderColor: isLight ? '#26384b20' : '#ffffff12', timeVisible: true, secondsVisible: false },
      crosshair: {
        vertLine: { color: isLight ? '#60758a66' : '#8892a566' },
        horzLine: { color: isLight ? '#60758a66' : '#8892a566' },
      },
    });
    const candleSeries = instance.addSeries(CandlestickSeries, {
      upColor: '#4fd1b5',
      downColor: '#f05b78',
      borderVisible: false,
      wickUpColor: '#73e2cb',
      wickDownColor: '#ff7a91',
    });
    const volumeSeries = instance.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
      color: '#43bfa044',
    });
    instance.priceScale('volume').applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    instance.timeScale().fitContent();
    setChartState({ chart: instance, candles: candleSeries, volume: volumeSeries });

    return () => {
      instance.remove();
    };
  }, [theme]);

  useEffect(() => {
    if (!chartState) return;
    const { chart, candles: candleSeries, volume: volumeSeries } = chartState;
    if (candles.length === 0) return;

    candleSeries.setData(candles.map((candle) => ({
      time: candle.time as UTCTimestamp,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    })));
    volumeSeries.setData(candles.map((candle) => ({
      time: candle.time as UTCTimestamp,
      value: candle.volume,
      color: candle.close >= candle.open ? '#43bfa44d' : '#f05b784d',
    })));
    chart.timeScale().fitContent();
  }, [chartState, candles]);

  return (
    <div className="backtest-chart-area">
      <div ref={chartElement} className="backtest-chart-canvas" aria-label="Graphique en chandeliers" />
      {loading && <div className="backtest-chart-state">Chargement des données marché…</div>}
      {error && (
        <div className="backtest-chart-state error">
          <span>{error}</span>
          <button type="button" onClick={onRetry}>Réessayer</button>
        </div>
      )}
    </div>
  );
}

export default function BacktestPage() {
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [symbolInput, setSymbolInput] = useState('BTCUSDT');
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('1h');
  const [candles, setCandles] = useState<MarketCandle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (
    document.querySelector('.tradeconnect-layout')?.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  ));
  const [side, setSide] = useState<TradeSide>('buy');
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [amount, setAmount] = useState('100');
  const [limitPrice, setLimitPrice] = useState('');
  const [slippage, setSlippage] = useState('0.5');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DataTab>('candles');
  const [orders, setOrders] = useState<SimulatedOrder[]>([]);
  const [tradeFeedback, setTradeFeedback] = useState('');

  useEffect(() => {
    const shell = document.querySelector('.tradeconnect-layout');
    if (!shell) return;
    const observer = new MutationObserver(() => {
      setTheme(shell.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    });
    observer.observe(shell, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const secondsPerCandle: Record<MarketTimeframe, number> = {
      '1m': 60,
      '5m': 300,
      '15m': 900,
      '1h': 3600,
      '4h': 14_400,
      '1d': 86_400,
    };

    async function loadCandles() {
      setLoading(true);
      setError('');
      try {
        const to = Math.floor(Date.now() / 1000);
        const from = to - secondsPerCandle[timeframe] * 500;
        const { data } = await api.get<MarketCandlesResponse>('/market/candles', {
          params: { symbol, timeframe, from, to },
          signal: controller.signal,
        });
        const nextCandles = data.candles
          .filter((candle) => Number.isFinite(candle.time) && Number.isFinite(candle.close))
          .sort((left, right) => left.time - right.time);
        if (nextCandles.length === 0) throw new Error('Aucune bougie disponible pour cette paire.');
        setCandles(nextCandles);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        const status = axios.isAxiosError(loadError) ? loadError.response?.status : undefined;
        if (status === 401) {
          setError('L’API marché refuse la requête publique. Vérifiez le déploiement du backend.');
        } else {
          const statusLabel = status ? ` (HTTP ${status})` : '';
          setError(loadError instanceof Error && !axios.isAxiosError(loadError)
            ? loadError.message
            : `API marché indisponible${statusLabel}. Vérifiez le backend et réessayez.`);
        }
        setCandles([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCandles();
    return () => controller.abort();
  }, [reloadKey, symbol, timeframe]);

  const latestCandle = candles[candles.length - 1];
  const firstCandle = candles[0];
  const latestPrice = latestCandle?.close ?? null;
  const periodChange = firstCandle && latestCandle
    ? ((latestCandle.close - firstCandle.open) / firstCandle.open) * 100
    : null;
  const periodHigh = candles.length ? Math.max(...candles.map((candle) => candle.high)) : null;
  const periodLow = candles.length ? Math.min(...candles.map((candle) => candle.low)) : null;
  const totalVolume = candles.reduce((total, candle) => total + candle.volume, 0);
  const bullishCount = candles.filter((candle) => candle.close >= candle.open).length;
  const bullishRatio = candles.length ? Math.round((bullishCount / candles.length) * 100) : 0;
  const previewPrice = orderType === 'limit'
    ? (limitPrice.trim() ? Number(limitPrice) : latestPrice)
    : latestPrice;

  function simulateOrder() {
    const quoteAmount = Number(amount);
    if (!latestPrice || !Number.isFinite(quoteAmount) || quoteAmount <= 0) {
      setTradeFeedback('Saisissez un montant valide et attendez le prix du marché.');
      return;
    }
    if (!Number.isFinite(previewPrice) || !previewPrice || previewPrice <= 0) {
      setTradeFeedback('Saisissez un prix limite valide.');
      return;
    }
    const slippagePercent = Number(slippage);
    if (!Number.isFinite(slippagePercent) || slippagePercent < 0 || slippagePercent > 10) {
      setTradeFeedback('Le slippage doit être compris entre 0 et 10 %.');
      return;
    }
    const slippageFactor = orderType === 'market' ? 1 + (side === 'buy' ? 1 : -1) * slippagePercent / 100 : 1;
    const executionPrice = previewPrice * slippageFactor;
    setOrders((current) => [{
      id: Date.now(),
      side,
      time: Date.now(),
      price: executionPrice,
      amount: quoteAmount,
    }, ...current]);
    setActiveTab('simulations');
    setTradeFeedback(`Simulation ${side === 'buy' ? 'achat' : 'vente'} enregistrée localement.`);
  }

  return (
    <section className="backtest-page" aria-label="Backtest trading view">
      <div className="backtest-shell">
        <header className="backtest-topbar">
          <form className="backtest-search-box" onSubmit={(event) => { event.preventDefault(); setSymbol(symbolInput.trim().toUpperCase()); }}>
            <Search className="backtest-search-icon" size={14} />
            <input aria-label="Symbole de marché" value={symbolInput} onChange={(event) => setSymbolInput(event.target.value)} />
            <button type="submit" className="backtest-search-shortcut" aria-label="Charger la paire"><ArrowUpRight size={13} /></button>
          </form>
          <span className="backtest-source-label"><i /> Données de marché Binance</span>
        </header>

        <div className="backtest-layout">
          <main className="backtest-main-panel">
            <div className="backtest-header-row">
              <div className="backtest-pair-pill">
                <span className="pair-badge">{symbol}</span>
                <span className="pair-sub">·</span>
                <span className="pair-symbol">Binance Spot</span>
                <span className="pair-bullet">•</span>
              </div>

              <div className="backtest-price-block">
                <span className="price">{latestPrice === null ? '—' : `$${latestPrice.toLocaleString('en-US', { maximumFractionDigits: 6 })}`}</span>
                <span className={`price-change ${periodChange !== null && periodChange < 0 ? 'negative' : 'positive'}`}>
                  {periodChange === null ? timeframe : `${periodChange >= 0 ? '+' : ''}${periodChange.toFixed(2)}%`}
                </span>
              </div>

              <div className="backtest-metrics">
                <div className="metric"><span>Intervalle</span><strong>{timeframe}</strong></div>
                <div className="metric"><span>Chandelles</span><strong>{candles.length}</strong></div>
              </div>
            </div>

            <div className="backtest-chart-panel">
              <div className="backtest-timeframes" role="group" aria-label="Intervalle du graphique">
                {timeframes.map((interval) => (
                  <button type="button" key={interval} className={timeframe === interval ? 'active' : ''} onClick={() => setTimeframe(interval)}>
                    {interval}
                  </button>
                ))}
              </div>
              <CandleChart
                candles={candles}
                theme={theme}
                loading={loading}
                error={error}
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            </div>

            <div className="backtest-table-header" role="tablist" aria-label="Données du backtest">
              <button type="button" role="tab" aria-selected={activeTab === 'candles'} className={activeTab === 'candles' ? 'active' : ''} onClick={() => setActiveTab('candles')}>
                Bougies <span>{candles.length}</span>
              </button>
              <button type="button" role="tab" aria-selected={activeTab === 'simulations'} className={activeTab === 'simulations' ? 'active' : ''} onClick={() => setActiveTab('simulations')}>
                Simulations <span>{orders.length}</span>
              </button>
            </div>

            <div className="backtest-table-wrap">
              <table className="backtest-table">
                {activeTab === 'candles' ? (
                  <>
                    <thead><tr><th>Heure</th><th>Ouverture</th><th>Plus haut</th><th>Plus bas</th><th>Clôture</th><th>Volume</th></tr></thead>
                    <tbody>
                      {candles.slice(-10).reverse().map((candle) => (
                        <tr key={candle.time}>
                          <td>{new Date(candle.time * 1000).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                          <td>{candle.open.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td className="positive">{candle.high.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td className="negative">{candle.low.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td>{candle.close.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td>{candle.volume.toLocaleString('en-US', { maximumFractionDigits: 3 })}</td>
                        </tr>
                      ))}
                      {!loading && candles.length === 0 && <tr><td colSpan={6}>Aucune donnée à afficher.</td></tr>}
                    </tbody>
                  </>
                ) : (
                  <>
                    <thead><tr><th>Heure</th><th>Sens</th><th>Montant USDT</th><th>Prix estimé</th><th>Type</th></tr></thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td>{new Date(order.time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                          <td className={order.side === 'buy' ? 'positive' : 'negative'}>{order.side === 'buy' ? 'Achat' : 'Vente'}</td>
                          <td>{order.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'USD' })}</td>
                          <td>{order.price.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td>Simulation</td>
                        </tr>
                      ))}
                      {orders.length === 0 && <tr><td colSpan={5}>Aucune simulation. Le ticket ne passe aucun ordre réel.</td></tr>}
                    </tbody>
                  </>
                )}
              </table>
            </div>
          </main>

          <aside className="backtest-side-panel">
            <div className="trade-card">
              <div className="trade-card-header">
                <button type="button" className={side === 'buy' ? 'active' : ''} aria-pressed={side === 'buy'} onClick={() => { setSide('buy'); setTradeFeedback(''); }}>Acheter</button>
                <button type="button" className={side === 'sell' ? 'active sell-active' : ''} aria-pressed={side === 'sell'} onClick={() => { setSide('sell'); setTradeFeedback(''); }}>Vendre</button>
              </div>

              <div className="trade-card-body">
                <div className="trade-title-row">
                  <span>{side === 'buy' ? 'Simulation d’achat' : 'Simulation de vente'}</span>
                  <span>{symbol}</span>
                </div>

                <label className="trade-field">
                  <span>Montant en USDT</span>
                  <div className="field-box">
                    <input aria-label="Montant simulé en USDT" type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} />
                    <span>USDT</span>
                  </div>
                </label>

                <div className="trade-range-row">
                  <button type="button" onClick={() => { setAmount('100'); setTradeFeedback(''); }}><RotateCcw size={11} /> Réinitialiser</button>
                  <div className="range-scale" role="group" aria-label="Montants prédéfinis">
                    {[50, 100, 250, 500].map((preset) => (
                      <button type="button" key={preset} className={Number(amount) === preset ? 'active' : ''} onClick={() => setAmount(String(preset))}>{preset}</button>
                    ))}
                  </div>
                </div>

                <div className="trade-order-type" role="group" aria-label="Type d’ordre simulé">
                  <button type="button" className={orderType === 'market' ? 'active' : ''} onClick={() => setOrderType('market')}>Marché</button>
                  <button type="button" className={orderType === 'limit' ? 'active' : ''} onClick={() => setOrderType('limit')}>Limite</button>
                </div>

                {orderType === 'limit' && (
                  <label className="trade-field">
                    <span>Prix limite</span>
                    <div className="field-box">
                      <input aria-label="Prix limite" type="number" min="0" step="any" value={limitPrice || (latestPrice ? String(latestPrice) : '')} onChange={(event) => setLimitPrice(event.target.value)} />
                      <span>USDT</span>
                    </div>
                  </label>
                )}

                <button type="button" className="trade-toggle" aria-expanded={advancedOpen} onClick={() => setAdvancedOpen((open) => !open)}>
                  <span>Réglages avancés</span>{advancedOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {advancedOpen && (
                  <div className="trade-advanced-fields">
                    <label className="trade-field"><span>Slippage maximal (%)</span><input aria-label="Slippage maximal en pourcentage" type="number" min="0" max="10" step="0.1" value={slippage} onChange={(event) => setSlippage(event.target.value)} /></label>
                    <div className="trade-estimate"><span>Quantité estimée</span><strong>{previewPrice ? `${(Number(amount) / previewPrice).toLocaleString('en-US', { maximumSignificantDigits: 7 })} ${symbol.replace(/USDT$/, '')}` : '—'}</strong></div>
                  </div>
                )}

                <button type="button" className={`buy-button ${side === 'sell' ? 'sell-button' : ''}`} onClick={simulateOrder}>
                  {side === 'buy' ? 'Simuler l’achat' : 'Simuler la vente'}
                </button>
                {tradeFeedback && <p className="trade-feedback" role="status">{tradeFeedback}</p>}
                <p className="simulation-note">Simulation locale uniquement · aucun ordre réel envoyé.</p>
              </div>
            </div>

            <div className="stats-card">
              <div className="stats-grid">
                <div><span>Variation</span><strong className={periodChange !== null && periodChange < 0 ? 'negative' : 'positive'}>{periodChange === null ? '—' : `${periodChange >= 0 ? '+' : ''}${periodChange.toFixed(2)}%`}</strong></div>
                <div><span>Plus haut</span><strong>{periodHigh?.toLocaleString('en-US', { maximumFractionDigits: 5 }) ?? '—'}</strong></div>
                <div><span>Plus bas</span><strong>{periodLow?.toLocaleString('en-US', { maximumFractionDigits: 5 }) ?? '—'}</strong></div>
                <div><span>Volume</span><strong>{totalVolume.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })}</strong></div>
              </div>

              <div className="stats-list">
                <div><span>Chandelles</span><strong>{candles.length}</strong></div>
                <div><span>Haussières</span><strong>{bullishCount}</strong></div>
                <div><span>Baissières</span><strong>{candles.length - bullishCount}</strong></div>
              </div>

              <div className="mini-progress">
                <div className="progress-labels"><span>Part de chandelles haussières</span><span>{bullishRatio}%</span></div>
                <div className="progress-bar"><span className="buy" style={{ width: `${bullishRatio}%` }} /></div>
                <div className="progress-meta"><span>{bullishCount} haussières</span><span>{candles.length - bullishCount} baissières</span></div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
