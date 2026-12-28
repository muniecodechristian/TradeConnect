import { type CSSProperties, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  Bell,
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  FastForward,
  Layers,
  LayoutGrid,
  Lightbulb,
  LineChart,
  Lock,
  Magnet,
  Maximize2,
  MessageSquare,
  Minus,
  Pause,
  Play,
  Plus,
  Ruler,
  Search,
  Settings,
  Sigma,
  SkipForward,
  Smile,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  Type,
  X,
  ZoomIn,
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d'] as const;
const cryptoPairs = [
  'BTCUSDT',
  'ETHUSDT',
  'SOLUSDT',
  'BNBUSDT',
  'XRPUSDT',
  'ADAUSDT',
  'DOGEUSDT',
  'AVAXUSDT',
  'LINKUSDT',
  'LTCUSDT',
];
const forexPairs = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'GBPEUR'];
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
          !Number.isSafeInteger(timestamp) ||
          ![open, high, low, close, volume].every(Number.isFinite)
        ) {
          return [];
        }

        return [
          {
            provider: 'binance',
            time: Math.floor(timestamp / 1000),
            open,
            high,
            low,
            close,
            volume,
          },
        ];
      });
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error instanceof Error ? error : new Error('Binance candle request failed.');
    }
  }

  throw lastError ?? new Error('Binance candle request failed.');
}

function formatMarketPrice(symbol: string, value: number): string {
  const decimals = finnhubPairs.has(symbol) ? 4 : 2;
  return value.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: Math.max(decimals, 6),
  });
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

const DEFAULT_BAR_SPACING = 7;
const NORMAL_VISIBLE_BARS = 100;

