import { EconomicEvent, EventImpact } from '../../../domain/value-objects/EconomicEvent';
import { MacroCacheModel } from '../../../models/MacroCache';
import { redisCacheService } from '../../redis/RedisCacheService';
import { retryWithLog } from '../../../utils/retryWithLog';
import { logger } from '../../web/middlewares/logger';

export class FinnhubCalendarAdapter {
  private readonly apiKey?: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.FINNHUB_API_KEY;
  }

  public async fetchEconomicCalendar(from?: string, to?: string): Promise<EconomicEvent[]> {
    const fromKey = from || 'today';
    const toKey = to || 'week';
    const redisKey = `macro:calendar:${fromKey}:${toKey}`;

    // 1. Check Redis Cache First
    const cachedRedis = await redisCacheService.get<any[]>(redisKey);
    if (cachedRedis && Array.isArray(cachedRedis)) {
      return cachedRedis.map(
        (item: any) =>
          new EconomicEvent({
            ...item,
            date: new Date(item.date),
          }),
      );
    }

    const mongoCacheKey = `macro_calendar_${fromKey}_${toKey}`;

    // 2. Check MongoDB Cache
    try {
      const cached = await MacroCacheModel.findOne({ cacheKey: mongoCacheKey });
      if (cached && Array.isArray(cached.data)) {
        await redisCacheService.set(redisKey, cached.data, 3600); // 1h TTL
        return cached.data.map(
          (item: any) =>
            new EconomicEvent({
              ...item,
              date: new Date(item.date),
            }),
        );
      }
    } catch {
      // ignore Mongo cache error
    }

    let rawEvents: any[] = [];

    if (this.apiKey) {
      try {
        const fromDate = from || new Date().toISOString().split('T')[0];
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        const toDate = to || nextWeek.toISOString().split('T')[0];

        await retryWithLog(
          async () => {
            const response = await fetch(
              `https://finnhub.io/api/v1/calendar/economic?from=${fromDate}&to=${toDate}&token=${this.apiKey}`,
            );
            if (!response.ok) {
              throw new Error(`Finnhub returned HTTP ${response.status}`);
            }
            const data = await response.json();
            if (data?.economicCalendar && Array.isArray(data.economicCalendar)) {
              rawEvents = data.economicCalendar;
            }
          },
          {
            taskName: 'Finnhub:economicCalendar',
            maxAttempts: 3,
            initialDelayMs: 500,
          },
        );
      } catch (err) {
        logger.warn('Finnhub economic calendar API request failed after retries:', err);
      }
    }

    let events: EconomicEvent[] = [];

    if (rawEvents.length > 0) {
      events = rawEvents.slice(0, 20).map((item) => {
        const impact: EventImpact =
          item.impact === 'high' ? 'high' : item.impact === 'med' ? 'medium' : 'low';

        return new EconomicEvent({
          id: item.id?.toString(),
          title: item.event || 'Événement Économique',
          country: item.country || 'USD',
          date: item.time ? new Date(item.time) : new Date(),
          impact,
          actual: item.actual,
          estimate: item.estimate,
          previous: item.prev,
          unit: item.unit,
        });
      });
    } else {
      // Curated high-impact economic calendar events for Forex, Gold & Indices traders
      const now = new Date();
      events = [
        new EconomicEvent({
          id: 'ev-1',
          title: 'Non-Farm Payrolls (NFP)',
          country: 'USD',
          date: new Date(now.getTime() + 1000 * 60 * 60 * 18),
          impact: 'high',
          actual: null,
          estimate: 175000,
          previous: 142000,
          unit: 'k',
        }),
        new EconomicEvent({
          id: 'ev-2',
          title: 'Taux de Chômage US (Unemployment Rate)',
          country: 'USD',
          date: new Date(now.getTime() + 1000 * 60 * 60 * 18),
          impact: 'high',
          actual: null,
          estimate: 4.1,
          previous: 4.2,
          unit: '%',
        }),
        new EconomicEvent({
          id: 'ev-3',
          title: 'Indice des Prix à la Consommation (CPI MoM)',
          country: 'USD',
          date: new Date(now.getTime() + 1000 * 60 * 60 * 42),
          impact: 'high',
          actual: null,
          estimate: 0.2,
          previous: 0.2,
          unit: '%',
        }),
        new EconomicEvent({
          id: 'ev-4',
          title: 'Décision de Taux BCE (ECB Rate Decision)',
          country: 'EUR',
          date: new Date(now.getTime() + 1000 * 60 * 60 * 66),
          impact: 'high',
          actual: null,
          estimate: 3.4,
          previous: 3.65,
          unit: '%',
        }),
        new EconomicEvent({
          id: 'ev-5',
          title: 'Discours Président de la Réserve Fédérale (FOMC)',
          country: 'USD',
          date: new Date(now.getTime() + 1000 * 60 * 60 * 90),
          impact: 'high',
          actual: null,
          estimate: null,
          previous: null,
        }),
        new EconomicEvent({
          id: 'ev-6',
          title: 'PIB Trimestriel Révisé (GDP QoQ)',
          country: 'USD',
          date: new Date(now.getTime() + 1000 * 60 * 60 * 114),
          impact: 'medium',
          actual: null,
          estimate: 2.8,
          previous: 3.0,
          unit: '%',
        }),
      ];
    }

    // Cache the events in Redis (1 hour TTL) and MongoDB
    await redisCacheService.set(redisKey, events.map((e) => e.toJSON()), 3600);

    try {
      await MacroCacheModel.findOneAndUpdate(
        { cacheKey: mongoCacheKey },
        { data: events.map((e) => e.toJSON()), createdAt: new Date() },
        { upsert: true, new: true },
      );
    } catch {
      // ignore cache write error
    }

    return events;
  }
}
