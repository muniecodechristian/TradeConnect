export const TIMEFRAMES = ['1m', '5m', '10m', '15m', '30m', '1h', '4h', '1d'] as const;
export type MarketTimeframe = (typeof TIMEFRAMES)[number];

export const TIMEFRAME_SECONDS: Record<MarketTimeframe, number> = {
  '1m': 60,
  '5m': 300,
  '10m': 600,
  '15m': 900,
  '30m': 1800,
  '1h': 3600,
  '4h': 14_400,
  '1d': 86_400,
};

export function aggregateCandles(candles: MarketCandle[], bucketSeconds: number): MarketCandle[] {
  if (candles.length === 0 || bucketSeconds <= 0) return candles;
  const grouped = new Map<number, MarketCandle>();

  for (const candle of candles) {
    if (!isValidCandle(candle)) continue;
    const bucket = Math.floor(candle.time / bucketSeconds) * bucketSeconds;
    const existing = grouped.get(bucket);
    if (existing) {
      existing.high = Math.max(existing.high, candle.high);
      existing.low = Math.min(existing.low, candle.low);
      existing.close = candle.close;
      existing.volume += candle.volume;
    } else {
      grouped.set(bucket, { ...candle, time: bucket });
    }
  }

  return [...grouped.values()].sort((left, right) => left.time - right.time);
}

export const CRYPTO_PAIRS = [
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
] as const;

export const FOREX_PAIRS = [
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'AUDUSD',
  'USDCAD',
  'USDCHF',
  'NZDUSD',
  'GBPEUR',
] as const;

export const METAL_PAIRS = ['XAUUSD', 'XAGUSD'] as const;
export const FINNHUB_PAIRS = new Set<string>([...FOREX_PAIRS, ...METAL_PAIRS]);
export const ALL_PAIRS: readonly string[] = [...CRYPTO_PAIRS, ...FOREX_PAIRS, ...METAL_PAIRS];

export const DEFAULT_BAR_SPACING = 7;
export const NORMAL_VISIBLE_BARS = 100;
export const INITIAL_CRYPTO_CANDLES = 1000;
export const INITIAL_FINNHUB_CANDLES = 500;
export const HISTORY_PAGE_SIZE_CRYPTO = 1000;
export const HISTORY_PAGE_SIZE_FINNHUB = 500;
export const HISTORY_PREFETCH_THRESHOLD = 25;
export const MAX_DATE_JUMP_CHUNKS = 20;

export const MAX_DRAWINGS = 200;
export const MAX_BRUSH_POINTS = 500;
export const MAX_TEXT_LENGTH = 80;
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
export const SAFE_EMOJIS = ['🎯', '🔥', '✅', '❌', '⚠️', '📈', '📉', '💡'] as const;

export type DrawingTool =
  | 'cursor'
  | 'trendline'
  | 'ray'
  | 'fibonacci'
  | 'horizontal'
  | 'vertical'
  | 'rectangle'
  | 'longPosition'
  | 'shortPosition'
  | 'brush'
  | 'text'
  | 'emoji'
  | 'measure'
  | 'zoom';

export type PersistentDrawingTool = Exclude<DrawingTool, 'cursor' | 'zoom'>;

