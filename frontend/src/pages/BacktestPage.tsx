import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Maximize2,
  Minimize2,
  Minus,
  RotateCcw,
  Search,
  Sigma,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useTranslation } from 'react-i18next';
import { api, publicApi } from '../lib/api';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '../components/ui/select';
import './BacktestPage.css';

const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d'] as const;
const cryptoPairs = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT', 'DOGEUSDT', 'AVAXUSDT', 'LINKUSDT', 'LTCUSDT'];
const forexPairs = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD'];
const metalPairs = ['XAUUSD', 'XAGUSD'];
const finnhubPairs = new Set([...forexPairs, ...metalPairs]);
const allPairs = [...cryptoPairs, ...forexPairs, ...metalPairs];
type MarketTimeframe = (typeof timeframes)[number];
const timeframeSeconds: Record<MarketTimeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '4h': 14_400,
  '1d': 86_400,
};
type TradeSide = 'buy' | 'sell';
type OrderType = 'market' | 'limit';
type DataTab = 'candles' | 'simulations';
type DrawingTool = 'cursor' | 'trendline' | 'fibonacci' | 'horizontal';
type PersistentDrawingTool = Exclude<DrawingTool, 'cursor'>;
type LiveStatus = 'connecting' | 'live' | 'reconnecting' | 'paused' | 'offline' | 'historical';

interface MarketCandle {
  provider: 'binance' | 'finnhub';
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

async function fetchBinanceCandles(
  symbol: string,
  timeframe: MarketTimeframe,
  from: number,
  to: number,
  signal: AbortSignal,
): Promise<MarketCandle[]> {
  const interval = timeframeSeconds[timeframe];
  const startTime = Math.ceil(from / interval) * interval * 1000;
  const endTime = (Math.floor(to / interval) * interval - 1) * 1000;
  const endpoints = [
    'https://data-api.binance.vision/api/v3/klines',
    'https://api.binance.com/api/v3/klines',
  ];
  let lastError: Error | undefined;

  for (const endpoint of endpoints) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set('symbol', symbol);
      url.searchParams.set('interval', timeframe);
      url.searchParams.set('startTime', String(startTime));
      url.searchParams.set('endTime', String(endTime));
      url.searchParams.set('limit', '500');

      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`Binance returned HTTP ${response.status}.`);
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) throw new Error('Binance returned an invalid candle response.');

      return payload.flatMap((row): MarketCandle[] => {
        if (!Array.isArray(row) || row.length < 6) return [];
        const [timestamp, open, high, low, close, volume] = row.slice(0, 6).map(Number);
        if (
          !Number.isSafeInteger(timestamp)
          || ![open, high, low, close, volume].every(Number.isFinite)
        ) return [];

        return [{
          provider: 'binance',
          time: Math.floor(timestamp / 1000),
          open,
          high,
          low,
          close,
          volume,
        }];
      });
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error instanceof Error ? error : new Error('Binance candle request failed.');
    }
  }

  throw lastError ?? new Error('Binance candle request failed.');
}

function getQuoteCurrency(symbol: string): string {
  return symbol.endsWith('USDT') ? 'USDT' : symbol.slice(-3);
}

