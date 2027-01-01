import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Crosshair,
  FastForward,
  LineChart,
  Lock,
  Magnet,
  Maximize2,
  Minus,
  MoveVertical,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Sigma,
  SkipForward,
  Smile,
  Sparkles,
  Square,
  Trash2,
  TrendingDown,
  TrendingUp,
  Type,
  Unlock,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type LogicalRange,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useTranslation } from 'react-i18next';
import { api, publicApi } from '../lib/api';
import {
  DEFAULT_BAR_SPACING,
  FIB_LEVELS,
  FINNHUB_PAIRS,
  HISTORY_PAGE_SIZE_CRYPTO,
  HISTORY_PAGE_SIZE_FINNHUB,
  HISTORY_PREFETCH_THRESHOLD,
  INITIAL_CRYPTO_CANDLES,
  INITIAL_FINNHUB_CANDLES,
  MAX_BRUSH_POINTS,
  MAX_DRAWINGS,
  MAX_TEXT_LENGTH,
  NORMAL_VISIBLE_BARS,
  SAFE_EMOJIS,
  TIMEFRAMES,
  TIMEFRAME_SECONDS,
  aggregateCandles,
  findNearestCandle,
  formatDurationSeconds,
  formatMarketPrice,
  formatSignedPrice,
  getPriceScaleMargins,
  isValidCandle,
  isValidSymbol,
  mergeCandles,
  sanitizeAnnotationText,
  snapPointToCandle,
  type ChartDrawing,
  type ChartPoint,
  type DrawingTool,
  type MarketCandle,
  type MarketTimeframe,
} from '../lib/backtestChartHelpers';
import { BacktestAssetBadge } from '../components/BacktestAssetBadge';
import {
  BacktestOrderModal,
  type OrderSide,
  type OrderTicketSubmitPayload,
} from '../components/BacktestOrderModal';
import { BacktestStatsSheet } from '../components/BacktestStatsSheet';
import { BacktestIndicatorsModal } from '../components/BacktestIndicatorsModal';
import {
  computeBollingerBands,
  computeEMA,
  computeSMA,
  computeVWAP,
  type IndicatorId,
} from '../lib/backtestIndicators';
import type { BacktestSessionDto } from '../components/BacktestSessionModal';
import { useAuthStore } from '../store/useAuthStore';
import {
  BACKTEST_SESSION_STALE_TIME,
  backtestQueryKeys,
  fetchBacktestSession,
  type BacktestOrderDto,
  type BacktestSessionDetails,
} from '../lib/backtestQueries';

type TradeSide = 'buy' | 'sell';
type LiveStatus = 'connecting' | 'live' | 'reconnecting' | 'paused' | 'offline' | 'historical';

interface MarketCandlesResponse {
  candles: MarketCandle[];
}

interface ChartState {
  chart: IChartApi;
  candles: ISeriesApi<'Candlestick'>;
  volume: ISeriesApi<'Histogram'>;
}

interface PlotSize {
  width: number;
  height: number;
}

interface PendingTextAnnotation {
  point: ChartPoint;
  x: number;
  y: number;
}

interface SimulatedOrder {
  id: number;
  side: TradeSide;
  time: number;
  price: number;
  amount: number;
}

export interface BacktestChartPosition {
  id: number;
  side: TradeSide;
  entryPrice: number;
  lots: number;
  openedAt: number;
  stopLoss?: number;
  takeProfit?: number;
  status: 'open' | 'closed';
  closePrice?: number;
  realizedPnL?: number;
}

const BINANCE_PUBLIC_ENDPOINTS = [
  'https://data-api.binance.vision/api/v3/klines',
  'https://api.binance.com/api/v3/klines',
  'https://api1.binance.com/api/v3/klines',
] as const;

async function fetchBinanceCandles(
  symbol: string,
  timeframe: MarketTimeframe,
  from: number,
  to: number,
  signal: AbortSignal,
  limit = 1000,
): Promise<MarketCandle[]> {
  if (!isValidSymbol(symbol)) {
    throw new Error('Invalid symbol.');
  }

  const interval = TIMEFRAME_SECONDS[timeframe];
  const startTime = Math.max(0, Math.ceil(from / interval) * interval * 1000);
  const endTime = Math.floor(to / interval) * interval * 1000;
  if (endTime <= startTime) return [];

  let lastError: Error | undefined;
  const clampedLimit = Math.min(1000, Math.max(1, Math.floor(limit)));

  for (const endpoint of BINANCE_PUBLIC_ENDPOINTS) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set('symbol', symbol);
      url.searchParams.set('interval', timeframe);
      url.searchParams.set('startTime', String(startTime));
      url.searchParams.set('endTime', String(endTime));
      url.searchParams.set('limit', String(clampedLimit));

      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`Binance returned HTTP ${response.status}.`);
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) throw new Error('Binance returned an invalid candle response.');

      return payload.flatMap((row): MarketCandle[] => {
        if (!Array.isArray(row) || row.length < 6) return [];
        const [timestamp, open, high, low, close, volume] = row.slice(0, 6).map(Number);
        if (!Number.isSafeInteger(timestamp)) return [];
        const candle: MarketCandle = {
          provider: 'binance',
          time: Math.floor(timestamp / 1000),
          open,
          high,
          low,
          close,
          volume,
        };
        return isValidCandle(candle) ? [candle] : [];
      });
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error instanceof Error ? error : new Error('Binance candle request failed.');
    }
  }

  throw lastError ?? new Error('Binance candle request failed.');
}

async function fetchCandleRange(
  symbol: string,
  timeframe: MarketTimeframe,
  from: number,
  to: number,
  signal: AbortSignal,
): Promise<MarketCandle[]> {
  if (!isValidSymbol(symbol)) {
    throw new Error('Invalid symbol.');
  }

  const safeFrom = Math.max(0, Math.floor(from));
  const safeTo = Math.floor(to);
  if (safeFrom > safeTo) return [];

  // 10m and 30m are aggregated cleanly from 5m and 15m so both Binance & Finnhub work reliably
  const sourceTimeframe: MarketTimeframe =
    timeframe === '10m' ? '5m' : timeframe === '30m' ? '15m' : timeframe;
  const targetBucketSeconds =
    timeframe === '10m' || timeframe === '30m' ? TIMEFRAME_SECONDS[timeframe] : 0;

  let rawCandles: MarketCandle[];
  try {
    const { data } = await publicApi.get<MarketCandlesResponse>('/market/candles', {
      params: { symbol, timeframe: sourceTimeframe, from: safeFrom, to: safeTo },
      signal,
    });
    const normalized = Array.isArray(data.candles)
      ? data.candles.filter(isValidCandle).sort((left, right) => left.time - right.time)
      : [];
    if (normalized.length > 0) {
      rawCandles = normalized;
    } else if (FINNHUB_PAIRS.has(symbol)) {
      rawCandles = [];
    } else {
      rawCandles = await fetchBinanceCandles(symbol, sourceTimeframe, safeFrom, safeTo, signal);
    }
  } catch (marketApiError) {
    if (signal.aborted || FINNHUB_PAIRS.has(symbol)) throw marketApiError;
    rawCandles = await fetchBinanceCandles(symbol, sourceTimeframe, safeFrom, safeTo, signal);
  }

  return targetBucketSeconds > 0
    ? aggregateCandles(rawCandles, targetBucketSeconds)
    : rawCandles;
}