export interface MarketCandle {
  provider: 'binance' | 'finnhub';
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ChartPoint {
  time: number;
  price: number;
}

export interface ChartDrawing {
  id: number;
  tool: PersistentDrawingTool;
  start: ChartPoint;
  end: ChartPoint;
  points?: ChartPoint[];
  text?: string;
}

export function isValidSymbol(symbol: string): boolean {
  return /^[A-Z0-9]{5,20}$/.test(symbol);
}

export function sanitizeAnnotationText(raw: string): string {
  // Remove ASCII control characters (keeping printable UTF-8 text) and clamp length.
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

export function isValidCandle(candle: MarketCandle): boolean {
  return (
    Number.isFinite(candle.time)
    && Number.isFinite(candle.open)
    && Number.isFinite(candle.high)
    && Number.isFinite(candle.low)
    && Number.isFinite(candle.close)
    && Number.isFinite(candle.volume)
    && candle.time > 0
    && candle.open > 0
    && candle.high > 0
    && candle.low > 0
    && candle.close > 0
    && candle.volume >= 0
  );
}

export function mergeCandles(
  incoming: MarketCandle[],
  existing: MarketCandle[],
): { merged: MarketCandle[]; prependedCount: number } {
  const byTime = new Map<number, MarketCandle>();
  for (const candle of existing) {
    if (isValidCandle(candle)) byTime.set(candle.time, candle);
  }
  const previousEarliest = existing.length > 0 ? existing[0].time : Infinity;
  let prependedCount = 0;

  for (const candle of incoming) {
    if (!isValidCandle(candle)) continue;
    if (!byTime.has(candle.time)) {
      byTime.set(candle.time, candle);
      if (candle.time < previousEarliest) prependedCount += 1;
    }
  }

  const merged = [...byTime.values()].sort((left, right) => left.time - right.time);
  return { merged, prependedCount };
}

export function getPriceScaleMargins(candleCount: number): { top: number; bottom: number } {
  if (candleCount <= 1) return { top: 0.38, bottom: 0.38 };
  if (candleCount <= 5) return { top: 0.28, bottom: 0.30 };
  if (candleCount <= 15) return { top: 0.18, bottom: 0.24 };
  return { top: 0.08, bottom: 0.18 };
}

export function findNearestCandle(candles: MarketCandle[], targetTime: number): MarketCandle | null {
  if (candles.length === 0) return null;
  let low = 0;
  let high = candles.length - 1;

  while (low < high) {
    const mid = (low + high) >> 1;
    if (candles[mid].time < targetTime) low = mid + 1;
    else high = mid;
  }

  const candidate = candles[low];
  if (low === 0) return candidate;
  const previous = candles[low - 1];
  return Math.abs(previous.time - targetTime) <= Math.abs(candidate.time - targetTime)
    ? previous
    : candidate;
}

export function snapPointToCandle(point: ChartPoint, candles: MarketCandle[]): ChartPoint {
  const nearest = findNearestCandle(candles, point.time);
  if (!nearest) return point;

  const candidates = [nearest.open, nearest.high, nearest.low, nearest.close];
  let bestPrice = candidates[0];
  let bestDiff = Math.abs(point.price - bestPrice);
  for (let i = 1; i < candidates.length; i += 1) {
    const diff = Math.abs(point.price - candidates[i]);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestPrice = candidates[i];
    }
  }

  return { time: nearest.time, price: bestPrice };
}

export function formatMarketPrice(symbol: string, value: number): string {
  const decimals = FINNHUB_PAIRS.has(symbol) ? 4 : 2;
  return value.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: Math.max(decimals, 6),
  });
}

export function formatDurationSeconds(seconds: number): string {
  const abs = Math.max(0, Math.round(Math.abs(seconds)));
  if (abs < 3600) return `${Math.max(1, Math.round(abs / 60))}m`;
  if (abs < 86_400) {
    const hours = Math.floor(abs / 3600);
    const mins = Math.floor((abs % 3600) / 60);
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  const days = Math.floor(abs / 86_400);
  const hours = Math.floor((abs % 86_400) / 3600);
  return hours > 0 ? `${days}j ${hours}h` : `${days}j`;
}

export function formatSignedPrice(delta: number, symbol: string): string {
  const decimals = FINNHUB_PAIRS.has(symbol) ? 4 : 2;
  const sign = delta >= 0 ? '+' : '';
  return `${sign}${delta.toFixed(decimals)}`;
}

export function getRangeStartTimestamp(range: string, endTime: number): number | null {
  switch (range) {
    case '1D':
      return endTime - 86_400;
    case '5D':
      return endTime - 5 * 86_400;
    case '1M':
      return endTime - 30 * 86_400;
    case '3M':
      return endTime - 90 * 86_400;
    case '6M':
      return endTime - 180 * 86_400;
    case 'YTD': {
      const year = new Date(endTime * 1000).getUTCFullYear();
      return Math.floor(Date.UTC(year, 0, 1) / 1000);
    }
    case '1Y':
      return endTime - 365 * 86_400;
    case '5Y':
      return endTime - 5 * 365 * 86_400;
    case 'Tout':
      return null;
    default:
      return null;
  }
}