function formatMarketPrice(symbol: string, value: number): string {
  const formatted = value.toLocaleString('en-US', { maximumFractionDigits: 6 });
  return symbol.endsWith('USD') || symbol.endsWith('USDT') ? `$${formatted}` : formatted;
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

interface ChartPoint {
  time: number;
  price: number;
}

interface ChartDrawing {
  id: number;
  tool: PersistentDrawingTool;
  start: ChartPoint;
  end: ChartPoint;
}

interface PlotSize {
  width: number;
  height: number;
}

function toUnixSeconds(time: Time | null): number | null {
  if (typeof time === 'number') return time;
  if (typeof time === 'string') {
    const parsed = Date.parse(time);
    return Number.isFinite(parsed) ? Math.floor(parsed / 1000) : null;
  }
  if (time && typeof time === 'object') {
    return Math.floor(Date.UTC(time.year, time.month - 1, time.day) / 1000);
  }
  return null;
}

function CandleChart({
  candles,
  dataKey,
  theme,
  loading,
  error,
  onRetry,
  drawingTool,
  drawings,
  onAddDrawing,
}: {
  candles: MarketCandle[];
  dataKey: string;
  theme: 'dark' | 'light';
  loading: boolean;
  error: string;
  onRetry: () => void;
  drawingTool: DrawingTool;
  drawings: ChartDrawing[];
  onAddDrawing: (drawing: ChartDrawing) => void;
}) {
  const { t } = useTranslation();
  const chartElement = useRef<HTMLDivElement>(null);
  const [chartState, setChartState] = useState<ChartState | null>(null);
  const [plotSize, setPlotSize] = useState<PlotSize>({ width: 0, height: 0 });
  const [draftStart, setDraftStart] = useState<ChartPoint | null>(null);
  const [draftEnd, setDraftEnd] = useState<ChartPoint | null>(null);
  const appliedDataKey = useRef('');
  const drawingSequence = useRef(0);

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
    appliedDataKey.current = '';
    setChartState({ chart: instance, candles: candleSeries, volume: volumeSeries });

    return () => {
      instance.remove();
    };
  }, [theme]);

  useEffect(() => {
    if (!chartState) return;
    const { chart, candles: candleSeries, volume: volumeSeries } = chartState;
    if (loading) return;

    if (candles.length === 0) {
      candleSeries.setData([]);
      volumeSeries.setData([]);
      appliedDataKey.current = dataKey;
      return;
    }

    const candleData = candles.map((candle) => ({
      time: Number(candle.time) as UTCTimestamp,
      open: Number(candle.open),
      high: Number(candle.high),
      low: Number(candle.low),
      close: Number(candle.close),
    }));
    const volumeData = candles.map((candle) => ({
      time: Number(candle.time) as UTCTimestamp,
      value: Number(candle.volume),
      color: candle.close >= candle.open ? '#43bfa44d' : '#f05b784d',
    }));
    if (appliedDataKey.current !== dataKey) {
      candleSeries.setData(candleData);
      volumeSeries.setData(volumeData);
      appliedDataKey.current = dataKey;
      chart.timeScale().fitContent();
      return;
    }

    try {
      candleSeries.update(candleData[candleData.length - 1]);
      volumeSeries.update(volumeData[volumeData.length - 1]);
    } catch {
      candleSeries.setData(candleData);
      volumeSeries.setData(volumeData);
    }
  }, [chartState, candles, dataKey, loading]);

  useEffect(() => {
    if (!chartState || !chartElement.current) return;
    const { chart } = chartState;
    const updatePlotSize = () => {
      const element = chartElement.current;
      if (!element) return;
      setPlotSize({
        width: chart.timeScale().width(),
        height: Math.max(0, element.clientHeight - chart.timeScale().height()),
      });
    };
    const observer = new ResizeObserver(updatePlotSize);
    observer.observe(chartElement.current);
    chart.timeScale().subscribeVisibleLogicalRangeChange(updatePlotSize);
    updatePlotSize();
    return () => {
      observer.disconnect();
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(updatePlotSize);
    };
  }, [chartState]);

  useEffect(() => {
    setDraftStart(null);
    setDraftEnd(null);
  }, [dataKey, drawingTool]);

  function pointFromPointer(event: React.PointerEvent<SVGSVGElement>): ChartPoint | null {
    if (!chartState || plotSize.width <= 0) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const time = toUnixSeconds(chartState.chart.timeScale().coordinateToTime(event.clientX - rect.left));
    const price = chartState.candles.coordinateToPrice(event.clientY - rect.top);
    return time === null || price === null ? null : { time, price: Number(price) };
  }

  function onDrawingPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (drawingTool === 'cursor') return;
    const point = pointFromPointer(event);
    if (!point) return;
    event.preventDefault();
    if (drawingTool === 'horizontal') {
      drawingSequence.current += 1;
      onAddDrawing({ id: drawingSequence.current, tool: 'horizontal', start: point, end: point });
      return;
    }
    if (!draftStart) {
      setDraftStart(point);
      setDraftEnd(point);
      return;
    }
    drawingSequence.current += 1;
    onAddDrawing({ id: drawingSequence.current, tool: drawingTool, start: draftStart, end: point });
    setDraftStart(null);
    setDraftEnd(null);
  }

  function onDrawingPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (!draftStart) return;
    const point = pointFromPointer(event);
    if (point) setDraftEnd(point);
  }

  const displayedDrawings = draftStart && draftEnd
    ? [...drawings, { id: -1, tool: drawingTool === 'cursor' ? 'trendline' : drawingTool, start: draftStart, end: draftEnd } as ChartDrawing]
    : drawings;

  function renderDrawing(drawing: ChartDrawing) {
    if (!chartState) return null;
    const { chart, candles: candleSeries } = chartState;
    const x1Value = drawing.tool === 'horizontal'
      ? 0
      : chart.timeScale().timeToCoordinate(drawing.start.time as UTCTimestamp);
    const x2Value = drawing.tool === 'horizontal'
      ? plotSize.width
      : chart.timeScale().timeToCoordinate(drawing.end.time as UTCTimestamp);
    const y1Value = candleSeries.priceToCoordinate(drawing.start.price);
    const y2Value = drawing.tool === 'horizontal'
      ? y1Value
      : candleSeries.priceToCoordinate(drawing.end.price);
    if (x1Value === null || x2Value === null || y1Value === null || y2Value === null) return null;
    const x1 = Number(x1Value);
    const x2 = Number(x2Value);
    const y1 = Number(y1Value);
    const y2 = Number(y2Value);
    const stroke = theme === 'light' ? '#1769d2' : '#54a6ff';

    if (drawing.tool === 'fibonacci') {
      const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
      return (
        <g key={drawing.id} className="backtest-drawing backtest-fibonacci" stroke={stroke}>
          {levels.map((level) => {
            const price = drawing.start.price + (drawing.end.price - drawing.start.price) * level;
            const y = candleSeries.priceToCoordinate(price);
            if (y === null) return null;
            const levelY = Number(y);
            return (
              <g key={level}>
                <line x1={x1} y1={levelY} x2={x2} y2={levelY} />
                <text x={Math.min(plotSize.width - 34, Math.max(x1, x2) + 4)} y={levelY - 3}>{`${(level * 100).toFixed(1)}%`}</text>
              </g>
            );
          })}
          <line className="backtest-fibonacci-anchor" x1={x1} y1={y1} x2={x2} y2={y2} />
        </g>
      );
    }

    return (
      <g key={drawing.id} className={`backtest-drawing ${drawing.tool === 'horizontal' ? 'backtest-horizontal-line' : 'backtest-trendline'}`} stroke={stroke}>
        <line x1={x1} y1={y1} x2={x2} y2={drawing.tool === 'horizontal' ? y1 : y2} />
        {drawing.tool === 'trendline' && <><circle cx={x1} cy={y1} r="3" /><circle cx={x2} cy={y2} r="3" /></>}
        {drawing.tool === 'horizontal' && <text x={Math.max(4, plotSize.width - 54)} y={y1 - 4}>{drawing.start.price.toPrecision(7)}</text>}
      </g>
    );
  }

  return (
    <div className="backtest-chart-area">
      <div ref={chartElement} className="backtest-chart-canvas" aria-label={t('backtest.chart')} />
      <svg
        className={`backtest-drawing-layer ${drawingTool === 'cursor' ? '' : 'is-active'}`}
        width={plotSize.width}
        height={plotSize.height}
        aria-label={t('backtest.drawingLayer')}
        onPointerDown={onDrawingPointerDown}
        onPointerMove={onDrawingPointerMove}
        onPointerLeave={() => { if (draftStart) setDraftEnd(null); }}
      >
        {displayedDrawings.map(renderDrawing)}
      </svg>
      {loading && <div className="backtest-chart-state">{t('backtest.marketDataLoading')}</div>}
      {error && (
        <div className="backtest-chart-state error">
          <span>{error}</span>
          <button type="button" onClick={onRetry}>{t('backtest.retry')}</button>
        </div>
      )}
    </div>
  );
}