function getPriceScaleMargins(candleCount: number): { top: number; bottom: number } {
  if (candleCount <= 1) return { top: 0.38, bottom: 0.38 };
  if (candleCount <= 5) return { top: 0.28, bottom: 0.30 };
  if (candleCount <= 15) return { top: 0.18, bottom: 0.24 };
  return { top: 0.08, bottom: 0.18 };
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
  const appliedCandleCount = useRef(0);
  const drawingSequence = useRef(0);

  useEffect(() => {
    if (!chartElement.current) return;

    const isLight = theme === 'light';
    const instance = createChart(chartElement.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: isLight ? '#ffffff' : '#131722' },
        textColor: isLight ? '#434651' : '#b2b5be',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isLight ? 'rgba(42, 46, 57, 0.06)' : 'rgba(255, 255, 255, 0.05)' },
        horzLines: { color: isLight ? 'rgba(42, 46, 57, 0.06)' : 'rgba(255, 255, 255, 0.05)' },
      },
      rightPriceScale: {
        borderColor: isLight ? '#e0e3eb' : '#2a2e39',
        scaleMargins: { top: 0.08, bottom: 0.18 },
      },
      timeScale: {
        borderColor: isLight ? '#e0e3eb' : '#2a2e39',
        timeVisible: true,
        secondsVisible: false,
        barSpacing: DEFAULT_BAR_SPACING,
        minBarSpacing: 2,
        maxBarSpacing: 14,
        rightOffset: 8,
      },
      crosshair: {
        vertLine: { color: 'rgba(120, 123, 134, 0.55)' },
        horzLine: { color: 'rgba(120, 123, 134, 0.55)' },
      },
    });

    const candleSeries = instance.addSeries(CandlestickSeries, {
      upColor: '#22ab94',
      downColor: '#f23645',
      borderVisible: false,
      wickUpColor: '#22ab94',
      wickDownColor: '#f23645',
    });
    const volumeSeries = instance.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
      color: 'rgba(34, 171, 148, 0.22)',
    });
    instance.priceScale('volume').applyOptions({ scaleMargins: { top: 0.86, bottom: 0 } });

    appliedDataKey.current = '';
    appliedCandleCount.current = 0;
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
      appliedCandleCount.current = 0;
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
      color: candle.close >= candle.open ? 'rgba(34, 171, 148, 0.25)' : 'rgba(242, 54, 69, 0.25)',
    }));

    chart.priceScale('right').applyOptions({
      scaleMargins: getPriceScaleMargins(candleData.length),
    });

    const resetToNormalRange = () => {
      const lastIndex = candleData.length - 1;
      const visibleRange =
        candleData.length < NORMAL_VISIBLE_BARS
          ? { from: -2, to: NORMAL_VISIBLE_BARS - 2 }
          : { from: lastIndex - NORMAL_VISIBLE_BARS + 8, to: lastIndex + 8 };

      chart.timeScale().applyOptions({ barSpacing: DEFAULT_BAR_SPACING, rightOffset: 8 });
      chart.timeScale().setVisibleLogicalRange(visibleRange);
    };

    if (appliedDataKey.current !== dataKey) {
      candleSeries.setData(candleData);
      volumeSeries.setData(volumeData);
      appliedDataKey.current = dataKey;
      appliedCandleCount.current = candleData.length;
      resetToNormalRange();
      return;
    }

    if (candleData.length === appliedCandleCount.current + 1) {
      try {
        candleSeries.update(candleData[candleData.length - 1]);
        volumeSeries.update(volumeData[volumeData.length - 1]);
        appliedCandleCount.current = candleData.length;
        return;
      } catch {
        // Fall through to full setData if series timestamps are out of order
      }
    }

    const didRewind = candleData.length < appliedCandleCount.current;
    candleSeries.setData(candleData);
    volumeSeries.setData(volumeData);
    appliedCandleCount.current = candleData.length;
    if (didRewind) resetToNormalRange();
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

  const displayedDrawings =
    draftStart && draftEnd
      ? [
        ...drawings,
        {
          id: -1,
          tool: drawingTool === 'cursor' ? 'trendline' : drawingTool,
          start: draftStart,
          end: draftEnd,
        } as ChartDrawing,
      ]
      : drawings;

  function renderDrawing(drawing: ChartDrawing) {
    if (!chartState) return null;
    const { chart, candles: candleSeries } = chartState;
    const x1Value =
      drawing.tool === 'horizontal'
        ? 0
        : chart.timeScale().timeToCoordinate(drawing.start.time as UTCTimestamp);
    const x2Value =
      drawing.tool === 'horizontal'
        ? plotSize.width
        : chart.timeScale().timeToCoordinate(drawing.end.time as UTCTimestamp);
    const y1Value = candleSeries.priceToCoordinate(drawing.start.price);
    const y2Value =
      drawing.tool === 'horizontal' ? y1Value : candleSeries.priceToCoordinate(drawing.end.price);
    if (x1Value === null || x2Value === null || y1Value === null || y2Value === null) return null;

    const x1 = Number(x1Value);
    const x2 = Number(x2Value);
    const y1 = Number(y1Value);
    const y2 = Number(y2Value);
    const stroke = '#2962ff';

    if (drawing.tool === 'fibonacci') {
      const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
      return (
        <g key={drawing.id} stroke={stroke} fill={stroke} strokeWidth={1}>
          {levels.map((level) => {
            const price = drawing.start.price + (drawing.end.price - drawing.start.price) * level;
            const y = candleSeries.priceToCoordinate(price);
            if (y === null) return null;
            const levelY = Number(y);
            return (
              <g key={level}>
                <line x1={x1} y1={levelY} x2={x2} y2={levelY} strokeOpacity={0.75} />
                <text
                  x={Math.min(plotSize.width - 36, Math.max(x1, x2) + 4)}
                  y={levelY - 3}
                  fontSize={10}
                  stroke="none"
                >
                  {`${(level * 100).toFixed(1)}%`}
                </text>
              </g>
            );
          })}
          <line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray="3 3" />
        </g>
      );
    }

    return (
      <g key={drawing.id} stroke={stroke} fill={stroke} strokeWidth={1.3}>
        <line x1={x1} y1={y1} x2={x2} y2={drawing.tool === 'horizontal' ? y1 : y2} />
        {drawing.tool === 'trendline' && (
          <>
            <circle cx={x1} cy={y1} r={3} />
            <circle cx={x2} cy={y2} r={3} />
          </>
        )}
        {drawing.tool === 'horizontal' && (
          <text x={Math.max(4, plotSize.width - 56)} y={y1 - 4} fontSize={10} stroke="none">
            {drawing.start.price.toPrecision(7)}
          </text>
        )}
      </g>
    );
  }

  return (
    <div style={tvStyles.chartCanvasWrap}>
      <div ref={chartElement} style={tvStyles.chartCanvas} aria-label={t('backtest.chart')} />
      <svg
        style={{
          ...tvStyles.drawingLayer,
          pointerEvents: drawingTool === 'cursor' ? 'none' : 'auto',
          cursor: drawingTool === 'cursor' ? 'default' : 'crosshair',
        }}
        width={plotSize.width}
        height={plotSize.height}
        aria-label={t('backtest.drawingLayer')}
        onPointerDown={onDrawingPointerDown}
        onPointerMove={onDrawingPointerMove}
        onPointerLeave={() => {
          if (draftStart) setDraftEnd(null);
        }}
      >
        {displayedDrawings.map(renderDrawing)}
      </svg>
      <div style={tvStyles.replayWatermark} aria-hidden="true">
        <SkipForward size={36} strokeWidth={1.5} />
        <span>Replay</span>
      </div>
      {loading && <div style={tvStyles.overlayState}>{t('backtest.marketDataLoading')}</div>}
      {error && (
        <div style={{ ...tvStyles.overlayState, color: '#f23645' }}>
          <span>{error}</span>
          <button type="button" style={tvStyles.retryBtn} onClick={onRetry}>
            {t('backtest.retry')}
          </button>
        </div>
      )}
    </div>
  );
}

