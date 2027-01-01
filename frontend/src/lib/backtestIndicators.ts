import type { MarketCandle } from './backtestChartHelpers';

export type IndicatorId =
  | 'ema20'
  | 'ema50'
  | 'ema200'
  | 'sma20'
  | 'bb20'
  | 'vwap';

export interface IndicatorDefinition {
  id: IndicatorId;
  name: string;
  shortLabel: string;
  category: 'Tendance' | 'Volatilité' | 'Volume';
  description: string;
  color: string;
}

export const INDICATOR_DEFINITIONS: readonly IndicatorDefinition[] = [
  {
    id: 'ema20',
    name: 'Moyenne mobile exponentielle (20)',
    shortLabel: 'EMA 20',
    category: 'Tendance',
    description: 'Suit la dynamique court terme avec plus de poids sur les dernières bougies.',
    color: '#2962ff',
  },
  {
    id: 'ema50',
    name: 'Moyenne mobile exponentielle (50)',
    shortLabel: 'EMA 50',
    category: 'Tendance',
    description: 'Référence institutionnelle pour la tendance intermédiaire.',
    color: '#f59e0b',
  },
  {
    id: 'ema200',
    name: 'Moyenne mobile exponentielle (200)',
    shortLabel: 'EMA 200',
    category: 'Tendance',
    description: 'Frontière clé entre biais haussier et baissier long terme.',
    color: '#a855f7',
  },
  {
    id: 'sma20',
    name: 'Moyenne mobile simple (20)',
    shortLabel: 'SMA 20',
    category: 'Tendance',
    description: 'Moyenne arithmétique des 20 dernières clôtures.',
    color: '#06b6d4',
  },
  {
    id: 'bb20',
    name: 'Bandes de Bollinger (20, 2)',
    shortLabel: 'BB 20',
    category: 'Volatilité',
    description: 'Enveloppe de volatilité à ±2 écarts-types autour de la SMA 20.',
    color: '#6366f1',
  },
  {
    id: 'vwap',
    name: 'VWAP (Prix moyen pondéré par le volume)',
    shortLabel: 'VWAP',
    category: 'Volume',
    description: 'Prix moyen de référence pondéré par le volume échangé.',
    color: '#ec4899',
  },
] as const;

export interface IndicatorPoint {
  time: number;
  value: number;
}

export function computeSMA(candles: MarketCandle[], period: number): IndicatorPoint[] {
  if (candles.length < period || period <= 0) return [];
  const result: IndicatorPoint[] = [];
  let sum = 0;

  for (let i = 0; i < candles.length; i += 1) {
    sum += candles[i].close;
    if (i >= period) sum -= candles[i - period].close;
    if (i >= period - 1) {
      const value = sum / period;
      if (Number.isFinite(value)) result.push({ time: candles[i].time, value });
    }
  }
  return result;
}

export function computeEMA(candles: MarketCandle[], period: number): IndicatorPoint[] {
  if (candles.length < period || period <= 0) return [];
  const result: IndicatorPoint[] = [];
  const k = 2 / (period + 1);

  let seedSum = 0;
  for (let i = 0; i < period; i += 1) seedSum += candles[i].close;
  let ema = seedSum / period;
  if (Number.isFinite(ema)) result.push({ time: candles[period - 1].time, value: ema });

  for (let i = period; i < candles.length; i += 1) {
    ema = candles[i].close * k + ema * (1 - k);
    if (Number.isFinite(ema)) result.push({ time: candles[i].time, value: ema });
  }
  return result;
}

export function computeBollingerBands(
  candles: MarketCandle[],
  period = 20,
  multiplier = 2,
): { upper: IndicatorPoint[]; middle: IndicatorPoint[]; lower: IndicatorPoint[] } {
  const upper: IndicatorPoint[] = [];
  const middle: IndicatorPoint[] = [];
  const lower: IndicatorPoint[] = [];
  if (candles.length < period || period <= 0) return { upper, middle, lower };

  for (let i = period - 1; i < candles.length; i += 1) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j += 1) sum += candles[j].close;
    const mean = sum / period;

    let varianceSum = 0;
    for (let j = i - period + 1; j <= i; j += 1) {
      const diff = candles[j].close - mean;
      varianceSum += diff * diff;
    }
    const stdDev = Math.sqrt(varianceSum / period);
    const time = candles[i].time;
    if (Number.isFinite(mean) && Number.isFinite(stdDev)) {
      middle.push({ time, value: mean });
      upper.push({ time, value: mean + multiplier * stdDev });
      lower.push({ time, value: mean - multiplier * stdDev });
    }
  }
  return { upper, middle, lower };
}

export function computeVWAP(candles: MarketCandle[]): IndicatorPoint[] {
  if (candles.length === 0) return [];
  const result: IndicatorPoint[] = [];
  let cumulativeTPV = 0;
  let cumulativeVol = 0;
  let currentDay = -1;

  for (const candle of candles) {
    const day = Math.floor(candle.time / 86_400);
    if (day !== currentDay) {
      currentDay = day;
      cumulativeTPV = 0;
      cumulativeVol = 0;
    }
    const typicalPrice = (candle.high + candle.low + candle.close) / 3;
    const vol = Math.max(0, candle.volume);
    cumulativeTPV += typicalPrice * vol;
    cumulativeVol += vol;
    const value = cumulativeVol > 0 ? cumulativeTPV / cumulativeVol : typicalPrice;
    if (Number.isFinite(value)) result.push({ time: candle.time, value });
  }
  return result;
}