export default function BacktestPage() {
  const { t, i18n } = useTranslation();
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [symbolInput, setSymbolInput] = useState('BTCUSDT');
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('1h');
  const [candles, setCandles] = useState<MarketCandle[]>([]);
  const [loadedDataKey, setLoadedDataKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cacheWriteError, setCacheWriteError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (
    document.querySelector('.tradeconnect-layout')?.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  ));
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('cursor');
  const [drawings, setDrawings] = useState<ChartDrawing[]>([]);
  const [side, setSide] = useState<TradeSide>('buy');
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [amount, setAmount] = useState('100');
  const [limitPrice, setLimitPrice] = useState('');
  const [slippage, setSlippage] = useState('0.5');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DataTab>('candles');
  const [orders, setOrders] = useState<SimulatedOrder[]>([]);
  const [backtestSessionId, setBacktestSessionId] = useState<string | null>(null);
  const [replayIndex, setReplayIndex] = useState(0);
  const [isReplayPlaying, setIsReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(1);
  const [tradeFeedback, setTradeFeedback] = useState('');
  const [isChartFullscreen, setIsChartFullscreen] = useState(false);
  const persistedCandleTimeRef = useRef<number | null>(null);
  const persistenceAttemptedThroughRef = useRef<number | null>(null);
  const persistenceInFlightRef = useRef(false);
  const quoteCurrency = getQuoteCurrency(symbol);
  const marketSource = finnhubPairs.has(symbol) ? 'Finnhub FX' : 'Binance Spot';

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
    const requestKey = `${symbol}:${timeframe}:${reloadKey}`;
    persistedCandleTimeRef.current = null;
    persistenceAttemptedThroughRef.current = null;
    persistenceInFlightRef.current = false;
    setCacheWriteError('');

    async function loadCandles() {
      setLoading(true);
      setError('');
      setLiveStatus('connecting');
      try {
        const to = Math.floor(Date.now() / 1000);
        const from = to - timeframeSeconds[timeframe] * 500;
        let nextCandles: MarketCandle[];
        try {
          const { data } = await publicApi.get<MarketCandlesResponse>('/market/candles', {
            params: { symbol, timeframe, from, to },
            signal: controller.signal,
          });
          nextCandles = data.candles
            .filter((candle) => Number.isFinite(candle.time) && Number.isFinite(candle.close))
            .sort((left, right) => left.time - right.time);
          if (nextCandles.length === 0) throw new Error(i18n.t('backtest.noCandlesForPair'));
        } catch (marketApiError) {
          if (controller.signal.aborted || finnhubPairs.has(symbol)) throw marketApiError;
          nextCandles = await fetchBinanceCandles(symbol, timeframe, from, to, controller.signal);
        }
        if (nextCandles.length === 0) throw new Error(i18n.t('backtest.noCandlesForPair'));
        const latestCachedTime = nextCandles[nextCandles.length - 1].time;
        persistedCandleTimeRef.current = latestCachedTime;
        persistenceAttemptedThroughRef.current = latestCachedTime;
        setCandles(nextCandles);
        setLoadedDataKey(requestKey);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        const status = axios.isAxiosError(loadError) ? loadError.response?.status : undefined;
        const responseMessage = axios.isAxiosError<{ message?: unknown }>(loadError)
          ? loadError.response?.data?.message
          : undefined;
        if (
          status === 401
          && typeof responseMessage === 'string'
          && responseMessage.toLowerCase().includes('finnhub')
        ) {
          setError(i18n.t('backtest.finnhubKeyError'));
        } else if (status === 401) {
          setError(i18n.t('backtest.unauthorizedMarketError'));
        } else {
          const statusLabel = status ? ` (HTTP ${status})` : '';
          setError(loadError instanceof Error && !axios.isAxiosError(loadError)
            ? loadError.message
            : i18n.t('backtest.marketUnavailableError', { status: statusLabel }));
        }
        setCandles([]);
        setLoadedDataKey(requestKey);
        setLiveStatus('offline');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCandles();
    return () => controller.abort();
  }, [i18n, reloadKey, symbol, timeframe]);

  useEffect(() => {
    if (loading || candles.length === 0) return;
    setLiveStatus('historical');
  }, [candles.length, loading, symbol, timeframe]);

  useEffect(() => {
    setDrawings([]);
  }, [symbol, timeframe]);

  const visibleCandles = replayIndex === 0
    ? (candles[0] ? [candles[0]] : [])
    : candles.slice(0, replayIndex + 1);

  useEffect(() => {
    setIsReplayPlaying(false);
    setReplayIndex(0);
    setBacktestSessionId(null);
  }, [symbol, timeframe, candles]);

  useEffect(() => {
    if (!isReplayPlaying || candles.length === 0) return;
    const interval = window.setInterval(() => {
      setReplayIndex((current) => {
        if (current >= candles.length - 1) {
          setIsReplayPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, Math.max(30, 500 / replaySpeed));
    return () => window.clearInterval(interval);
  }, [isReplayPlaying, replaySpeed, candles.length]);

  const latestCandle = visibleCandles[visibleCandles.length - 1];
  const firstCandle = visibleCandles[0];
  const latestPrice = latestCandle?.close ?? null;
  const periodChange = firstCandle && latestCandle
    ? ((latestCandle.close - firstCandle.open) / firstCandle.open) * 100
    : null;
  const periodHigh = visibleCandles.length ? Math.max(...visibleCandles.map((candle) => candle.high)) : null;
  const periodLow = visibleCandles.length ? Math.min(...visibleCandles.map((candle) => candle.low)) : null;
  const totalVolume = visibleCandles.reduce((total, candle) => total + candle.volume, 0);
  const bullishCount = visibleCandles.filter((candle) => candle.close >= candle.open).length;
  const bullishRatio = visibleCandles.length ? Math.round((bullishCount / visibleCandles.length) * 100) : 0;
  const previewPrice = orderType === 'limit'
    ? (limitPrice.trim() ? Number(limitPrice) : latestPrice)
    : latestPrice;

  async function simulateOrder() {
    const quoteAmount = Number(amount);
    if (!latestPrice || !Number.isFinite(quoteAmount) || quoteAmount <= 0) {
      setTradeFeedback(t('backtest.invalidAmount'));
      return;
    }
    if (!Number.isFinite(previewPrice) || !previewPrice || previewPrice <= 0) {
      setTradeFeedback(t('backtest.invalidLimitPrice'));
      return;
    }
    const slippagePercent = Number(slippage);
    if (!Number.isFinite(slippagePercent) || slippagePercent < 0 || slippagePercent > 10) {
      setTradeFeedback(t('backtest.slippageRange'));
      return;
    }

    const slippageFactor = orderType === 'market'
      ? 1 + (side === 'buy' ? 1 : -1) * slippagePercent / 100
      : 1;
    const executionPrice = previewPrice * slippageFactor;

    setOrders((current) => [{
      id: Date.now(),
      side,
      time: Date.now(),
      price: executionPrice,
      amount: quoteAmount,
    }, ...current]);

    try {
      let sessionId = backtestSessionId;
      if (!sessionId && candles[0]) {
        const created = await api.post<{ session: { _id: string } }>('/backtest/sessions', {
          symbol,
          timeframe,
          from: candles[0].time,
          to: candles[candles.length - 1].time,
          initialBalance: 10_000,
          replaySpeed,
        });
        sessionId = created.data.session._id;
        setBacktestSessionId(sessionId);
      }

      if (sessionId && latestCandle) {
        await api.post(`/backtest/sessions/${sessionId}/orders`, {
          side,
          orderType,
          quantity: quoteAmount / executionPrice,
          limitPrice: orderType === 'limit' ? previewPrice : undefined,
          price: executionPrice,
          time: latestCandle.time,
        });
        await api.post(`/backtest/sessions/${sessionId}/step`, {
          cursor: latestCandle.time,
          status: isReplayPlaying ? 'running' : 'paused',
          price: latestCandle.close,
        });
      }
    } catch (persistenceError) {
      console.error('[Backtest] Could not persist isolated simulation session.', persistenceError);
    }

    setActiveTab('simulations');
    setTradeFeedback(t('backtest.simulationSaved', {
      side: t(side === 'buy' ? 'backtest.buy' : 'backtest.sell').toLowerCase(),
    }));
  }

  function applySymbol(value: string) {
    const nextSymbol = value.trim().toUpperCase();
    if (!/^[A-Z0-9]{5,20}$/.test(nextSymbol)) {
      setError(t('backtest.invalidSymbol'));
      return;
    }
    setSymbolInput(nextSymbol);
    setSymbol(nextSymbol);
    setError('');
  }

  return (
    <section className="backtest-page" aria-label={t('backtest.view')}>
      <div className="backtest-shell">
        <header className="backtest-topbar">
          <div className="backtest-pair-select">
            <span>{t('backtest.pair')}</span>
            <Select onValueChange={applySymbol} value={symbol}>
              <SelectTrigger aria-label={t('backtest.choosePair')} className="backtest-pair-select-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start">
                {!allPairs.includes(symbol) && (
                  <SelectGroup>
                    <SelectLabel>{t('backtest.custom')}</SelectLabel>
                    <SelectItem value={symbol}>{symbol}</SelectItem>
                  </SelectGroup>
                )}
                <SelectGroup>
                  <SelectLabel>{t('backtest.crypto')}</SelectLabel>
                  {cryptoPairs.map((pair) => <SelectItem value={pair} key={pair}>{pair}</SelectItem>)}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel>{t('backtest.forex')}</SelectLabel>
                  {forexPairs.map((pair) => <SelectItem value={pair} key={pair}>{pair}</SelectItem>)}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel>{t('backtest.metals')}</SelectLabel>
                  {metalPairs.map((pair) => <SelectItem value={pair} key={pair}>{pair}</SelectItem>)}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <form className="backtest-search-box" onSubmit={(event) => { event.preventDefault(); applySymbol(symbolInput); }}>
            <Search className="backtest-search-icon" size={14} />
            <input aria-label={t('backtest.marketSymbol')} value={symbolInput} onChange={(event) => setSymbolInput(event.target.value)} />
            <button type="submit" className="backtest-search-shortcut" aria-label={t('backtest.loadPair')}><ArrowUpRight size={13} /></button>
          </form>
          <span className={`backtest-source-label is-${liveStatus}`} title={`${marketSource} · ${liveStatus}`}>
            <i /> {liveStatus === 'live'
              ? t('backtest.live')
              : liveStatus === 'historical'
                ? t('backtest.historical')
                : liveStatus === 'paused'
                  ? t('backtest.paused')
                  : liveStatus === 'offline'
                    ? t('backtest.offline')
                    : liveStatus === 'reconnecting'
                      ? t('backtest.reconnecting')
                      : t('backtest.connecting')}
          </span>
          {cacheWriteError && (
            <span
              className="text-xs text-amber-600 dark:text-amber-400"
              role="status"
              title={cacheWriteError}
            >
              {t('backtest.marketCacheWriteError')}
            </span>
          )}
        </header>

        <div className="backtest-layout">
          <main className="backtest-main-panel">
            <div className="backtest-header-row">
              <div className="backtest-pair-pill">
                <span className="pair-badge">{symbol}</span>
                <span className="pair-sub">·</span>
                <span className="pair-symbol">{marketSource}</span>
                <span className="pair-bullet">•</span>
              </div>

              <div className="backtest-price-block">
                <span className="price">{latestPrice === null ? '—' : formatMarketPrice(symbol, latestPrice)}</span>
                <span className={`price-change ${periodChange !== null && periodChange < 0 ? 'negative' : 'positive'}`}>
                  {periodChange === null ? timeframe : `${periodChange >= 0 ? '+' : ''}${periodChange.toFixed(2)}%`}
                </span>
              </div>

              <div className="backtest-metrics">
                <div className="metric"><span>{t('backtest.range')}</span><strong>{timeframe}</strong></div>
                <div className="metric"><span>{t('backtest.candles')}</span><strong>{candles.length}</strong></div>
              </div>
            </div>

            <div className={`backtest-chart-panel${isChartFullscreen ? ' is-fullscreen' : ''}`}>
              <div className="backtest-chart-tools" role="toolbar" aria-label={t('backtest.drawingTools')}>
                <button type="button" className={drawingTool === 'cursor' ? 'active' : ''} aria-label={t('backtest.cursor')} title={t('backtest.cursor')} aria-pressed={drawingTool === 'cursor'} onClick={() => setDrawingTool('cursor')}><Crosshair size={15} /></button>
                <button type="button" className={drawingTool === 'trendline' ? 'active' : ''} aria-label={t('backtest.trendline')} title={t('backtest.trendlineTitle')} aria-pressed={drawingTool === 'trendline'} onClick={() => setDrawingTool('trendline')}><TrendingUp size={15} /></button>
                <button type="button" className={drawingTool === 'fibonacci' ? 'active' : ''} aria-label={t('backtest.fibonacci')} title={t('backtest.fibonacciTitle')} aria-pressed={drawingTool === 'fibonacci'} onClick={() => setDrawingTool('fibonacci')}><Sigma size={15} /></button>
                <button type="button" className={drawingTool === 'horizontal' ? 'active' : ''} aria-label={t('backtest.horizontal')} title={t('backtest.horizontalTitle')} aria-pressed={drawingTool === 'horizontal'} onClick={() => setDrawingTool('horizontal')}><Minus size={15} /></button>
                <span className="backtest-tool-divider" />
                <button type="button" aria-label={isChartFullscreen ? t('backtest.minimizeChart') : t('backtest.enlargeChart')} title={isChartFullscreen ? t('backtest.minimizeChart') : t('backtest.enlargeChart')} onClick={() => setIsChartFullscreen((value) => !value)}>
                  {isChartFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
                <button type="button" aria-label={t('backtest.clearDrawings')} title={t('backtest.clearDrawings')} disabled={drawings.length === 0} onClick={() => setDrawings([])}><Trash2 size={14} /></button>
              </div>
              <div className="backtest-replay-controls" role="group" aria-label="Historical replay controls">
                <button type="button" onClick={() => setIsReplayPlaying((playing) => !playing)} disabled={candles.length === 0}>
                  {isReplayPlaying ? 'Pause' : 'Play'}
                </button>
                <button type="button" onClick={() => setReplayIndex((current) => Math.min(candles.length - 1, current + 1))} disabled={candles.length === 0}>Step</button>
                <button type="button" onClick={() => { setIsReplayPlaying(false); setReplayIndex(0); }}>Restart</button>
                {[1, 2, 5, 10].map((speed) => (
                  <button type="button" key={speed} className={replaySpeed === speed ? 'active' : ''} onClick={() => setReplaySpeed(speed)}>{speed}x</button>
                ))}
                <span>{replayIndex + 1}/{candles.length}</span>
                <input
                  aria-label="Jump replay to date"
                  type="datetime-local"
                  onChange={(event) => {
                    const target = Math.floor(new Date(event.target.value).getTime() / 1000);
                    if (!Number.isFinite(target)) return;
                    const index = candles.findIndex((candle) => candle.time >= target);
                    if (index >= 0) {
                      setIsReplayPlaying(false);
                      setReplayIndex(index);
                    }
                  }}
                />
              </div>
              <div className="backtest-timeframes" role="group" aria-label={t('backtest.chartIntervals')}>
                {timeframes.map((interval) => (
                  <button type="button" key={interval} className={timeframe === interval ? 'active' : ''} onClick={() => setTimeframe(interval)}>
                    {interval}
                  </button>
                ))}
              </div>
              <CandleChart
                candles={visibleCandles}
                dataKey={loadedDataKey}
                theme={theme}
                loading={loading}
                error={error}
                onRetry={() => setReloadKey((key) => key + 1)}
                drawingTool={drawingTool}
                drawings={drawings}
                onAddDrawing={(drawing) => setDrawings((current) => [...current, drawing])}
              />
            </div>

            <div className="backtest-table-header" role="tablist" aria-label={t('pages.backtest.title')}>
              <button type="button" role="tab" aria-selected={activeTab === 'candles'} className={activeTab === 'candles' ? 'active' : ''} onClick={() => setActiveTab('candles')}>
                {t('backtest.candleData')} <span>{candles.length}</span>
              </button>
              <button type="button" role="tab" aria-selected={activeTab === 'simulations'} className={activeTab === 'simulations' ? 'active' : ''} onClick={() => setActiveTab('simulations')}>
                {t('backtest.simulations')} <span>{orders.length}</span>
              </button>
            </div>

            <div className="backtest-table-wrap">
              <table className="backtest-table">
                {activeTab === 'candles' ? (
                  <>
                    <thead><tr><th>{t('backtest.time')}</th><th>{t('backtest.open')}</th><th>{t('backtest.high')}</th><th>{t('backtest.low')}</th><th>{t('backtest.close')}</th><th>{t('backtest.volume')}</th></tr></thead>
                    <tbody>
                      {candles.slice(-10).reverse().map((candle) => (
                        <tr key={candle.time}>
                          <td>{new Date(candle.time * 1000).toLocaleString(i18n.resolvedLanguage, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                          <td>{candle.open.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td className="positive">{candle.high.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td className="negative">{candle.low.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td>{candle.close.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                          <td>{candle.volume.toLocaleString('en-US', { maximumFractionDigits: 3 })}</td>
                        </tr>
                      ))}
                      {!loading && candles.length === 0 && <tr><td colSpan={6}>{t('backtest.noData')}</td></tr>}
                    </tbody>
                  </>
                ) : (
                  <>
                    <thead><tr><th>{t('backtest.time')}</th><th>{t('backtest.side')}</th><th>{t('backtest.amount')} {quoteCurrency}</th><th>{t('backtest.estimatedPrice')}</th><th>{t('backtest.type')}</th></tr></thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td>{new Date(order.time).toLocaleTimeString(i18n.resolvedLanguage, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                          <td className={order.side === 'buy' ? 'positive' : 'negative'}>{t(order.side === 'buy' ? 'backtest.buy' : 'backtest.sell')}</td>
                          <td>{order.amount.toLocaleString(i18n.resolvedLanguage, { maximumFractionDigits: 2 })} {quoteCurrency}</td>
                          <td>{formatMarketPrice(symbol, order.price)}</td>
                          <td>{t('backtest.simulation')}</td>
                        </tr>
                      ))}
                      {orders.length === 0 && <tr><td colSpan={5}>{t('backtest.noSimulations')}</td></tr>}
                    </tbody>
                  </>
                )}
              </table>
            </div>
          </main>

          <aside className="backtest-side-panel">
            <div className="trade-card">
              <div className="trade-card-header">
                <button type="button" className={side === 'buy' ? 'active' : ''} aria-pressed={side === 'buy'} onClick={() => { setSide('buy'); setTradeFeedback(''); }}>{t('backtest.buy')}</button>
                <button type="button" className={side === 'sell' ? 'active sell-active' : ''} aria-pressed={side === 'sell'} onClick={() => { setSide('sell'); setTradeFeedback(''); }}>{t('backtest.sell')}</button>
              </div>

              <div className="trade-card-body">
                <div className="trade-title-row">
                  <span>{t(side === 'buy' ? 'backtest.buySimulation' : 'backtest.sellSimulation')}</span>
                  <span>{symbol}</span>
                </div>

                <label className="trade-field">
                  <span>{t('backtest.amountIn', { currency: quoteCurrency })}</span>
                  <div className="field-box">
                    <input aria-label={t('backtest.amountIn', { currency: quoteCurrency })} type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} />
                    <span>{quoteCurrency}</span>
                  </div>
                </label>

                <div className="trade-range-row">
                  <button type="button" onClick={() => { setAmount('100'); setTradeFeedback(''); }}><RotateCcw size={11} /> {t('backtest.reset')}</button>
                  <div className="range-scale" role="group" aria-label={t('backtest.presetAmounts')}>
                    {[50, 100, 250, 500].map((preset) => (
                      <button type="button" key={preset} className={Number(amount) === preset ? 'active' : ''} onClick={() => setAmount(String(preset))}>{preset}</button>
                    ))}
                  </div>
                </div>

                <div className="trade-order-type" role="group" aria-label={t('backtest.orderType')}>
                  <button type="button" className={orderType === 'market' ? 'active' : ''} onClick={() => setOrderType('market')}>{t('backtest.market')}</button>
                  <button type="button" className={orderType === 'limit' ? 'active' : ''} onClick={() => setOrderType('limit')}>{t('backtest.limit')}</button>
                </div>

                {orderType === 'limit' && (
                  <label className="trade-field">
                    <span>{t('backtest.limitPrice')}</span>
                    <div className="field-box">
                      <input aria-label={t('backtest.limitPrice')} type="number" min="0" step="any" value={limitPrice || (latestPrice ? String(latestPrice) : '')} onChange={(event) => setLimitPrice(event.target.value)} />
                      <span>{quoteCurrency}</span>
                    </div>
                  </label>
                )}

                <button type="button" className="trade-toggle" aria-expanded={advancedOpen} onClick={() => setAdvancedOpen((open) => !open)}>
                  <span>{t('backtest.advancedSettings')}</span>{advancedOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {advancedOpen && (
                  <div className="trade-advanced-fields">
                    <label className="trade-field"><span>{t('backtest.maxSlippage')}</span><input aria-label={t('backtest.maxSlippage')} type="number" min="0" max="10" step="0.1" value={slippage} onChange={(event) => setSlippage(event.target.value)} /></label>
                    <div className="trade-estimate"><span>{t('backtest.estimatedQuantity')}</span><strong>{previewPrice ? `${(Number(amount) / previewPrice).toLocaleString(i18n.resolvedLanguage, { maximumSignificantDigits: 7 })} ${symbol.endsWith('USDT') ? symbol.slice(0, -4) : symbol.slice(0, 3)}` : '—'}</strong></div>
                  </div>
                )}

                <button type="button" className={`buy-button ${side === 'sell' ? 'sell-button' : ''}`} onClick={simulateOrder}>
                  {t(side === 'buy' ? 'backtest.buySimulation' : 'backtest.sellSimulation')}
                </button>
                {tradeFeedback && <p className="trade-feedback" role="status">{tradeFeedback}</p>}
                <p className="simulation-note">{t('backtest.localSimulation')}</p>
              </div>
            </div>

            <div className="stats-card">
              <div className="stats-grid">
                <div><span>{t('backtest.variation')}</span><strong className={periodChange !== null && periodChange < 0 ? 'negative' : 'positive'}>{periodChange === null ? '—' : `${periodChange >= 0 ? '+' : ''}${periodChange.toFixed(2)}%`}</strong></div>
                <div><span>{t('backtest.high')}</span><strong>{periodHigh?.toLocaleString(i18n.resolvedLanguage, { maximumFractionDigits: 5 }) ?? '—'}</strong></div>
                <div><span>{t('backtest.low')}</span><strong>{periodLow?.toLocaleString(i18n.resolvedLanguage, { maximumFractionDigits: 5 }) ?? '—'}</strong></div>
                <div><span>{t('backtest.volume')}</span><strong>{totalVolume.toLocaleString(i18n.resolvedLanguage, { notation: 'compact', maximumFractionDigits: 2 })}</strong></div>
              </div>

              <div className="stats-list">
                <div><span>{t('backtest.candles')}</span><strong>{candles.length}</strong></div>
                <div><span>{t('backtest.bullishCount')}</span><strong>{bullishCount}</strong></div>
                <div><span>{t('backtest.bearishCount')}</span><strong>{candles.length - bullishCount}</strong></div>
              </div>

              <div className="mini-progress">
                <div className="progress-labels"><span>{t('backtest.bullishShare')}</span><span>{bullishRatio}%</span></div>
                <div className="progress-bar"><span className="buy" style={{ width: `${bullishRatio}%` }} /></div>
                <div className="progress-meta"><span>{bullishCount} {t('backtest.bullish')}</span><span>{candles.length - bullishCount} {t('backtest.bearish')}</span></div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