export default function BacktestPage() {
  const { t, i18n } = useTranslation();
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [symbolInput, setSymbolInput] = useState('BTCUSDT');
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('1d');
  const [candles, setCandles] = useState<MarketCandle[]>([]);
  const [, setLoadedDataKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cacheWriteError, setCacheWriteError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting');
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    document.querySelector('.tradeconnect-layout')?.getAttribute('data-theme') === 'dark'
      ? 'dark'
      : 'light',
  );
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('cursor');
  const [drawings, setDrawings] = useState<ChartDrawing[]>([]);
  const [side, setSide] = useState<TradeSide>('buy');
  const [orderType] = useState<OrderType>('market');
  const [amount] = useState('100');
  const [limitPrice] = useState('');
  const [slippage] = useState('0.5');
  const [orders, setOrders] = useState<
    Array<{ id: number; side: TradeSide; time: number; price: number; amount: number }>
  >([]);
  const [backtestSessionId, setBacktestSessionId] = useState<string | null>(null);
  const [replayIndex, setReplayIndex] = useState(0);
  const [isReplayPlaying, setIsReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(1);
  const [, setTradeFeedback] = useState('');
  const [isChartFullscreen, setIsChartFullscreen] = useState(false);
  const [showFloatingDrawBar, setShowFloatingDrawBar] = useState(true);
  const [showReplayBar, setShowReplayBar] = useState(true);
  const [showReplayTradingFooter, setShowReplayTradingFooter] = useState(true);
  const [selectedRange, setSelectedRange] = useState<string>('1Y');

  const persistedCandleTimeRef = useRef<number | null>(null);
  const persistenceAttemptedThroughRef = useRef<number | null>(null);
  const persistenceInFlightRef = useRef(false);

  const marketSource = finnhubPairs.has(symbol) ? 'ICE' : 'BINANCE';

  useEffect(() => {
    const shell = document.querySelector('.tradeconnect-layout');
    if (!shell) return;
    const observer = new MutationObserver(() => {
      setTheme(shell.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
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
          status === 401 &&
          typeof responseMessage === 'string' &&
          responseMessage.toLowerCase().includes('finnhub')
        ) {
          setError(i18n.t('backtest.finnhubKeyError'));
        } else if (status === 401) {
          setError(i18n.t('backtest.unauthorizedMarketError'));
        } else {
          const statusLabel = status ? ` (HTTP ${status})` : '';
          setError(
            loadError instanceof Error && !axios.isAxiosError(loadError)
              ? loadError.message
              : i18n.t('backtest.marketUnavailableError', { status: statusLabel }),
          );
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

  const visibleCandles =
    replayIndex === 0 ? (candles[0] ? [candles[0]] : []) : candles.slice(0, replayIndex + 1);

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
  const periodChange =
    firstCandle && latestCandle
      ? ((latestCandle.close - firstCandle.open) / firstCandle.open) * 100
      : null;
  const previewPrice =
    orderType === 'limit' ? (limitPrice.trim() ? Number(limitPrice) : latestPrice) : latestPrice;

  async function simulateOrder(nextSide: TradeSide) {
    setSide(nextSide);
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

    const slippageFactor =
      orderType === 'market' ? 1 + (nextSide === 'buy' ? 1 : -1) * (slippagePercent / 100) : 1;
    const executionPrice = previewPrice * slippageFactor;

    setOrders((current) => [
      {
        id: Date.now(),
        side: nextSide,
        time: Date.now(),
        price: executionPrice,
        amount: quoteAmount,
      },
      ...current,
    ]);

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
          side: nextSide,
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

    setTradeFeedback(
      t('backtest.simulationSaved', {
        side: t(nextSide === 'buy' ? 'backtest.buy' : 'backtest.sell').toLowerCase(),
      }),
    );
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

  function jumpReplayToDate(value: string) {
    if (!value || candles.length === 0) return;
    const targetSec = Math.floor(new Date(value).getTime() / 1000);
    if (!Number.isFinite(targetSec)) return;
    const idx = candles.findIndex((c) => c.time >= targetSec);
    setIsReplayPlaying(false);
    setReplayIndex(idx === -1 ? candles.length - 1 : idx);
  }

  const isDark = theme === 'dark';
  const surfaceBg = isDark ? '#131722' : '#ffffff';
  const barBg = isDark ? '#1e222d' : '#f8f9fd';
  const borderColor = isDark ? '#2a2e39' : '#e0e3eb';
  const textColor = isDark ? '#d1d4dc' : '#131722';
  const mutedColor = isDark ? '#787b86' : '#6a6d78';

  const spreadLabel =
    latestCandle ? Math.abs(latestCandle.high - latestCandle.low).toFixed(finnhubPairs.has(symbol) ? 4 : 2) : '0.0000';

  const sellPrice = latestPrice === null ? '—' : formatMarketPrice(symbol, latestPrice * 0.9999);
  const buyPrice = latestPrice === null ? '—' : formatMarketPrice(symbol, latestPrice);

  return (
    <section
      aria-label={t('backtest.view')}
      style={{
        ...tvStyles.shell,
        backgroundColor: barBg,
        color: textColor,
        position: isChartFullscreen ? 'fixed' : 'relative',
        inset: isChartFullscreen ? 0 : undefined,
        zIndex: isChartFullscreen ? 60 : undefined,
      }}
    >
      {/* Top Toolbar */}
      <header style={{ ...tvStyles.topBar, backgroundColor: surfaceBg, borderBottomColor: borderColor }}>
        <div style={tvStyles.topLeft}>
          <div style={tvStyles.brandBadge} title={liveStatus}>
            M
            <span style={tvStyles.brandCount}>11</span>
          </div>

          <Select onValueChange={applySymbol} value={symbol}>
            <SelectTrigger
              aria-label={t('backtest.choosePair')}
              style={{
                ...tvStyles.symbolSelectTrigger,
                borderColor,
                color: textColor,
                backgroundColor: surfaceBg,
              }}
            >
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
                {cryptoPairs.map((pair) => (
                  <SelectItem value={pair} key={pair}>
                    {pair}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>{t('backtest.forex')}</SelectLabel>
                {forexPairs.map((pair) => (
                  <SelectItem value={pair} key={pair}>
                    {pair}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>{t('backtest.metals')}</SelectLabel>
                {metalPairs.map((pair) => (
                  <SelectItem value={pair} key={pair}>
                    {pair}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <form
            style={{ ...tvStyles.inlineSearch, borderColor }}
            onSubmit={(event) => {
              event.preventDefault();
              applySymbol(symbolInput);
            }}
          >
            <Search size={13} color={mutedColor} />
            <input
              aria-label={t('backtest.marketSymbol')}
              value={symbolInput}
              onChange={(event) => setSymbolInput(event.target.value)}
              style={{ ...tvStyles.inlineSearchInput, color: textColor }}
            />
          </form>

          <button
            type="button"
            style={{ ...tvStyles.iconBtn, color: textColor }}
            aria-label={t('backtest.loadPair')}
            onClick={() => applySymbol(symbolInput)}
          >
            <Plus size={16} />
          </button>

          <div style={tvStyles.tfGroup}>
            {timeframes.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                style={{
                  ...tvStyles.tfBtn,
                  color: timeframe === tf ? '#2962ff' : textColor,
                  fontWeight: timeframe === tf ? 600 : 400,
                }}
              >
                {tf.toUpperCase()}
              </button>
            ))}
          </div>

          <span style={{ ...tvStyles.vSep, backgroundColor: borderColor }} />

          <button
            type="button"
            style={{ ...tvStyles.topTextBtn, color: textColor }}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <LineChart size={15} />
            <span>Indicateurs</span>
            <ChevronDown size={13} color={mutedColor} />
          </button>

          <button
            type="button"
            style={{ ...tvStyles.topTextBtn, color: textColor }}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <Bell size={15} />
            <span>Alerte</span>
          </button>

          <button
            type="button"
            onClick={() => setShowReplayBar((v) => !v)}
            style={{
              ...tvStyles.replayPillBtn,
              backgroundColor: showReplayBar ? (isDark ? '#f0f3fa' : '#131722') : 'transparent',
              color: showReplayBar ? (isDark ? '#131722' : '#ffffff') : textColor,
              borderColor,
            }}
          >
            <SkipForward size={14} />
            <span>Replay</span>
          </button>
        </div>

        <div style={tvStyles.topRight}>
          <button
            type="button"
            style={{ ...tvStyles.iconBtn, color: textColor }}
            aria-label="Floating drawing bar"
            onClick={() => setShowFloatingDrawBar((v) => !v)}
          >
            <LayoutGrid size={15} />
          </button>
          <span style={{ ...tvStyles.anonLabel, color: textColor }}>
            Anonyme
            <small style={tvStyles.anonSub}>Sauvegarder</small>
          </span>
          <button
            type="button"
            style={{ ...tvStyles.iconBtn, color: textColor }}
            aria-label="Snapshot"
            onClick={() => setIsChartFullscreen((v) => !v)}
          >
            <Camera size={15} />
          </button>
          <button
            type="button"
            style={{ ...tvStyles.iconBtn, color: textColor }}
            aria-label="Tips"
          >
            <Lightbulb size={15} />
          </button>
          <button
            type="button"
            style={{
              ...tvStyles.tradeDropdownBtn,
              borderColor,
              color: textColor,
              backgroundColor: surfaceBg,
            }}
            onClick={() => setShowReplayTradingFooter((v) => !v)}
          >
            <SkipForward size={13} />
            <span>Trade</span>
            <ChevronDown size={13} />
          </button>
          <button
            type="button"
            style={{
              ...tvStyles.upgradeBtn,
              backgroundColor: isDark ? '#f0f3fa' : '#131722',
              color: isDark ? '#131722' : '#ffffff',
            }}
          >
            Upgrader
          </button>
        </div>

        {cacheWriteError && (
          <span style={tvStyles.cacheWarn} title={cacheWriteError}>
            {t('backtest.marketCacheWriteError')}
          </span>
        )}
      </header>

      {/* Center Workspace */}
      <div style={tvStyles.workspace}>
        {/* Left Drawing Rail */}
        <aside
          style={{ ...tvStyles.leftRail, backgroundColor: surfaceBg, borderRightColor: borderColor }}
          aria-label={t('backtest.drawingTools')}
        >
          <button
            type="button"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'cursor' ? (isDark ? '#2a2e39' : '#e9edf5') : 'transparent',
              color: drawingTool === 'cursor' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.cursor')}
            onClick={() => setDrawingTool('cursor')}
          >
            <Crosshair size={16} />
          </button>
          <button
            type="button"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'trendline' ? (isDark ? '#2a2e39' : '#e9edf5') : 'transparent',
              color: drawingTool === 'trendline' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.trendline')}
            onClick={() => setDrawingTool('trendline')}
          >
            <TrendingUp size={16} />
          </button>
          <button
            type="button"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'fibonacci' ? (isDark ? '#2a2e39' : '#e9edf5') : 'transparent',
              color: drawingTool === 'fibonacci' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.fibonacci')}
            onClick={() => setDrawingTool('fibonacci')}
          >
            <Sigma size={16} />
          </button>
          <button
            type="button"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'horizontal' ? (isDark ? '#2a2e39' : '#e9edf5') : 'transparent',
              color: drawingTool === 'horizontal' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.horizontal')}
            onClick={() => setDrawingTool('horizontal')}
          >
            <Minus size={16} />
          </button>
          <span style={{ ...tvStyles.hSep, backgroundColor: borderColor }} />
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Brush">
            <Sparkles size={15} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Text">
            <Type size={15} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Emoji">
            <Smile size={15} />
          </button>
          <span style={{ ...tvStyles.hSep, backgroundColor: borderColor }} />
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Measure">
            <Ruler size={15} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Zoom">
            <ZoomIn size={15} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Magnet">
            <Magnet size={15} />
          </button>
          <button
            type="button"
            style={{ ...tvStyles.railBtn, color: textColor }}
            aria-label={t('backtest.clearDrawings')}
            disabled={drawings.length === 0}
            onClick={() => setDrawings([])}
          >
            <Trash2 size={15} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Lock">
            <Lock size={15} />
          </button>
        </aside>

        {/* Chart Column */}
        <main style={{ ...tvStyles.chartColumn, backgroundColor: surfaceBg }}>
          {/* Floating Drawing Bar (like capture top-center) */}
          {showFloatingDrawBar && (
            <div
              style={{
                ...tvStyles.floatingDrawBar,
                backgroundColor: surfaceBg,
                borderColor,
                color: textColor,
              }}
            >
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'horizontal' ? '#2962ff' : textColor }}
                onClick={() => setDrawingTool('horizontal')}
                aria-label={t('backtest.horizontal')}
              >
                <Minus size={14} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'trendline' ? '#2962ff' : textColor }}
                onClick={() => setDrawingTool('trendline')}
                aria-label={t('backtest.trendline')}
              >
                <TrendingUp size={14} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'fibonacci' ? '#2962ff' : textColor }}
                onClick={() => setDrawingTool('fibonacci')}
                aria-label={t('backtest.fibonacci')}
              >
                <Sigma size={14} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: textColor }}
                onClick={() => setDrawings([])}
                aria-label={t('backtest.clearDrawings')}
              >
                <Trash2 size={14} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: textColor }}
                onClick={() => setIsChartFullscreen((v) => !v)}
                aria-label={isChartFullscreen ? t('backtest.minimizeChart') : t('backtest.enlargeChart')}
              >
                <Maximize2 size={13} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: textColor }}
                onClick={() => setShowFloatingDrawBar(false)}
                aria-label="Hide bar"
              >
                <Square size={13} />
              </button>
            </div>
          )}

          {/* OHLC Legend + SELL / BUY floating buttons */}
          <div style={tvStyles.chartLegendRow}>
            <div style={tvStyles.legendLeft}>
              <div style={tvStyles.legendTitleLine}>
                <strong style={{ color: textColor }}>
                  {symbol} · {timeframe.toUpperCase()} · {marketSource}
                </strong>
                {latestCandle && (
                  <span style={tvStyles.ohlcLine}>
                    <span style={{ color: '#22ab94' }}>O {latestCandle.open.toFixed(4)}</span>
                    <span style={{ color: '#22ab94' }}>H {latestCandle.high.toFixed(4)}</span>
                    <span style={{ color: '#f23645' }}>L {latestCandle.low.toFixed(4)}</span>
                    <span
                      style={{
                        color:
                          periodChange !== null && periodChange < 0 ? '#f23645' : '#22ab94',
                      }}
                    >
                      C {latestCandle.close.toFixed(4)}{' '}
                      {periodChange === null
                        ? ''
                        : `${periodChange >= 0 ? '+' : ''}${periodChange.toFixed(2)}%`}
                    </span>
                  </span>
                )}
              </div>

              <div style={tvStyles.sellBuyRow}>
                <button
                  type="button"
                  onClick={() => void simulateOrder('sell')}
                  style={{
                    ...tvStyles.sellBtn,
                    outline: side === 'sell' ? '2px solid #ffffff' : 'none',
                  }}
                >
                  <span style={tvStyles.domPrice}>{sellPrice}</span>
                  <span style={tvStyles.domLabel}>SELL</span>
                </button>
                <span style={{ ...tvStyles.spreadText, color: mutedColor }}>{spreadLabel}</span>
                <button
                  type="button"
                  onClick={() => void simulateOrder('buy')}
                  style={{
                    ...tvStyles.buyBtn,
                    outline: side === 'buy' ? '2px solid #ffffff' : 'none',
                  }}
                >
                  <span style={tvStyles.domPrice}>{buyPrice}</span>
                  <span style={tvStyles.domLabel}>BUY</span>
                </button>
              </div>
            </div>
          </div>

          {/* Chart */}
          <CandleChart
            candles={visibleCandles}
            dataKey={`${symbol}:${timeframe}:${reloadKey}`}
            theme={theme}
            loading={loading}
            error={error}
            onRetry={() => setReloadKey((k) => k + 1)}
            drawingTool={drawingTool}
            drawings={drawings}
            onAddDrawing={(drawing) => setDrawings((prev) => [...prev, drawing])}
          />

          {/* Bottom Replay Controls (like capture) */}
          {showReplayBar && (
            <div
              style={{
                ...tvStyles.replayBar,
                backgroundColor: surfaceBg,
                borderTopColor: borderColor,
              }}
              role="group"
              aria-label="Historical replay controls"
            >
              <button
                type="button"
                style={{ ...tvStyles.replayBarBtn, color: textColor }}
                onClick={() => {
                  setIsReplayPlaying(false);
                  setReplayIndex(0);
                }}
              >
                <SkipForward size={14} style={{ transform: 'rotate(180deg)' }} />
                <span>Sélectionner la barre</span>
                <ChevronDown size={13} color={mutedColor} />
              </button>

              <button
                type="button"
                style={{ ...tvStyles.replayPlayBtn, color: textColor }}
                disabled={candles.length === 0}
                onClick={() => setIsReplayPlaying((playing) => !playing)}
              >
                {isReplayPlaying ? <Pause size={15} /> : <Play size={15} />}
              </button>

              <button
                type="button"
                style={{ ...tvStyles.replayBarBtn, color: textColor }}
                onClick={() =>
                  setReplaySpeed((prev) =>
                    prev === 0.5 ? 1 : prev === 1 ? 2 : prev === 2 ? 5 : prev === 5 ? 10 : 0.5,
                  )
                }
              >
                <span>{replaySpeed}x</span>
              </button>

              <span style={{ ...tvStyles.replayTfBadge, color: mutedColor }}>
                {timeframe.toUpperCase()}
              </span>

              <button
                type="button"
                style={{ ...tvStyles.replayBarBtn, color: textColor }}
                disabled={candles.length === 0}
                onClick={() =>
                  setReplayIndex((current) => Math.min(candles.length - 1, current + 1))
                }
              >
                <FastForward size={14} />
                <span>1 étape</span>
              </button>

              <button
                type="button"
                style={{ ...tvStyles.replayBarBtn, color: textColor }}
                disabled={candles.length === 0}
                onClick={() => setReplayIndex(candles.length - 1)}
              >
                <SkipForward size={14} />
              </button>

              <input
                aria-label="Jump replay to date"
                type="datetime-local"
                onChange={(event) => jumpReplayToDate(event.target.value)}
                style={{
                  ...tvStyles.dateJumpInput,
                  borderColor,
                  color: textColor,
                  backgroundColor: barBg,
                }}
              />

              <span style={{ ...tvStyles.replayCounter, color: mutedColor }}>
                {replayIndex + 1}/{candles.length} · {orders.length} ordres
              </span>

              <button
                type="button"
                style={{ ...tvStyles.iconBtn, color: mutedColor, marginLeft: 'auto' }}
                aria-label="Close replay bar"
                onClick={() => setShowReplayBar(false)}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Bottom Range Strip */}
          <div
            style={{
              ...tvStyles.rangeStrip,
              backgroundColor: surfaceBg,
              borderTopColor: borderColor,
            }}
          >
            <div style={tvStyles.rangeButtons}>
              {['1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y', 'Tout'].map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setSelectedRange(range)}
                  style={{
                    ...tvStyles.rangeBtn,
                    color: selectedRange === range ? '#2962ff' : textColor,
                    backgroundColor:
                      selectedRange === range
                        ? isDark
                          ? 'rgba(41, 98, 255, 0.16)'
                          : 'rgba(41, 98, 255, 0.1)'
                        : 'transparent',
                  }}
                >
                  {range}
                </button>
              ))}
              <Calendar size={14} color={mutedColor} style={{ marginLeft: 4 }} />
            </div>

            <span style={{ ...tvStyles.utcLabel, color: mutedColor }}>
              {latestCandle
                ? `${new Date(latestCandle.time * 1000).toISOString().slice(11, 19)} UTC`
                : '00:00:00 UTC'}
            </span>
          </div>

          {/* Replay Trading Footer */}
          {showReplayTradingFooter && (
            <div
              style={{
                ...tvStyles.replayFooter,
                backgroundColor: surfaceBg,
                borderTopColor: borderColor,
              }}
            >
              <div style={tvStyles.footerLeft}>
                <SkipForward size={13} />
                <span>Replay Trading</span>
                <ChevronDown size={13} color={mutedColor} />
              </div>
              <div style={tvStyles.footerRight}>
                <button
                  type="button"
                  style={{ ...tvStyles.iconBtn, color: mutedColor }}
                  onClick={() => setShowReplayTradingFooter(false)}
                  aria-label="Toggle Replay Trading"
                >
                  <ChevronUp size={15} />
                </button>
                <button
                  type="button"
                  style={{ ...tvStyles.iconBtn, color: mutedColor }}
                  onClick={() => setIsChartFullscreen((v) => !v)}
                  aria-label="Expand"
                >
                  <Maximize2 size={13} />
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Right Minimal Rail */}
        <aside
          style={{ ...tvStyles.rightRail, backgroundColor: surfaceBg, borderLeftColor: borderColor }}
          aria-label="Chart panels"
        >
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Watchlist">
            <Layers size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Alerts">
            <Clock size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Object tree">
            <Layers size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Hotlist">
            <Sparkles size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Calendar">
            <Calendar size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Notifications">
            <Bell size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Chat">
            <MessageSquare size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Grid">
            <LayoutGrid size={16} />
          </button>
          <button type="button" style={{ ...tvStyles.railBtn, color: textColor }} aria-label="Settings">
            <Settings size={16} />
          </button>
        </aside>
      </div>
    </section>
  );
}

const tvStyles: Record<string, CSSProperties> = {
  shell: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: '100vh',
    minHeight: 640,
    overflow: 'hidden',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif',
    fontSize: 12,
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    height: 40,
    padding: '0 8px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    flexShrink: 0,
  },
  topLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
    overflowX: 'auto',
  },
  topRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  brandBadge: {
    position: 'relative',
    width: 24,
    height: 24,
    borderRadius: '50%',
    background: '#2962ff',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: 12,
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
  },
  brandCount: {
    position: 'absolute',
    top: -5,
    right: -7,
    background: '#f23645',
    color: '#ffffff',
    fontSize: 9,
    fontWeight: 700,
    lineHeight: 1,
    padding: '2px 4px',
    borderRadius: 999,
  },
  symbolSelectTrigger: {
    height: 28,
    fontSize: 12,
    fontWeight: 600,
    borderRadius: 4,
    padding: '0 8px',
    minWidth: 96,
  },
  inlineSearch: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    height: 26,
    padding: '0 6px',
    borderRadius: 4,
    borderWidth: 1,
    borderStyle: 'solid',
    width: 104,
  },
  inlineSearchInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: 11,
    width: '100%',
  },
  tfGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 2,
  },
  tfBtn: {
    border: 'none',
    background: 'transparent',
    fontSize: 11,
    padding: '4px 5px',
    borderRadius: 4,
    cursor: 'pointer',
  },
  vSep: {
    width: 1,
    height: 18,
    margin: '0 2px',
  },
  topTextBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    border: 'none',
    background: 'transparent',
    fontSize: 12,
    padding: '4px 6px',
    borderRadius: 4,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  replayPillBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    height: 28,
    padding: '0 10px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  anonLabel: {
    display: 'flex',
    flexDirection: 'column',
    lineHeight: 1.05,
    fontSize: 11,
    fontWeight: 500,
    padding: '0 4px',
  },
  anonSub: {
    fontSize: 9,
    color: '#787b86',
  },
  tradeDropdownBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    height: 28,
    padding: '0 8px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 12,
    cursor: 'pointer',
  },
  upgradeBtn: {
    height: 28,
    padding: '0 12px',
    borderRadius: 6,
    border: 'none',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  iconBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    background: 'transparent',
    padding: 4,
    borderRadius: 4,
    cursor: 'pointer',
  },
  cacheWarn: {
    fontSize: 11,
    color: '#e59f16',
    whiteSpace: 'nowrap',
  },
  workspace: {
    display: 'flex',
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  leftRail: {
    width: 42,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    paddingTop: 6,
    gap: 4,
    borderRightWidth: 1,
    borderRightStyle: 'solid',
    flexShrink: 0,
  },
  rightRail: {
    width: 42,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    paddingTop: 8,
    gap: 8,
    borderLeftWidth: 1,
    borderLeftStyle: 'solid',
    flexShrink: 0,
  },
  railBtn: {
    width: 30,
    height: 30,
    display: 'grid',
    placeItems: 'center',
    border: 'none',
    borderRadius: 4,
    cursor: 'pointer',
  },
  hSep: {
    width: 22,
    height: 1,
    margin: '3px 0',
  },
  chartColumn: {
    position: 'relative',
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  floatingDrawBar: {
    position: 'absolute',
    top: 8,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: '3px 8px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
  },
  floatBtn: {
    display: 'grid',
    placeItems: 'center',
    width: 24,
    height: 24,
    border: 'none',
    background: 'transparent',
    borderRadius: 4,
    cursor: 'pointer',
  },
  chartLegendRow: {
    position: 'absolute',
    top: 10,
    left: 12,
    zIndex: 15,
    pointerEvents: 'none',
  },
  legendLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  legendTitleLine: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 12,
    flexWrap: 'wrap',
  },
  ohlcLine: {
    display: 'inline-flex',
    gap: 6,
    fontSize: 11,
    fontWeight: 500,
  },
  sellBuyRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    pointerEvents: 'auto',
  },
  sellBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    background: '#f23645',
    color: '#ffffff',
    border: 'none',
    borderRadius: 4,
    padding: '4px 10px',
    cursor: 'pointer',
    minWidth: 68,
  },
  buyBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    background: '#2962ff',
    color: '#ffffff',
    border: 'none',
    borderRadius: 4,
    padding: '4px 10px',
    cursor: 'pointer',
    minWidth: 68,
  },
  domPrice: {
    fontSize: 11,
    fontWeight: 700,
    lineHeight: 1.1,
  },
  domLabel: {
    fontSize: 9,
    fontWeight: 600,
    opacity: 0.9,
  },
  spreadText: {
    fontSize: 10,
    fontVariantNumeric: 'tabular-nums',
  },
  chartCanvasWrap: {
    position: 'relative',
    flex: 1,
    minHeight: 0,
  },
  chartCanvas: {
    width: '100%',
    height: '100%',
  },
  drawingLayer: {
    position: 'absolute',
    inset: 0,
    zIndex: 10,
  },
  replayWatermark: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    fontSize: 48,
    fontWeight: 600,
    color: 'rgba(120, 123, 134, 0.16)',
    pointerEvents: 'none',
    userSelect: 'none',
    zIndex: 5,
  },
  overlayState: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: 25,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 14px',
    borderRadius: 6,
    background: 'rgba(19, 23, 34, 0.88)',
    color: '#ffffff',
    fontSize: 12,
  },
  retryBtn: {
    border: '1px solid rgba(255,255,255,0.25)',
    background: 'transparent',
    color: '#ffffff',
    borderRadius: 4,
    padding: '3px 8px',
    cursor: 'pointer',
  },
  replayBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    height: 40,
    padding: '0 12px',
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    flexShrink: 0,
  },
  replayBarBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    border: 'none',
    background: 'transparent',
    fontSize: 12,
    cursor: 'pointer',
    padding: '4px 6px',
    borderRadius: 4,
  },
  replayPlayBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    padding: 4,
  },
  replayTfBadge: {
    fontSize: 11,
    fontWeight: 600,
  },
  dateJumpInput: {
    height: 24,
    fontSize: 11,
    borderRadius: 4,
    borderWidth: 1,
    borderStyle: 'solid',
    padding: '0 6px',
  },
  replayCounter: {
    fontSize: 11,
    fontVariantNumeric: 'tabular-nums',
  },
  rangeStrip: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 30,
    padding: '0 10px',
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    flexShrink: 0,
  },
  rangeButtons: {
    display: 'flex',
    alignItems: 'center',
    gap: 2,
  },
  rangeBtn: {
    border: 'none',
    fontSize: 11,
    padding: '3px 6px',
    borderRadius: 4,
    cursor: 'pointer',
  },
  utcLabel: {
    fontSize: 11,
    fontVariantNumeric: 'tabular-nums',
  },
  replayFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 32,
    padding: '0 12px',
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    fontSize: 12,
    flexShrink: 0,
  },
  footerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontWeight: 500,
  },
  footerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
};