function toUnixSeconds(time: Time | null): number | null {
  if (typeof time === 'number') return Number.isFinite(time) ? time : null;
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
  symbol,
  timeframe,
  candles,
  dataKey,
  theme,
  loading,
  loadingOlder,
  historyExhausted,
  error,
  onRetry,
  drawingTool,
  selectedEmoji,
  magnetEnabled,
  drawingsLocked,
  drawings,
  pendingPrependedCount,
  onPrependedHandled,
  onNeedMoreHistory,
  onAddDrawing,
  positions,
  latestPrice,
  onUpdatePositionLevel,
  onInitPositionExits,
  onClosePosition,
  activeIndicators,
}: {
  symbol: string;
  timeframe: MarketTimeframe;
  candles: MarketCandle[];
  dataKey: string;
  theme: 'dark' | 'light';
  loading: boolean;
  loadingOlder: boolean;
  historyExhausted: boolean;
  error: string;
  onRetry: () => void;
  drawingTool: DrawingTool;
  selectedEmoji: string;
  magnetEnabled: boolean;
  drawingsLocked: boolean;
  drawings: ChartDrawing[];
  pendingPrependedCount: number;
  onPrependedHandled: () => void;
  onNeedMoreHistory: () => void;
  onAddDrawing: (drawing: ChartDrawing) => void;
  positions: BacktestChartPosition[];
  latestPrice: number | null;
  onUpdatePositionLevel: (positionId: number, field: 'stopLoss' | 'takeProfit', price: number) => void;
  onInitPositionExits: (positionId: number) => void;
  onClosePosition: (positionId: number) => void;
  activeIndicators: IndicatorId[];
}) {
  const { t } = useTranslation();
  const chartElement = useRef<HTMLDivElement>(null);
  const [chartState, setChartState] = useState<ChartState | null>(null);
  const [plotSize, setPlotSize] = useState<PlotSize>({ width: 0, height: 0 });
  const [, setRenderTick] = useState(0);
  const [draftStart, setDraftStart] = useState<ChartPoint | null>(null);
  const [draftEnd, setDraftEnd] = useState<ChartPoint | null>(null);
  const [brushPoints, setBrushPoints] = useState<ChartPoint[]>([]);
  const [isBrushing, setIsBrushing] = useState(false);
  const [pendingText, setPendingText] = useState<PendingTextAnnotation | null>(null);
  const [textDraft, setTextDraft] = useState('');
  const [draggingLevel, setDraggingLevel] = useState<{
    positionId: number;
    field: 'stopLoss' | 'takeProfit';
  } | null>(null);

  const appliedDataKey = useRef('');
  const appliedCandleCount = useRef(0);
  const drawingSequence = useRef(0);
  const onNeedMoreHistoryRef = useRef(onNeedMoreHistory);
  onNeedMoreHistoryRef.current = onNeedMoreHistory;
  const candlesRef = useRef(candles);
  candlesRef.current = candles;
  const textInputRef = useRef<HTMLInputElement>(null);
  const indicatorSeriesRef = useRef<Array<ISeriesApi<'Line'>>>([]);

  // Render active TradingView-style technical indicators (EMA, SMA, Bollinger Bands, VWAP)
  useEffect(() => {
    if (!chartState) return;
    const { chart } = chartState;

    // Remove previous indicator series cleanly
    for (const series of indicatorSeriesRef.current) {
      try {
        chart.removeSeries(series);
      } catch {
        // Ignore if chart was already disposed
      }
    }
    indicatorSeriesRef.current = [];

    if (loading || candles.length === 0 || activeIndicators.length === 0) return;

    const addLine = (
      data: Array<{ time: number; value: number }>,
      color: string,
      lineWidth: 1 | 2 | 3 | 4 = 1,
      lineStyle: 0 | 1 | 2 = 0,
    ) => {
      if (data.length === 0) return;
      const series = chart.addSeries(LineSeries, {
        color,
        lineWidth,
        lineStyle,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      series.setData(data.map((pt) => ({ time: pt.time as UTCTimestamp, value: pt.value })));
      indicatorSeriesRef.current.push(series);
    };

    for (const id of activeIndicators) {
      if (id === 'ema20') addLine(computeEMA(candles, 20), '#2962ff', 2);
      else if (id === 'ema50') addLine(computeEMA(candles, 50), '#f59e0b', 2);
      else if (id === 'ema200') addLine(computeEMA(candles, 200), '#a855f7', 2);
      else if (id === 'sma20') addLine(computeSMA(candles, 20), '#06b6d4', 1);
      else if (id === 'vwap') addLine(computeVWAP(candles), '#ec4899', 2);
      else if (id === 'bb20') {
        const bb = computeBollingerBands(candles, 20, 2);
        addLine(bb.upper, 'rgba(99, 102, 241, 0.85)', 1, 2);
        addLine(bb.middle, 'rgba(99, 102, 241, 0.6)', 1, 0);
        addLine(bb.lower, 'rgba(99, 102, 241, 0.85)', 1, 2);
      }
    }

    return () => {
      for (const series of indicatorSeriesRef.current) {
        try {
          chart.removeSeries(series);
        } catch {
          // Ignore if chart was already disposed
        }
      }
      indicatorSeriesRef.current = [];
    };
  }, [activeIndicators, candles, chartState, loading]);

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

    // Preserve user viewport cleanly when older historical candles are prepended
    if (pendingPrependedCount > 0) {
      const currentRange = chart.timeScale().getVisibleLogicalRange();
      candleSeries.setData(candleData);
      volumeSeries.setData(volumeData);
      appliedCandleCount.current = candleData.length;
      if (currentRange) {
        chart.timeScale().setVisibleLogicalRange({
          from: currentRange.from + pendingPrependedCount,
          to: currentRange.to + pendingPrependedCount,
        });
      }
      onPrependedHandled();
      return;
    }

    if (candleData.length === appliedCandleCount.current + 1) {
      try {
        candleSeries.update(candleData[candleData.length - 1]);
        volumeSeries.update(volumeData[volumeData.length - 1]);
        appliedCandleCount.current = candleData.length;
        return;
      } catch {
        // Fall through to full setData if timestamps are out of order
      }
    }

    const didRewind = candleData.length < appliedCandleCount.current;
    candleSeries.setData(candleData);
    volumeSeries.setData(volumeData);
    appliedCandleCount.current = candleData.length;
    if (didRewind) resetToNormalRange();
  }, [chartState, candles, dataKey, loading, pendingPrependedCount, onPrependedHandled]);

  // Sync SVG overlay dimensions, redraw on pan/zoom, and prefetch older candles near left edge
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
      setRenderTick((tick) => tick + 1);
    };

    const handleLogicalRangeChange = (range: LogicalRange | null) => {
      updatePlotSize();
      if (!range || candlesRef.current.length === 0) return;
      const shouldPrefetch =
        (appliedCandleCount.current >= NORMAL_VISIBLE_BARS && range.from < HISTORY_PREFETCH_THRESHOLD)
        || range.from < -8;
      if (shouldPrefetch) {
        onNeedMoreHistoryRef.current();
      }
    };

    const observer = new ResizeObserver(updatePlotSize);
    observer.observe(chartElement.current);
    chart.timeScale().subscribeVisibleLogicalRangeChange(handleLogicalRangeChange);
    chart.timeScale().subscribeVisibleTimeRangeChange(updatePlotSize);
    updatePlotSize();

    return () => {
      observer.disconnect();
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(handleLogicalRangeChange);
      chart.timeScale().unsubscribeVisibleTimeRangeChange(updatePlotSize);
    };
  }, [chartState]);

  useEffect(() => {
    setDraftStart(null);
    setDraftEnd(null);
    setBrushPoints([]);
    setIsBrushing(false);
    setPendingText(null);
    setTextDraft('');
  }, [dataKey, drawingTool]);

  useEffect(() => {
    if (pendingText) {
      window.setTimeout(() => textInputRef.current?.focus(), 0);
    }
  }, [pendingText]);

  const zoomAtCoordinate = useCallback(
    (clientX: number, rectLeft: number, factor: number) => {
      if (!chartState) return;
      const range = chartState.chart.timeScale().getVisibleLogicalRange();
      if (!range) return;
      const span = Math.max(5, range.to - range.from);
      const nextSpan = Math.min(800, Math.max(10, span * factor));
      const width = Math.max(1, chartState.chart.timeScale().width());
      const ratio = Math.min(1, Math.max(0, (clientX - rectLeft) / width));
      const anchor = range.from + span * ratio;
      chartState.chart.timeScale().setVisibleLogicalRange({
        from: anchor - nextSpan * ratio,
        to: anchor + nextSpan * (1 - ratio),
      });
    },
    [chartState],
  );

  function pointFromPointer(event: React.PointerEvent<SVGSVGElement>): ChartPoint | null {
    if (!chartState || plotSize.width <= 0) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const time = toUnixSeconds(chartState.chart.timeScale().coordinateToTime(x));
    const price = chartState.candles.coordinateToPrice(y);
    if (time === null || price === null || !Number.isFinite(Number(price))) return null;

    const rawPoint: ChartPoint = { time, price: Number(price) };
    return magnetEnabled && drawingTool !== 'brush'
      ? snapPointToCandle(rawPoint, candlesRef.current)
      : rawPoint;
  }

  function commitDrawing(drawing: Omit<ChartDrawing, 'id'>) {
    if (drawingsLocked) return;
    drawingSequence.current += 1;
    onAddDrawing({ ...drawing, id: drawingSequence.current });
  }

  function onDrawingPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (drawingTool === 'cursor') return;
    const rect = event.currentTarget.getBoundingClientRect();

    if (drawingTool === 'zoom') {
      event.preventDefault();
      zoomAtCoordinate(event.clientX, rect.left, event.altKey ? 1.45 : 0.68);
      return;
    }

    if (drawingsLocked) return;
    const point = pointFromPointer(event);
    if (!point) return;
    event.preventDefault();

    if (drawingTool === 'horizontal' || drawingTool === 'vertical') {
      commitDrawing({ tool: drawingTool, start: point, end: point });
      return;
    }

    if (drawingTool === 'emoji') {
      commitDrawing({ tool: 'emoji', start: point, end: point, text: selectedEmoji });
      return;
    }

    if (drawingTool === 'text') {
      const clampedX = Math.min(Math.max(12, event.clientX - rect.left), Math.max(12, plotSize.width - 210));
      const clampedY = Math.min(Math.max(12, event.clientY - rect.top), Math.max(12, plotSize.height - 64));
      setTextDraft('');
      setPendingText({ point, x: clampedX, y: clampedY });
      return;
    }

    if (drawingTool === 'brush') {
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsBrushing(true);
      setBrushPoints([point]);
      return;
    }

    // Two-click tools: trendline, fibonacci, measure
    if (!draftStart) {
      setDraftStart(point);
      setDraftEnd(point);
      return;
    }

    commitDrawing({ tool: drawingTool, start: draftStart, end: point });
    setDraftStart(null);
    setDraftEnd(null);
  }

  function onDrawingPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (isBrushing && drawingTool === 'brush') {
      const point = pointFromPointer(event);
      if (!point) return;
      setBrushPoints((prev) => {
        if (prev.length >= MAX_BRUSH_POINTS) return prev;
        const last = prev[prev.length - 1];
        if (last && last.time === point.time && Math.abs(last.price - point.price) < 1e-8) {
          return prev;
        }
        return [...prev, point];
      });
      return;
    }

    if (!draftStart) return;
    const point = pointFromPointer(event);
    if (point) setDraftEnd(point);
  }

  function onDrawingPointerUp() {
    if (!isBrushing) return;
    setIsBrushing(false);
    if (brushPoints.length >= 2) {
      commitDrawing({
        tool: 'brush',
        start: brushPoints[0],
        end: brushPoints[brushPoints.length - 1],
        points: brushPoints,
      });
    }
    setBrushPoints([]);
  }

  function onDrawingDoubleClick() {
    if (drawingTool !== 'zoom' || !chartState || candles.length === 0) return;
    const lastIndex = candles.length - 1;
    const visibleRange =
      candles.length < NORMAL_VISIBLE_BARS
        ? { from: -2, to: NORMAL_VISIBLE_BARS - 2 }
        : { from: lastIndex - NORMAL_VISIBLE_BARS + 8, to: lastIndex + 8 };
    chartState.chart.timeScale().applyOptions({ barSpacing: DEFAULT_BAR_SPACING, rightOffset: 8 });
    chartState.chart.timeScale().setVisibleLogicalRange(visibleRange);
  }

  function confirmPendingText() {
    if (!pendingText) return;
    const sanitized = sanitizeAnnotationText(textDraft);
    if (sanitized.length > 0) {
      commitDrawing({ tool: 'text', start: pendingText.point, end: pendingText.point, text: sanitized });
    }
    setPendingText(null);
    setTextDraft('');
  }

  const draftDrawings: ChartDrawing[] = [...drawings];
  if (
    draftStart
    && draftEnd
    && (drawingTool === 'trendline'
      || drawingTool === 'ray'
      || drawingTool === 'fibonacci'
      || drawingTool === 'rectangle'
      || drawingTool === 'longPosition'
      || drawingTool === 'shortPosition'
      || drawingTool === 'measure')
  ) {
    draftDrawings.push({
      id: -1,
      tool: drawingTool,
      start: draftStart,
      end: draftEnd,
    });
  }
  if (isBrushing && brushPoints.length >= 2) {
    draftDrawings.push({
      id: -2,
      tool: 'brush',
      start: brushPoints[0],
      end: brushPoints[brushPoints.length - 1],
      points: brushPoints,
    });
  }

  function renderDrawing(drawing: ChartDrawing) {
    if (!chartState) return null;
    const { chart, candles: candleSeries } = chartState;
    const isLight = theme === 'light';
    const stroke = '#2962ff';

    if (drawing.tool === 'brush' && drawing.points && drawing.points.length >= 2) {
      const coords = drawing.points
        .map((pt) => {
          const x = chart.timeScale().timeToCoordinate(pt.time as UTCTimestamp);
          const y = candleSeries.priceToCoordinate(pt.price);
          return x !== null && y !== null ? `${Number(x).toFixed(1)},${Number(y).toFixed(1)}` : null;
        })
        .filter((pair): pair is string => pair !== null);

      if (coords.length < 2) return null;
      return (
        <polyline
          key={drawing.id}
          points={coords.join(' ')}
          fill="none"
          stroke={stroke}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    }

    if (drawing.tool === 'vertical') {
      const vx = chart.timeScale().timeToCoordinate(drawing.start.time as UTCTimestamp);
      if (vx === null) return null;
      return (
        <line
          key={drawing.id}
          x1={Number(vx)}
          y1={0}
          x2={Number(vx)}
          y2={plotSize.height}
          stroke={stroke}
          strokeWidth={1.3}
          strokeDasharray="4 3"
        />
      );
    }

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
      drawing.tool === 'horizontal' || drawing.tool === 'text' || drawing.tool === 'emoji'
        ? y1Value
        : candleSeries.priceToCoordinate(drawing.end.price);

    if (x1Value === null || x2Value === null || y1Value === null || y2Value === null) return null;

    const x1 = Number(x1Value);
    const x2 = Number(x2Value);
    const y1 = Number(y1Value);
    const y2 = Number(y2Value);

    if (drawing.tool === 'ray') {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const endX = dx === 0 ? x1 : plotSize.width;
      const endY = dx === 0 ? y2 : y1 + ((plotSize.width - x1) * dy) / dx;
      return (
        <g key={drawing.id} stroke={stroke} fill={stroke} strokeWidth={1.4}>
          <line x1={x1} y1={y1} x2={endX} y2={endY} />
          <circle cx={x1} cy={y1} r={3} />
          <circle cx={x2} cy={y2} r={3} />
        </g>
      );
    }

    if (drawing.tool === 'rectangle') {
      const left = Math.min(x1, x2);
      const top = Math.min(y1, y2);
      const width = Math.max(2, Math.abs(x2 - x1));
      const height = Math.max(2, Math.abs(y2 - y1));
      return (
        <g key={drawing.id}>
          <rect
            x={left}
            y={top}
            width={width}
            height={height}
            fill="rgba(41, 98, 255, 0.14)"
            stroke={stroke}
            strokeWidth={1.2}
          />
          <circle cx={x1} cy={y1} r={3} fill={stroke} />
          <circle cx={x2} cy={y2} r={3} fill={stroke} />
        </g>
      );
    }

    if (drawing.tool === 'longPosition' || drawing.tool === 'shortPosition') {
      const isLong = drawing.tool === 'longPosition';
      const left = Math.min(x1, x2);
      const width = Math.max(48, Math.abs(x2 - x1));
      const entryPrice = drawing.start.price;
      const targetPrice = drawing.end.price;
      const rewardDistance = Math.abs(targetPrice - entryPrice);
      const riskDistance = rewardDistance > 0 ? rewardDistance * 0.5 : entryPrice * 0.005;
      const stopPrice = isLong ? entryPrice - riskDistance : entryPrice + riskDistance;
      const stopYRaw = candleSeries.priceToCoordinate(stopPrice);
      const stopY = stopYRaw !== null ? Number(stopYRaw) : y1 + (isLong ? 32 : -32);

      const tpTop = Math.min(y1, y2);
      const tpHeight = Math.max(4, Math.abs(y2 - y1));
      const slTop = Math.min(y1, stopY);
      const slHeight = Math.max(4, Math.abs(stopY - y1));
      const rr = riskDistance > 0 ? rewardDistance / riskDistance : 0;

      return (
        <g key={drawing.id}>
          <rect
            x={left}
            y={tpTop}
            width={width}
            height={tpHeight}
            fill="rgba(34, 171, 148, 0.22)"
            stroke="#22ab94"
            strokeWidth={1}
          />
          <rect
            x={left}
            y={slTop}
            width={width}
            height={slHeight}
            fill="rgba(242, 54, 69, 0.22)"
            stroke="#f23645"
            strokeWidth={1}
          />
          <line x1={left} y1={y1} x2={left + width} y2={y1} stroke="#2962ff" strokeWidth={1.5} />
          <rect x={left + 4} y={y1 - 10} width={76} height={18} rx={3} fill="#2962ff" />
          <text x={left + 9} y={y1 + 2.5} fontSize={10} fontWeight={700} fill="#ffffff">
            {`${isLong ? 'LONG' : 'SHORT'} 1:${rr.toFixed(1)}`}
          </text>
        </g>
      );
    }

    if (drawing.tool === 'text' && drawing.text) {
      const label = sanitizeAnnotationText(drawing.text);
      const pillWidth = Math.min(260, Math.max(48, label.length * 6.8 + 14));
      return (
        <g key={drawing.id}>
          <rect
            x={x1}
            y={y1 - 22}
            width={pillWidth}
            height={22}
            rx={4}
            fill={isLight ? 'rgba(255,255,255,0.92)' : 'rgba(30,34,45,0.92)'}
            stroke={stroke}
            strokeWidth={1}
          />
          <text
            x={x1 + 7}
            y={y1 - 7}
            fontSize={11}
            fontWeight={500}
            fill={isLight ? '#131722' : '#f0f3fa'}
          >
            {label}
          </text>
        </g>
      );
    }

    if (drawing.tool === 'emoji' && drawing.text) {
      return (
        <text
          key={drawing.id}
          x={x1}
          y={y1}
          fontSize={20}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {drawing.text}
        </text>
      );
    }

    if (drawing.tool === 'measure') {
      const left = Math.min(x1, x2);
      const top = Math.min(y1, y2);
      const width = Math.max(1, Math.abs(x2 - x1));
      const height = Math.max(1, Math.abs(y2 - y1));
      const deltaPrice = drawing.end.price - drawing.start.price;
      const pct = drawing.start.price !== 0 ? (deltaPrice / drawing.start.price) * 100 : 0;
      const isPositive = deltaPrice >= 0;
      const color = isPositive ? '#22ab94' : '#f23645';
      const fill = isPositive ? 'rgba(34, 171, 148, 0.14)' : 'rgba(242, 54, 69, 0.14)';
      const deltaSeconds = Math.abs(drawing.end.time - drawing.start.time);
      const barCount = Math.max(0, Math.round(deltaSeconds / TIMEFRAME_SECONDS[timeframe]));
      const infoLine = `${formatSignedPrice(deltaPrice, symbol)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
      const metaLine = `${barCount} barres · ${formatDurationSeconds(deltaSeconds)}`;
      const badgeWidth = Math.max(128, Math.max(infoLine.length, metaLine.length) * 6.5 + 16);
      const badgeX = Math.min(Math.max(4, left + width / 2 - badgeWidth / 2), Math.max(4, plotSize.width - badgeWidth - 4));
      const badgeY = isPositive ? Math.max(4, top - 38) : Math.min(plotSize.height - 38, top + height + 6);

      return (
        <g key={drawing.id}>
          <rect x={left} y={top} width={width} height={height} fill={fill} stroke={color} strokeWidth={1} strokeDasharray="3 2" />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={1.2} />
          <rect x={badgeX} y={badgeY} width={badgeWidth} height={32} rx={4} fill={color} />
          <text x={badgeX + badgeWidth / 2} y={badgeY + 13} fontSize={10} fontWeight={700} fill="#ffffff" textAnchor="middle">
            {infoLine}
          </text>
          <text x={badgeX + badgeWidth / 2} y={badgeY + 25} fontSize={9.5} fill="rgba(255,255,255,0.9)" textAnchor="middle">
            {metaLine}
          </text>
        </g>
      );
    }

    if (drawing.tool === 'fibonacci') {
      return (
        <g key={drawing.id} stroke={stroke} fill={stroke} strokeWidth={1}>
          {FIB_LEVELS.map((level) => {
            const price = drawing.start.price + (drawing.end.price - drawing.start.price) * level;
            const y = candleSeries.priceToCoordinate(price);
            if (y === null) return null;
            const levelY = Number(y);
            return (
              <g key={level}>
                <line x1={x1} y1={levelY} x2={x2} y2={levelY} strokeOpacity={0.75} />
                <text
                  x={Math.min(plotSize.width - 42, Math.max(x1, x2) + 4)}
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
          <text x={Math.max(4, plotSize.width - 68)} y={y1 - 4} fontSize={10} stroke="none">
            {drawing.start.price.toPrecision(7)}
          </text>
        )}
      </g>
    );
  }

  const overlayCursor =
    drawingTool === 'cursor'
      ? 'default'
      : drawingTool === 'zoom'
        ? 'zoom-in'
        : drawingsLocked
          ? 'not-allowed'
          : drawingTool === 'text'
            ? 'text'
            : 'crosshair';

  const nearestCandleForHint = draftEnd ? findNearestCandle(candles, draftEnd.time) : null;

  return (
    <div style={tvStyles.chartCanvasWrap}>
      <div ref={chartElement} style={tvStyles.chartCanvas} aria-label={t('backtest.chart')} />
      <svg
        style={{
          ...tvStyles.drawingLayer,
          pointerEvents: drawingTool === 'cursor' ? 'none' : 'auto',
          cursor: overlayCursor,
        }}
        width={plotSize.width}
        height={plotSize.height}
        aria-label={t('backtest.drawingLayer')}
        onPointerDown={onDrawingPointerDown}
        onPointerMove={onDrawingPointerMove}
        onPointerUp={onDrawingPointerUp}
        onPointerCancel={onDrawingPointerUp}
        onDoubleClick={onDrawingDoubleClick}
        onPointerLeave={() => {
          if (draftStart && !isBrushing) setDraftEnd(null);
        }}
      >
        {draftDrawings.map(renderDrawing)}
        {positions
          .filter((pos) => pos.status === 'open')
          .map((pos) => {
            if (!chartState || plotSize.width <= 0) return null;
            const entryYRaw = chartState.candles.priceToCoordinate(pos.entryPrice);
            if (entryYRaw === null) return null;
            const entryY = Number(entryYRaw);
            const currentMark = latestPrice ?? pos.entryPrice;
            const unrealized =
              (currentMark - pos.entryPrice) * pos.lots * (pos.side === 'buy' ? 1 : -1);
            const pnlLabel = `${unrealized >= 0 ? '+' : ''}${unrealized.toFixed(2)} USD`;
            const badgeX = Math.max(120, plotSize.width - 210);

            const tpYRaw =
              pos.takeProfit !== undefined
                ? chartState.candles.priceToCoordinate(pos.takeProfit)
                : null;
            const slYRaw =
              pos.stopLoss !== undefined
                ? chartState.candles.priceToCoordinate(pos.stopLoss)
                : null;

            const renderExitLine = (
              field: 'takeProfit' | 'stopLoss',
              price: number,
              yVal: number,
              color: string,
              tag: string,
            ) => {
              const exitPnl = (price - pos.entryPrice) * pos.lots * (pos.side === 'buy' ? 1 : -1);
              const exitLabel = `${tag} · ${pos.lots} · ${exitPnl >= 0 ? '+' : ''}${exitPnl.toFixed(2)} USD`;
              return (
                <g
                  key={`${pos.id}-${field}`}
                  style={{ pointerEvents: 'auto', cursor: 'ns-resize' }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDraggingLevel({ positionId: pos.id, field });
                  }}
                  onPointerMove={(event) => {
                    if (
                      !draggingLevel
                      || draggingLevel.positionId !== pos.id
                      || draggingLevel.field !== field
                    ) {
                      return;
                    }
                    const svg = event.currentTarget.ownerSVGElement;
                    if (!svg) return;
                    const rect = svg.getBoundingClientRect();
                    const nextPrice = chartState.candles.coordinateToPrice(event.clientY - rect.top);
                    if (nextPrice !== null && Number.isFinite(Number(nextPrice)) && Number(nextPrice) > 0) {
                      onUpdatePositionLevel(pos.id, field, Number(nextPrice));
                    }
                  }}
                  onPointerUp={(event) => {
                    if (draggingLevel) {
                      event.currentTarget.releasePointerCapture(event.pointerId);
                      setDraggingLevel(null);
                    }
                  }}
                >
                  <line
                    x1={0}
                    y1={yVal}
                    x2={plotSize.width}
                    y2={yVal}
                    stroke={color}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                  />
                  <line x1={0} y1={yVal} x2={plotSize.width} y2={yVal} stroke="transparent" strokeWidth={12} />
                  <rect x={badgeX} y={yVal - 11} width={175} height={22} rx={4} fill={color} />
                  <text
                    x={badgeX + 8}
                    y={yVal + 3.5}
                    fontSize={10.5}
                    fontWeight={700}
                    fill="#ffffff"
                  >
                    {exitLabel}
                  </text>
                </g>
              );
            };

            return (
              <g key={pos.id}>
                {tpYRaw !== null &&
                  pos.takeProfit !== undefined &&
                  renderExitLine('takeProfit', pos.takeProfit, Number(tpYRaw), '#22ab94', 'TP')}
                {slYRaw !== null &&
                  pos.stopLoss !== undefined &&
                  renderExitLine('stopLoss', pos.stopLoss, Number(slYRaw), '#f23645', 'SL')}

                {/* Entry line & interactive pill */}
                <g style={{ pointerEvents: 'auto' }}>
                  <line
                    x1={0}
                    y1={entryY}
                    x2={plotSize.width}
                    y2={entryY}
                    stroke="#2962ff"
                    strokeWidth={1.5}
                  />
                  <g
                    style={{ cursor: 'pointer' }}
                    onClick={(event) => {
                      event.stopPropagation();
                      onInitPositionExits(pos.id);
                    }}
                  >
                    <rect x={badgeX} y={entryY - 11} width={150} height={22} rx={4} fill="#2962ff" />
                    <text
                      x={badgeX + 8}
                      y={entryY + 3.5}
                      fontSize={10.5}
                      fontWeight={700}
                      fill="#ffffff"
                    >
                      {`${pos.side === 'buy' ? 'BUY' : 'SELL'} ${pos.lots} · ${pnlLabel}`}
                    </text>
                  </g>
                  <g
                    style={{ cursor: 'pointer' }}
                    onClick={(event) => {
                      event.stopPropagation();
                      onClosePosition(pos.id);
                    }}
                  >
                    <rect
                      x={badgeX + 153}
                      y={entryY - 11}
                      width={22}
                      height={22}
                      rx={4}
                      fill="#1e222d"
                      stroke="#2962ff"
                      strokeWidth={1}
                    />
                    <text
                      x={badgeX + 164}
                      y={entryY + 4}
                      fontSize={11}
                      fontWeight={700}
                      fill="#ffffff"
                      textAnchor="middle"
                    >
                      ✕
                    </text>
                  </g>
                </g>
              </g>
            );
          })}
        {magnetEnabled && draftEnd && nearestCandleForHint && (() => {
          if (!chartState) return null;
          const x = chartState.chart.timeScale().timeToCoordinate(draftEnd.time as UTCTimestamp);
          const y = chartState.candles.priceToCoordinate(draftEnd.price);
          if (x === null || y === null) return null;
          return <circle cx={Number(x)} cy={Number(y)} r={4.5} fill="none" stroke="#2962ff" strokeWidth={1.5} />;
        })()}
      </svg>

      {pendingText && (
        <form
          style={{
            ...tvStyles.textPopover,
            left: pendingText.x,
            top: pendingText.y,
            backgroundColor: theme === 'dark' ? '#1e222d' : '#ffffff',
            borderColor: '#2962ff',
          }}
          onSubmit={(event) => {
            event.preventDefault();
            confirmPendingText();
          }}
        >
          <input
            ref={textInputRef}
            type="text"
            maxLength={MAX_TEXT_LENGTH}
            value={textDraft}
            onChange={(event) => setTextDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setPendingText(null);
                setTextDraft('');
              }
            }}
            placeholder="Annotation..."
            aria-label="Texte d'annotation"
            style={{
              ...tvStyles.textPopoverInput,
              color: theme === 'dark' ? '#f0f3fa' : '#131722',
            }}
          />
          <button type="submit" style={tvStyles.textPopoverOk}>OK</button>
          <button
            type="button"
            style={tvStyles.textPopoverCancel}
            onClick={() => {
              setPendingText(null);
              setTextDraft('');
            }}
            aria-label="Annuler"
          >
            <X size={12} />
          </button>
        </form>
      )}

      {(loadingOlder || historyExhausted) && !loading && !error && (
        <div
          style={{
            ...tvStyles.historyBadge,
            backgroundColor: theme === 'dark' ? 'rgba(30,34,45,0.88)' : 'rgba(255,255,255,0.92)',
            color: theme === 'dark' ? '#b2b5be' : '#5b6573',
            borderColor: theme === 'dark' ? '#2a2e39' : '#e0e3eb',
          }}
        >
          {loadingOlder ? 'Chargement historique...' : 'Début de l’historique'}
        </div>
      )}

      {/* Native TradingView-style zoom controls */}
      {!loading && candles.length > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: 34,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 18,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: '2px 4px',
            borderRadius: 6,
            backgroundColor: theme === 'dark' ? 'rgba(30, 34, 45, 0.88)' : 'rgba(255, 255, 255, 0.92)',
            border: `1px solid ${theme === 'dark' ? '#2a2e39' : '#e0e3eb'}`,
            boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
          }}
        >
          <button
            type="button"
            aria-label="Zoom arrière"
            title="Zoom arrière"
            onClick={() => {
              if (!chartElement.current) return;
              const rect = chartElement.current.getBoundingClientRect();
              zoomAtCoordinate(rect.left + rect.width / 2, rect.left, 1.38);
            }}
            style={{
              ...tvStyles.iconBtn,
              color: theme === 'dark' ? '#d1d4dc' : '#131722',
              width: 24,
              height: 24,
              padding: 0,
            }}
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            aria-label="Zoom avant"
            title="Zoom avant"
            onClick={() => {
              if (!chartElement.current) return;
              const rect = chartElement.current.getBoundingClientRect();
              zoomAtCoordinate(rect.left + rect.width / 2, rect.left, 0.72);
            }}
            style={{
              ...tvStyles.iconBtn,
              color: theme === 'dark' ? '#d1d4dc' : '#131722',
              width: 24,
              height: 24,
              padding: 0,
            }}
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            aria-label="Réinitialiser le zoom"
            title="Réinitialiser le zoom"
            onClick={() => {
              if (!chartState || candles.length === 0) return;
              const lastIndex = candles.length - 1;
              const visibleRange =
                candles.length < NORMAL_VISIBLE_BARS
                  ? { from: -2, to: NORMAL_VISIBLE_BARS - 2 }
                  : { from: lastIndex - NORMAL_VISIBLE_BARS + 8, to: lastIndex + 8 };
              chartState.chart.timeScale().applyOptions({ barSpacing: DEFAULT_BAR_SPACING, rightOffset: 8 });
              chartState.chart.timeScale().setVisibleLogicalRange(visibleRange);
            }}
            style={{
              ...tvStyles.iconBtn,
              color: theme === 'dark' ? '#d1d4dc' : '#131722',
              width: 24,
              height: 24,
              padding: 0,
            }}
          >
            <RotateCcw size={12} />
          </button>
        </div>
      )}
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
  const navigate = useNavigate();
  const { sessionId: routeSessionId } = useParams<{ sessionId: string }>();
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const sessionKey = useMemo(
    () => backtestQueryKeys.session(userId ?? 'anonymous', routeSessionId ?? ''),
    [routeSessionId, userId],
  );
  const hydratedSessionIdRef = useRef<string | null>(null);
  const sessionQuery = useQuery({
    queryKey: sessionKey,
    queryFn: fetchBacktestSession,
    enabled: Boolean(routeSessionId),
    staleTime: BACKTEST_SESSION_STALE_TIME,
  });
  const sessionMeta = routeSessionId ? sessionQuery.data?.session ?? null : null;
  const sessionHydrated = Boolean(
    !routeSessionId
    || (sessionMeta && hydratedSessionIdRef.current === sessionMeta._id),
  );
  const sessionLoading = Boolean(
    routeSessionId && (sessionQuery.isLoading || (sessionMeta && !sessionHydrated)),
  );
  const sessionError = getBacktestSessionError(sessionQuery.error, sessionQuery.data !== undefined);

  const [symbol, setSymbol] = useState('BTCUSDT');
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('1d');
  const [candles, setCandles] = useState<MarketCandle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [historyExhausted, setHistoryExhausted] = useState(false);
  const [pendingPrependedCount, setPendingPrependedCount] = useState(0);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting');
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    document.querySelector('.tradeconnect-layout')?.getAttribute('data-theme') === 'dark'
      ? 'dark'
      : 'light',
  );
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('cursor');
  const [selectedEmoji, setSelectedEmoji] = useState<string>(SAFE_EMOJIS[0]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [magnetEnabled, setMagnetEnabled] = useState(false);
  const [drawingsLocked, setDrawingsLocked] = useState(false);
  const [drawings, setDrawings] = useState<ChartDrawing[]>([]);
  const [side, setSide] = useState<TradeSide>('buy');
  const [lotsInput, setLotsInput] = useState('1');
  const [orderModalSide, setOrderModalSide] = useState<OrderSide | null>(null);
  const [positions, setPositions] = useState<BacktestChartPosition[]>([]);
  const [orders, setOrders] = useState<SimulatedOrder[]>([]);
  const [backtestSessionId, setBacktestSessionId] = useState<string | null>(routeSessionId ?? null);
  const [replayIndex, setReplayIndex] = useState(0);
  const [isReplayPlaying, setIsReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(1);
  const [, setTradeFeedback] = useState('');
  const [isChartFullscreen, setIsChartFullscreen] = useState(false);
  const [showFloatingDrawBar, setShowFloatingDrawBar] = useState(true);
  const [showReplayTradingFooter, setShowReplayTradingFooter] = useState(true);
  const [statsSheetOpen, setStatsSheetOpen] = useState(false);
  const [indicatorsModalOpen, setIndicatorsModalOpen] = useState(false);
  const [activeIndicators, setActiveIndicators] = useState<IndicatorId[]>([]);

  const historyAbortRef = useRef<AbortController | null>(null);
  const loadingOlderRef = useRef(false);
  const hasMoreHistoryRef = useRef(true);
  const candlesRef = useRef<MarketCandle[]>([]);
  candlesRef.current = candles;
  const activeKeyRef = useRef('');
  const replayTimeRef = useRef<number | null>(null);
  const switchingTimeframeRef = useRef(false);
  const loadingNewerRef = useRef(false);
  const newerAbortRef = useRef<AbortController | null>(null);

  const marketSource = FINNHUB_PAIRS.has(symbol) ? 'ICE' : 'BINANCE';

  useEffect(() => {
    const shell = document.querySelector('.tradeconnect-layout');
    if (!shell) return;
    const observer = new MutationObserver(() => {
      setTheme(shell.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    });
    observer.observe(shell, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  // Keyboard shortcuts: Escape exits drawing tool; Ctrl/Cmd+Z undoes last drawing
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditingInput =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (event.key === 'Escape') {
        setDrawingTool('cursor');
        setShowEmojiPicker(false);
        return;
      }

      if (
        !isEditingInput
        && !drawingsLocked
        && (event.ctrlKey || event.metaKey)
        && event.key.toLowerCase() === 'z'
      ) {
        event.preventDefault();
        setDrawings((prev) => prev.slice(0, -1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawingsLocked]);

  // Hydrate the chart's local replay controls from cached session details.
  useEffect(() => {
    if (!routeSessionId) {
      hydratedSessionIdRef.current = null;
      setBacktestSessionId(null);
      setOrders([]);
      return;
    }

    const details = sessionQuery.data;
    if (!details) return;
    setBacktestSessionId(details.session._id);
    if (hydratedSessionIdRef.current !== details.session._id) {
      hydratedSessionIdRef.current = details.session._id;
      setSymbol(details.session.symbol);
      setTimeframe(details.session.timeframe);
      setReplaySpeed(details.session.replaySpeed || 1);
    }
    setOrders(details.orders.map((order, idx) => {
      const price = order.fillPrice ?? order.limitPrice ?? 0;
      return {
        id: idx + 1,
        side: order.side,
        time: order.requestedAt * 1000,
        price,
        amount: order.quantity * price,
      };
    }));
  }, [routeSessionId, sessionQuery.data]);

  // Initial load of candles
  useEffect(() => {
    if (sessionLoading || sessionError) return;
    if (routeSessionId && !sessionMeta) return;

    const controller = new AbortController();
    historyAbortRef.current?.abort();
    historyAbortRef.current = null;
    newerAbortRef.current?.abort();
    newerAbortRef.current = null;
    loadingOlderRef.current = false;
    loadingNewerRef.current = false;
    hasMoreHistoryRef.current = true;
    const requestKey = `${routeSessionId ?? 'free'}:${symbol}:${timeframe}:${reloadKey}`;
    activeKeyRef.current = requestKey;

    async function loadInitialCandles() {
      setLoading(true);
      setLoadingOlder(false);
      setHistoryExhausted(false);
      setPendingPrependedCount(0);
      setError('');
      setLiveStatus('connecting');
      try {
        const nowSec = Math.floor(Date.now() / 1000);
        const interval = TIMEFRAME_SECONDS[timeframe];
        const sourceTimeframe: MarketTimeframe =
          timeframe === '10m' ? '5m' : timeframe === '30m' ? '15m' : timeframe;
        const sourceInterval = TIMEFRAME_SECONDS[sourceTimeframe];
        const maxRawCandles = FINNHUB_PAIRS.has(symbol)
          ? INITIAL_FINNHUB_CANDLES
          : INITIAL_CRYPTO_CANDLES;

        const sessionTo = sessionMeta && sessionMeta.symbol === symbol
          ? Math.min(nowSec, sessionMeta.to)
          : nowSec;
        const sessionFrom = sessionMeta && sessionMeta.symbol === symbol
          ? sessionMeta.from
          : sessionTo - sourceInterval * maxRawCandles;

        const targetCursorTime =
          replayTimeRef.current
          ?? (sessionMeta && sessionMeta.symbol === symbol && sessionMeta.replayCursor > sessionMeta.from
            ? sessionMeta.replayCursor
            : null);

        // Always bound the request by sourceInterval * maxRawCandles so providers with limit=1000
        // (especially for aggregated 10m/30m) ALWAYS return a window containing targetCursorTime.
        const safeHalfRaw = Math.max(10, Math.floor(maxRawCandles / 2) - 5);
        const from = targetCursorTime !== null
          ? Math.max(sessionFrom, targetCursorTime - sourceInterval * safeHalfRaw)
          : sessionFrom;
        const to = targetCursorTime !== null
          ? Math.min(sessionTo, targetCursorTime + sourceInterval * safeHalfRaw)
          : Math.min(sessionTo, sessionFrom + sourceInterval * (maxRawCandles - 10));

        const rawCandles = await fetchCandleRange(symbol, timeframe, from, to, controller.signal);
        if (controller.signal.aborted || activeKeyRef.current !== requestKey) return;
        const nextCandles = sessionMeta && sessionMeta.symbol === symbol
          ? rawCandles.filter((c) => c.time >= sessionFrom && c.time <= sessionTo)
          : rawCandles;
        if (nextCandles.length === 0) throw new Error(i18n.t('backtest.noCandlesForPair'));

        setCandles(nextCandles);

        if (targetCursorTime !== null) {
          // Find the latest candle whose time is <= targetCursorTime (never jump to the end).
          let matchedIndex = 0;
          for (let i = 0; i < nextCandles.length; i += 1) {
            if (nextCandles[i].time <= targetCursorTime) {
              matchedIndex = i;
            } else {
              break;
            }
          }
          setReplayIndex(matchedIndex);
          // Re-anchor replayTimeRef to the exact matched candle only after the transition settles.
          replayTimeRef.current = nextCandles[matchedIndex]?.time ?? targetCursorTime;
        } else {
          setReplayIndex(0);
          replayTimeRef.current = nextCandles[0]?.time ?? null;
        }
        switchingTimeframeRef.current = false;
        setLiveStatus('historical');
        void interval;
      } catch (loadError) {
        switchingTimeframeRef.current = false;
        if (controller.signal.aborted || activeKeyRef.current !== requestKey) return;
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
          setError(
            loadError instanceof Error && !axios.isAxiosError(loadError)
              ? loadError.message
              : i18n.t('backtest.marketUnavailableError', { status: statusLabel }),
          );
        }
        setCandles([]);
        setLiveStatus('offline');
      } finally {
        if (!controller.signal.aborted && activeKeyRef.current === requestKey) setLoading(false);
      }
    }

    void loadInitialCandles();
    return () => {
      controller.abort();
      historyAbortRef.current?.abort();
      newerAbortRef.current?.abort();
    };
  }, [
    i18n,
    reloadKey,
    routeSessionId,
    sessionError,
    sessionLoading,
    sessionMeta?.from,
    sessionMeta?.symbol,
    sessionMeta?.to,
    symbol,
    timeframe,
  ]);

  // Reset drawings ONLY when switching session, symbol, or manual reload (keep drawings across timeframe switches!)
  useEffect(() => {
    setIsReplayPlaying(false);
    setDrawings([]);
    replayTimeRef.current = null;
  }, [routeSessionId, symbol, reloadKey]);

  // Pause playback when switching timeframe while preserving replayTimeRef
  useEffect(() => {
    setIsReplayPlaying(false);
  }, [timeframe]);

  // Lazy backward historical pagination (no artificial start limit)
  const loadOlderHistory = useCallback(async () => {
    if (loading || loadingOlderRef.current || !hasMoreHistoryRef.current) return;
    const currentCandles = candlesRef.current;
    if (currentCandles.length === 0) return;

    const requestKey = activeKeyRef.current;
    const interval = TIMEFRAME_SECONDS[timeframe];
    const pageSize = FINNHUB_PAIRS.has(symbol)
      ? HISTORY_PAGE_SIZE_FINNHUB
      : HISTORY_PAGE_SIZE_CRYPTO;
    const to = currentCandles[0].time - interval;
    const minFrom = sessionMeta ? sessionMeta.from : 0;
    const from = Math.max(minFrom, to - interval * (pageSize - 1));
    if (to <= minFrom || from >= to) {
      hasMoreHistoryRef.current = false;
      setHistoryExhausted(true);
      return;
    }

    const controller = new AbortController();
    historyAbortRef.current = controller;
    loadingOlderRef.current = true;
    setLoadingOlder(true);

    try {
      const older = await fetchCandleRange(symbol, timeframe, from, to, controller.signal);
      if (controller.signal.aborted || activeKeyRef.current !== requestKey) return;

      const { merged, prependedCount } = mergeCandles(older, candlesRef.current);
      if (prependedCount === 0) {
        hasMoreHistoryRef.current = false;
        setHistoryExhausted(true);
        return;
      }

      setPendingPrependedCount(prependedCount);
      setCandles(merged);
      setReplayIndex((current) => current + prependedCount);
    } catch (historyError) {
      if (controller.signal.aborted) return;
      console.warn('[Backtest] Failed to load older history:', historyError);
    } finally {
      if (historyAbortRef.current === controller) historyAbortRef.current = null;
      if (activeKeyRef.current === requestKey) {
        loadingOlderRef.current = false;
        setLoadingOlder(false);
      }
    }
  }, [loading, symbol, timeframe]);

  const handlePrependedHandled = useCallback(() => {
    setPendingPrependedCount(0);
  }, []);

  const visibleCandles =
    replayIndex === 0 ? (candles[0] ? [candles[0]] : []) : candles.slice(0, replayIndex + 1);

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

  useEffect(() => {
    // Do NOT overwrite the anchored cursor timestamp while switching timeframes
    if (latestCandle && !loading && !switchingTimeframeRef.current) {
      replayTimeRef.current = latestCandle.time;
    }
  }, [latestCandle, loading]);

  // Seamless forward pagination during replay when approaching the end of the loaded window
  // so "Fin de la session" ONLY triggers at the real session end date (sessionMeta.to).
  const sessionEndSec = sessionMeta && sessionMeta.symbol === symbol
    ? Math.min(Math.floor(Date.now() / 1000), sessionMeta.to)
    : null;
  const hasMoreForwardCandles = Boolean(
    sessionEndSec !== null
    && candles.length > 0
    && candles[candles.length - 1].time + TIMEFRAME_SECONDS[timeframe] < sessionEndSec,
  );

  useEffect(() => {
    if (loading || !hasMoreForwardCandles || loadingNewerRef.current || candles.length === 0) return;
    if (candles.length - 1 - replayIndex > 120) return;

    const requestKey = activeKeyRef.current;
    const interval = TIMEFRAME_SECONDS[timeframe];
    const sourceTimeframe: MarketTimeframe =
      timeframe === '10m' ? '5m' : timeframe === '30m' ? '15m' : timeframe;
    const sourceInterval = TIMEFRAME_SECONDS[sourceTimeframe];
    const maxRaw = FINNHUB_PAIRS.has(symbol) ? HISTORY_PAGE_SIZE_FINNHUB : HISTORY_PAGE_SIZE_CRYPTO;
    const from = candles[candles.length - 1].time + interval;
    const to = Math.min(sessionEndSec!, from + sourceInterval * (maxRaw - 10));
    if (from >= to) return;

    const controller = new AbortController();
    newerAbortRef.current = controller;
    loadingNewerRef.current = true;

    void fetchCandleRange(symbol, timeframe, from, to, controller.signal)
      .then((newer) => {
        if (controller.signal.aborted || activeKeyRef.current !== requestKey || newer.length === 0) return;
        const { merged } = mergeCandles(newer, candlesRef.current);
        setCandles(merged);
      })
      .catch((err) => {
        if (!controller.signal.aborted) console.warn('[Backtest] Forward pagination failed:', err);
      })
      .finally(() => {
        if (newerAbortRef.current === controller) newerAbortRef.current = null;
        if (activeKeyRef.current === requestKey) loadingNewerRef.current = false;
      });
  }, [candles, hasMoreForwardCandles, loading, replayIndex, sessionEndSec, symbol, timeframe]);

  function handleTimeframeChange(nextTf: MarketTimeframe) {
    if (nextTf === timeframe) return;
    if (latestCandle) {
      replayTimeRef.current = latestCandle.time;
    }
    switchingTimeframeRef.current = true;
    setIsReplayPlaying(false);
    setTimeframe(nextTf);
  }
  const periodChange =
    firstCandle && latestCandle
      ? ((latestCandle.close - firstCandle.open) / firstCandle.open) * 100
      : null;

  // Auto-trigger SL / TP when replay advances
  useEffect(() => {
    if (!latestCandle) return;
    setPositions((prev) => {
      let changed = false;
      const next = prev.map((pos) => {
        if (pos.status !== 'open') return pos;
        const hitSl =
          pos.stopLoss !== undefined
          && ((pos.side === 'buy' && latestCandle.low <= pos.stopLoss)
            || (pos.side === 'sell' && latestCandle.high >= pos.stopLoss));
        const hitTp =
          pos.takeProfit !== undefined
          && ((pos.side === 'buy' && latestCandle.high >= pos.takeProfit)
            || (pos.side === 'sell' && latestCandle.low <= pos.takeProfit));

        if (!hitSl && !hitTp) return pos;
        changed = true;
        const closePrice = hitSl ? pos.stopLoss! : pos.takeProfit!;
        const realizedPnL =
          (closePrice - pos.entryPrice) * pos.lots * (pos.side === 'buy' ? 1 : -1);
        return { ...pos, status: 'closed' as const, closePrice, realizedPnL };
      });
      return changed ? next : prev;
    });
  }, [latestCandle]);

  const handleAddDrawing = useCallback((drawing: ChartDrawing) => {
    setDrawings((prev) => {
      const next = prev.length >= MAX_DRAWINGS ? prev.slice(prev.length - MAX_DRAWINGS + 1) : prev;
      return [...next, drawing];
    });
  }, []);

  const handleUpdatePositionLevel = useCallback(
    (positionId: number, field: 'stopLoss' | 'takeProfit', price: number) => {
      setPositions((prev) =>
        prev.map((pos) => (pos.id === positionId ? { ...pos, [field]: price } : pos)),
      );
    },
    [],
  );

  const handleInitPositionExits = useCallback((positionId: number) => {
    setPositions((prev) =>
      prev.map((pos) => {
        if (pos.id !== positionId) return pos;
        const tpFactor = pos.side === 'buy' ? 1.015 : 0.985;
        const slFactor = pos.side === 'buy' ? 0.99 : 1.01;
        return {
          ...pos,
          takeProfit: pos.takeProfit ?? pos.entryPrice * tpFactor,
          stopLoss: pos.stopLoss ?? pos.entryPrice * slFactor,
        };
      }),
    );
  }, []);

  const handleClosePosition = useCallback(
    (positionId: number) => {
      if (!latestPrice) return;
      setPositions((prev) =>
        prev.map((pos) => {
          if (pos.id !== positionId || pos.status !== 'open') return pos;
          const realizedPnL =
            (latestPrice - pos.entryPrice) * pos.lots * (pos.side === 'buy' ? 1 : -1);
          return {
            ...pos,
            status: 'closed' as const,
            closePrice: latestPrice,
            realizedPnL,
          };
        }),
      );
    },
    [latestPrice],
  );

  async function handleExecuteOrder(payload: OrderTicketSubmitPayload) {
    if (!latestPrice || !latestCandle) return;
    setSide(payload.side);
    setLotsInput(String(payload.lots));
    setOrderModalSide(null);

    const executionPrice =
      payload.orderType === 'limit' && payload.limitPrice ? payload.limitPrice : latestPrice;

    const newPosition: BacktestChartPosition = {
      id: Date.now(),
      side: payload.side,
      entryPrice: executionPrice,
      lots: payload.lots,
      openedAt: latestCandle.time,
      stopLoss: payload.stopLoss,
      takeProfit: payload.takeProfit,
      status: 'open',
    };

    setPositions((prev) => [newPosition, ...prev]);
    setOrders((current) => [
      {
        id: newPosition.id,
        side: payload.side,
        time: Date.now(),
        price: executionPrice,
        amount: payload.lots * executionPrice,
      },
      ...current,
    ]);

    try {
      const sessionId = backtestSessionId;
      if (sessionId) {
        const { data: orderData } = await api.post<{ order: BacktestOrderDto }>(
          `/backtest/sessions/${sessionId}/orders`,
          {
            side: payload.side,
            orderType: payload.orderType,
            quantity: payload.lots,
            limitPrice: payload.limitPrice,
            stopLoss: payload.stopLoss,
            takeProfit: payload.takeProfit,
            price: executionPrice,
            time: latestCandle.time,
          },
        );
        const { data: stepData } = await api.post<{ session: BacktestSessionDto }>(
          `/backtest/sessions/${sessionId}/step`,
          {
            cursor: latestCandle.time,
            status: isReplayPlaying ? 'running' : 'paused',
            price: latestCandle.close,
          },
        );
        if (userId) {
          queryClient.setQueryData<BacktestSessionDetails>(
            backtestQueryKeys.session(userId, sessionId),
            (current) => {
              if (!current) return current;
              const orders = orderData.order
                ? [
                  ...current.orders.filter((order) =>
                    !orderData.order._id || order._id !== orderData.order._id),
                  orderData.order,
                ]
                : current.orders;
              return { session: stepData.session, orders };
            },
          );
          queryClient.setQueryData<BacktestSessionDto[]>(
            backtestQueryKeys.sessions(userId),
            (current) => current?.map((session) =>
              session._id === sessionId ? stepData.session : session),
          );
        }
      }
    } catch (persistenceError) {
      console.error('[Backtest] Could not persist isolated simulation session.', persistenceError);
      if (userId && backtestSessionId) {
        void queryClient.invalidateQueries({
          queryKey: backtestQueryKeys.session(userId, backtestSessionId),
        });
        void queryClient.invalidateQueries({
          queryKey: backtestQueryKeys.sessions(userId),
        });
      }
    }

    setTradeFeedback(
      t('backtest.simulationSaved', {
        side: t(payload.side === 'buy' ? 'backtest.buy' : 'backtest.sell').toLowerCase(),
      }),
    );
  }

  function selectTool(tool: DrawingTool) {
    setDrawingTool(tool);
    if (tool !== 'emoji') setShowEmojiPicker(false);
  }

  const isDark = theme === 'dark';
  const surfaceBg = isDark ? '#131722' : '#ffffff';
  const barBg = isDark ? '#1e222d' : '#f8f9fd';
  const borderColor = isDark ? '#2a2e39' : '#e0e3eb';
  const textColor = isDark ? '#d1d4dc' : '#131722';
  const mutedColor = isDark ? '#787b86' : '#6a6d78';
  const activeBg = isDark ? '#2a2e39' : '#e9edf5';

  const initialBalance = sessionMeta?.initialBalance ?? 10_000;
  const realizedPnLTotal = positions.reduce(
    (sum, pos) => sum + (pos.status === 'closed' ? (pos.realizedPnL ?? 0) : 0),
    0,
  );
  const unrealizedPnLTotal = positions.reduce((sum, pos) => {
    if (pos.status !== 'open') return sum;
    const mark = latestPrice ?? pos.entryPrice;
    return sum + (mark - pos.entryPrice) * pos.lots * (pos.side === 'buy' ? 1 : -1);
  }, 0);
  const currentBalance = initialBalance + realizedPnLTotal;
  const currentEquity = currentBalance + unrealizedPnLTotal;

  const isAtReplayEnd =
    candles.length > 0
    && replayIndex >= candles.length - 1
    && !hasMoreForwardCandles;
  const sellPrice = latestPrice === null ? '—' : formatMarketPrice(symbol, latestPrice * 0.9999);
  const buyPrice = latestPrice === null ? '—' : formatMarketPrice(symbol, latestPrice);

  if (sessionError) {
    return (
      <section
        style={{
          ...tvStyles.shell,
          backgroundColor: surfaceBg,
          color: textColor,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <p style={{ margin: 0, color: '#f87171', fontSize: 14 }}>{sessionError}</p>
        <button
          type="button"
          onClick={() => navigate('/backtest')}
          style={{
            ...tvStyles.replayBarBtn,
            border: `1px solid ${borderColor}`,
            color: textColor,
            padding: '7px 14px',
          }}
        >
          <ArrowLeft size={14} />
          <span>Retour aux sessions</span>
        </button>
      </section>
    );
  }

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
      {/* Top Bar: Back + Replay controls (left) · Range strip & UTC clock (right) */}
      <header
        style={{ ...tvStyles.topBar, backgroundColor: surfaceBg, borderBottomColor: borderColor }}
        data-live-status={liveStatus}
      >
        <div
          style={tvStyles.topReplayGroup}
          role="group"
          aria-label="Historical replay controls"
        >
          <button
            type="button"
            style={{ ...tvStyles.replayBarBtn, color: textColor, fontWeight: 600 }}
            onClick={() => navigate('/backtest')}
            aria-label="Retour aux sessions"
            title="Retour aux sessions"
          >
            <ArrowLeft size={14} />
            <span>Sessions</span>
          </button>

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
            style={{ ...tvStyles.replayPlayBtn, color: textColor, opacity: isAtReplayEnd ? 0.4 : 1 }}
            disabled={candles.length === 0 || isAtReplayEnd}
            onClick={() => setIsReplayPlaying((playing) => !playing)}
            aria-label={isReplayPlaying ? 'Pause' : 'Play'}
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
            style={{ ...tvStyles.replayBarBtn, color: textColor, opacity: isAtReplayEnd ? 0.4 : 1 }}
            disabled={candles.length === 0 || isAtReplayEnd}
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
            aria-label="Aller à la fin"
          >
            <SkipForward size={14} />
          </button>

          {candles.length > 0 && (
            <input
              type="range"
              min={0}
              max={Math.max(0, candles.length - 1)}
              value={Math.min(replayIndex, Math.max(0, candles.length - 1))}
              onChange={(event) => {
                setIsReplayPlaying(false);
                setReplayIndex(Number(event.target.value));
              }}
              aria-label="Progression de la session"
              title="Glisser pour avancer ou reculer dans la session"
              style={{
                width: 110,
                height: 4,
                accentColor: '#2962ff',
                cursor: 'pointer',
              }}
            />
          )}

          <span style={{ ...tvStyles.replayCounter, color: isAtReplayEnd ? '#f59e0b' : mutedColor }}>
            {replayIndex + 1}/{candles.length} · {orders.length} ordres{isAtReplayEnd ? ' · Fin' : ''}
          </span>
        </div>

        <div style={tvStyles.topRangeGroup} role="group" aria-label="Unités de temps">
          <div style={tvStyles.rangeButtons}>
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => handleTimeframeChange(tf)}
                aria-pressed={timeframe === tf}
                style={{
                  ...tvStyles.rangeBtn,
                  color: timeframe === tf ? '#2962ff' : textColor,
                  fontWeight: timeframe === tf ? 700 : 500,
                  backgroundColor:
                    timeframe === tf
                      ? isDark
                        ? 'rgba(41, 98, 255, 0.16)'
                        : 'rgba(41, 98, 255, 0.1)'
                      : 'transparent',
                }}
              >
                {tf.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIndicatorsModalOpen(true)}
            aria-label="Ouvrir les indicateurs techniques"
            style={{
              ...tvStyles.replayBarBtn,
              color: activeIndicators.length > 0 ? '#2962ff' : textColor,
              border: `1px solid ${activeIndicators.length > 0 ? '#2962ff' : borderColor}`,
              borderRadius: 6,
              padding: '3px 8px',
              fontSize: 11.5,
              fontWeight: 600,
              marginLeft: 6,
            }}
          >
            <LineChart size={13} />
            <span>{activeIndicators.length > 0 ? `Indicateurs (${activeIndicators.length})` : 'Indicateurs'}</span>
          </button>
        </div>
      </header>

      {/* Center Workspace (full width — no right icon rail) */}
      <div style={tvStyles.workspace}>
        {/* Left Drawing Rail */}
        <aside
          style={{ ...tvStyles.leftRail, backgroundColor: surfaceBg, borderRightColor: borderColor }}
          aria-label={t('backtest.drawingTools')}
        >
          <button
            type="button"
            title={t('backtest.cursor')}
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'cursor' ? activeBg : 'transparent',
              color: drawingTool === 'cursor' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.cursor')}
            aria-pressed={drawingTool === 'cursor'}
            onClick={() => selectTool('cursor')}
          >
            <Crosshair size={16} />
          </button>
          <button
            type="button"
            title={t('backtest.trendline')}
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'trendline' ? activeBg : 'transparent',
              color: drawingTool === 'trendline' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.trendline')}
            aria-pressed={drawingTool === 'trendline'}
            onClick={() => selectTool('trendline')}
          >
            <TrendingUp size={16} />
          </button>
          <button
            type="button"
            title={t('backtest.fibonacci')}
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'fibonacci' ? activeBg : 'transparent',
              color: drawingTool === 'fibonacci' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.fibonacci')}
            aria-pressed={drawingTool === 'fibonacci'}
            onClick={() => selectTool('fibonacci')}
          >
            <Sigma size={16} />
          </button>
          <button
            type="button"
            title={t('backtest.horizontal')}
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'horizontal' ? activeBg : 'transparent',
              color: drawingTool === 'horizontal' ? '#2962ff' : textColor,
            }}
            aria-label={t('backtest.horizontal')}
            aria-pressed={drawingTool === 'horizontal'}
            onClick={() => selectTool('horizontal')}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            title="Rayon (droite prolongée)"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'ray' ? activeBg : 'transparent',
              color: drawingTool === 'ray' ? '#2962ff' : textColor,
            }}
            aria-label="Ray"
            aria-pressed={drawingTool === 'ray'}
            onClick={() => selectTool('ray')}
          >
            <ArrowUpRight size={15} />
          </button>
          <button
            type="button"
            title="Ligne verticale"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'vertical' ? activeBg : 'transparent',
              color: drawingTool === 'vertical' ? '#2962ff' : textColor,
            }}
            aria-label="Vertical line"
            aria-pressed={drawingTool === 'vertical'}
            onClick={() => selectTool('vertical')}
          >
            <MoveVertical size={15} />
          </button>
          <button
            type="button"
            title="Rectangle / Zone (Order Block, Supply/Demand)"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'rectangle' ? activeBg : 'transparent',
              color: drawingTool === 'rectangle' ? '#2962ff' : textColor,
            }}
            aria-label="Rectangle zone"
            aria-pressed={drawingTool === 'rectangle'}
            onClick={() => selectTool('rectangle')}
          >
            <Square size={14} />
          </button>
          <button
            type="button"
            title="Position Longue (Risk/Reward)"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'longPosition' ? activeBg : 'transparent',
              color: drawingTool === 'longPosition' ? '#22ab94' : textColor,
            }}
            aria-label="Long position tool"
            aria-pressed={drawingTool === 'longPosition'}
            onClick={() => selectTool('longPosition')}
          >
            <TrendingUp size={15} />
          </button>
          <button
            type="button"
            title="Position Courte (Risk/Reward)"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'shortPosition' ? activeBg : 'transparent',
              color: drawingTool === 'shortPosition' ? '#f23645' : textColor,
            }}
            aria-label="Short position tool"
            aria-pressed={drawingTool === 'shortPosition'}
            onClick={() => selectTool('shortPosition')}
          >
            <TrendingDown size={15} />
          </button>
          <span style={{ ...tvStyles.hSep, backgroundColor: borderColor }} />
          <button
            type="button"
            title="Pinceau (dessin libre)"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'brush' ? activeBg : 'transparent',
              color: drawingTool === 'brush' ? '#2962ff' : textColor,
            }}
            aria-label="Brush"
            aria-pressed={drawingTool === 'brush'}
            onClick={() => selectTool('brush')}
          >
            <Sparkles size={15} />
          </button>
          <button
            type="button"
            title="Texte"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'text' ? activeBg : 'transparent',
              color: drawingTool === 'text' ? '#2962ff' : textColor,
            }}
            aria-label="Text"
            aria-pressed={drawingTool === 'text'}
            onClick={() => selectTool('text')}
          >
            <Type size={15} />
          </button>
          <button
            type="button"
            title="Marqueur emoji"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'emoji' ? activeBg : 'transparent',
              color: drawingTool === 'emoji' ? '#2962ff' : textColor,
            }}
            aria-label="Emoji"
            aria-pressed={drawingTool === 'emoji'}
            onClick={() => {
              setDrawingTool('emoji');
              setShowEmojiPicker((open) => !open);
            }}
          >
            <Smile size={15} />
          </button>
          <span style={{ ...tvStyles.hSep, backgroundColor: borderColor }} />
          <button
            type="button"
            title="Mesurer (prix / durée)"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'measure' ? activeBg : 'transparent',
              color: drawingTool === 'measure' ? '#2962ff' : textColor,
            }}
            aria-label="Measure"
            aria-pressed={drawingTool === 'measure'}
            onClick={() => selectTool('measure')}
          >
            <Ruler size={15} />
          </button>
          <button
            type="button"
            title="Zoom (clic: +, Alt+clic: -, double-clic: reset)"
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingTool === 'zoom' ? activeBg : 'transparent',
              color: drawingTool === 'zoom' ? '#2962ff' : textColor,
            }}
            aria-label="Zoom"
            aria-pressed={drawingTool === 'zoom'}
            onClick={() => selectTool(drawingTool === 'zoom' ? 'cursor' : 'zoom')}
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            title={magnetEnabled ? 'Aimant OHLC actif' : 'Activer l’aimant OHLC'}
            style={{
              ...tvStyles.railBtn,
              backgroundColor: magnetEnabled ? activeBg : 'transparent',
              color: magnetEnabled ? '#2962ff' : textColor,
            }}
            aria-label="Magnet"
            aria-pressed={magnetEnabled}
            onClick={() => setMagnetEnabled((enabled) => !enabled)}
          >
            <Magnet size={15} />
          </button>
          <button
            type="button"
            title="Annuler le dernier dessin (Ctrl+Z)"
            style={{ ...tvStyles.railBtn, color: textColor, opacity: drawings.length === 0 || drawingsLocked ? 0.4 : 1 }}
            aria-label="Undo drawing"
            disabled={drawings.length === 0 || drawingsLocked}
            onClick={() => setDrawings((prev) => prev.slice(0, -1))}
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            title={t('backtest.clearDrawings')}
            style={{ ...tvStyles.railBtn, color: textColor, opacity: drawings.length === 0 || drawingsLocked ? 0.4 : 1 }}
            aria-label={t('backtest.clearDrawings')}
            disabled={drawings.length === 0 || drawingsLocked}
            onClick={() => setDrawings([])}
          >
            <Trash2 size={15} />
          </button>
          <button
            type="button"
            title={drawingsLocked ? 'Déverrouiller les dessins' : 'Verrouiller les dessins'}
            style={{
              ...tvStyles.railBtn,
              backgroundColor: drawingsLocked ? (isDark ? 'rgba(245, 158, 11, 0.18)' : 'rgba(245, 158, 11, 0.14)') : 'transparent',
              color: drawingsLocked ? '#f59e0b' : textColor,
            }}
            aria-label={drawingsLocked ? 'Unlock drawings' : 'Lock drawings'}
            aria-pressed={drawingsLocked}
            onClick={() => setDrawingsLocked((locked) => !locked)}
          >
            {drawingsLocked ? <Lock size={15} /> : <Unlock size={15} />}
          </button>
        </aside>

        {/* Emoji Picker Popover */}
        {showEmojiPicker && (
          <div
            style={{
              ...tvStyles.emojiPopover,
              backgroundColor: surfaceBg,
              borderColor,
            }}
            role="listbox"
            aria-label="Choisir un marqueur"
          >
            {SAFE_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                style={{
                  ...tvStyles.emojiBtn,
                  backgroundColor: selectedEmoji === emoji ? activeBg : 'transparent',
                }}
                onClick={() => {
                  setSelectedEmoji(emoji);
                  setDrawingTool('emoji');
                  setShowEmojiPicker(false);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Chart Column */}
        <main style={{ ...tvStyles.chartColumn, backgroundColor: surfaceBg }}>
          {/* Floating Drawing Bar */}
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
                onClick={() => selectTool('horizontal')}
                aria-label={t('backtest.horizontal')}
              >
                <Minus size={14} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'trendline' ? '#2962ff' : textColor }}
                onClick={() => selectTool('trendline')}
                aria-label={t('backtest.trendline')}
              >
                <TrendingUp size={14} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'fibonacci' ? '#2962ff' : textColor }}
                onClick={() => selectTool('fibonacci')}
                aria-label={t('backtest.fibonacci')}
              >
                <Sigma size={14} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'brush' ? '#2962ff' : textColor }}
                onClick={() => selectTool('brush')}
                aria-label="Brush"
              >
                <Sparkles size={13} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'text' ? '#2962ff' : textColor }}
                onClick={() => selectTool('text')}
                aria-label="Text"
              >
                <Type size={13} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: drawingTool === 'measure' ? '#2962ff' : textColor }}
                onClick={() => selectTool('measure')}
                aria-label="Measure"
              >
                <Ruler size={13} />
              </button>
              <button
                type="button"
                style={{ ...tvStyles.floatBtn, color: textColor, opacity: drawings.length === 0 || drawingsLocked ? 0.4 : 1 }}
                disabled={drawings.length === 0 || drawingsLocked}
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
                <span style={tvStyles.assetTriggerInner}>
                  <BacktestAssetBadge symbol={symbol} size={20} />
                  <strong style={{ color: textColor }}>{symbol}</strong>
                </span>
                <span style={{ color: mutedColor, fontWeight: 500 }}>
                  {timeframe.toUpperCase()} · {marketSource}
                  {sessionMeta ? ` · ${sessionMeta.name || sessionMeta.symbol} · 1:${sessionMeta.leverage ?? 1}` : ''}
                </span>
                {isAtReplayEnd && (
                  <span
                    role="status"
                    style={{
                      padding: '2px 7px',
                      borderRadius: 999,
                      fontSize: 10.5,
                      fontWeight: 700,
                      backgroundColor: 'rgba(245, 158, 11, 0.18)',
                      color: '#f59e0b',
                    }}
                  >
                    Fin de la session
                  </span>
                )}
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
                  disabled={!latestPrice}
                  onClick={() => setOrderModalSide('sell')}
                  style={{
                    ...tvStyles.sellBtn,
                    outline: side === 'sell' ? '2px solid #ffffff' : 'none',
                    opacity: latestPrice ? 1 : 0.5,
                  }}
                >
                  <span style={tvStyles.domPrice}>{sellPrice}</span>
                  <span style={tvStyles.domLabel}>SELL</span>
                </button>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  aria-label="Lots"
                  title="Lots / Unités"
                  value={lotsInput}
                  onChange={(event) => setLotsInput(event.target.value)}
                  style={{
                    width: 44,
                    height: 30,
                    textAlign: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    borderRadius: 4,
                    border: `1px solid ${borderColor}`,
                    backgroundColor: surfaceBg,
                    color: textColor,
                    outline: 'none',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                />
                <button
                  type="button"
                  disabled={!latestPrice}
                  onClick={() => setOrderModalSide('buy')}
                  style={{
                    ...tvStyles.buyBtn,
                    outline: side === 'buy' ? '2px solid #ffffff' : 'none',
                    opacity: latestPrice ? 1 : 0.5,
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
            symbol={symbol}
            timeframe={timeframe}
            candles={visibleCandles}
            dataKey={`${symbol}:${timeframe}:${reloadKey}`}
            theme={theme}
            loading={loading}
            loadingOlder={loadingOlder}
            historyExhausted={historyExhausted}
            error={error}
            onRetry={() => setReloadKey((k) => k + 1)}
            drawingTool={drawingTool}
            selectedEmoji={selectedEmoji}
            magnetEnabled={magnetEnabled}
            drawingsLocked={drawingsLocked}
            drawings={drawings}
            pendingPrependedCount={pendingPrependedCount}
            onPrependedHandled={handlePrependedHandled}
            onNeedMoreHistory={() => void loadOlderHistory()}
            onAddDrawing={handleAddDrawing}
            positions={positions}
            latestPrice={latestPrice}
            onUpdatePositionLevel={handleUpdatePositionLevel}
            onInitPositionExits={handleInitPositionExits}
            onClosePosition={handleClosePosition}
            activeIndicators={activeIndicators}
          />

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
                <button
                  type="button"
                  onClick={() => setStatsSheetOpen((open) => !open)}
                  aria-expanded={statsSheetOpen}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    border: 'none',
                    background: 'transparent',
                    color: statsSheetOpen ? '#2962ff' : textColor,
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                >
                  <SkipForward size={13} />
                  <span>Backtest statistique</span>
                </button>
                <span style={{ color: mutedColor, fontWeight: 400, marginLeft: 8, fontVariantNumeric: 'tabular-nums' }}>
                  Solde: <strong style={{ color: textColor }}>{currentBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $</strong>
                </span>
                <span style={{ color: mutedColor, fontWeight: 400, marginLeft: 8, fontVariantNumeric: 'tabular-nums' }}>
                  Équité: <strong style={{ color: currentEquity >= currentBalance ? '#22ab94' : '#f23645' }}>{currentEquity.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $</strong>
                </span>
                <span style={{ color: mutedColor, fontWeight: 400, marginLeft: 8, fontVariantNumeric: 'tabular-nums' }}>
                  PnL latent: <strong style={{ color: unrealizedPnLTotal >= 0 ? '#22ab94' : '#f23645' }}>{unrealizedPnLTotal >= 0 ? '+' : ''}{unrealizedPnLTotal.toFixed(2)} $</strong>
                </span>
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
      </div>

      {orderModalSide && latestPrice !== null && (
        <BacktestOrderModal
          symbol={symbol}
          initialSide={orderModalSide}
          initialLots={lotsInput}
          latestPrice={latestPrice}
          accountBalance={currentBalance}
          theme={theme}
          onClose={() => setOrderModalSide(null)}
          onSubmit={(payload) => void handleExecuteOrder(payload)}
        />
      )}

      {indicatorsModalOpen && (
        <BacktestIndicatorsModal
          theme={theme}
          activeIndicators={activeIndicators}
          onToggleIndicator={(id) =>
            setActiveIndicators((prev) =>
              prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
            )
          }
          onClearAll={() => setActiveIndicators([])}
          onClose={() => setIndicatorsModalOpen(false)}
        />
      )}

      <BacktestStatsSheet
        open={statsSheetOpen}
        onClose={() => setStatsSheetOpen(false)}
        symbol={symbol}
        theme={theme}
        initialBalance={initialBalance}
        currentBalance={currentBalance}
        currentEquity={currentEquity}
        unrealizedPnL={unrealizedPnLTotal}
        realizedPnL={realizedPnLTotal}
        latestPrice={latestPrice}
        positions={positions}
        orders={orders}
        onClosePosition={handleClosePosition}
      />
    </section>
  );
}

function getBacktestSessionError(error: unknown, hasCachedData: boolean): string {
  if (!error || hasCachedData) return '';
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.status === 401) {
      return 'Connecte-toi pour ouvrir cette session de backtest.';
    }
    if (error.response?.status === 403 || error.response?.status === 404) {
      return 'Session introuvable ou inaccessible.';
    }
    return error.response?.data?.message || 'Impossible de charger la session.';
  }
  return 'Erreur réseau lors du chargement de la session.';
}

const tvStyles: Record<string, CSSProperties> = {
  shell: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: '100%',
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif',
    fontSize: 12,
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 40,
    padding: '4px 10px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    flexShrink: 0,
    overflowX: 'auto',
    whiteSpace: 'nowrap',
  },
  topReplayGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  topRangeGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
  },
  legendAssetTrigger: {
    height: 28,
    padding: '0 8px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 12,
    pointerEvents: 'auto',
    backdropFilter: 'blur(6px)',
  },
  assetTriggerInner: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
  },
  assetOptionRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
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
  workspace: {
    position: 'relative',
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
    paddingBottom: 6,
    gap: 4,
    borderRightWidth: 1,
    borderRightStyle: 'solid',
    flexShrink: 0,
    minHeight: 0,
    overflowY: 'auto',
  },
  railBtn: {
    width: 30,
    height: 30,
    display: 'grid',
    placeItems: 'center',
    border: 'none',
    borderRadius: 4,
    cursor: 'pointer',
    flexShrink: 0,
  },
  hSep: {
    width: 22,
    height: 1,
    margin: '3px 0',
    flexShrink: 0,
  },
  emojiPopover: {
    position: 'absolute',
    left: 48,
    top: 210,
    zIndex: 35,
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 30px)',
    gap: 4,
    padding: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)',
  },
  emojiBtn: {
    width: 30,
    height: 30,
    border: 'none',
    borderRadius: 4,
    fontSize: 16,
    cursor: 'pointer',
    display: 'grid',
    placeItems: 'center',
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
  textPopover: {
    position: 'absolute',
    zIndex: 30,
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 6px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
  },
  textPopoverInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: 12,
    width: 145,
  },
  textPopoverOk: {
    border: 'none',
    borderRadius: 4,
    background: '#2962ff',
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 600,
    padding: '2px 7px',
    cursor: 'pointer',
  },
  textPopoverCancel: {
    display: 'grid',
    placeItems: 'center',
    border: 'none',
    background: 'transparent',
    color: '#787b86',
    padding: 2,
    cursor: 'pointer',
  },
  historyBadge: {
    position: 'absolute',
    top: 10,
    right: 68,
    zIndex: 18,
    padding: '3px 8px',
    borderRadius: 4,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 10.5,
    fontWeight: 500,
    pointerEvents: 'none',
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
  replayCounter: {
    fontSize: 11,
    fontVariantNumeric: 'tabular-nums',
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
