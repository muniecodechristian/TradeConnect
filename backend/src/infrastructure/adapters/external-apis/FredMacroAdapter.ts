import { MacroRatesData } from '../../../application/ports/output/MacroPort';
import { MacroCacheModel } from '../../../models/MacroCache';
import { redisCacheService } from '../../redis/RedisCacheService';
import { retryWithLog } from '../../../utils/retryWithLog';
import { logger } from '../../web/middlewares/logger';

export class FredMacroAdapter {
  private readonly apiKey?: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.FRED_API_KEY;
  }

  public async fetchRates(): Promise<MacroRatesData> {
    const cacheKey = 'macro:rates:fred';

    // 1. Check Redis Cache First (Primary L1 Cache)
    const cachedRates = await redisCacheService.get<MacroRatesData>(cacheKey);
    if (cachedRates) {
      return cachedRates;
    }

    // 2. Check TTL cache in MongoDB (Secondary L2 Cache)
    try {
      const cached = await MacroCacheModel.findOne({ cacheKey: 'macro_rates_fred' });
      if (cached && cached.data) {
        const rates = cached.data as MacroRatesData;
        // Populate Redis cache
        await redisCacheService.set(cacheKey, rates, 86400);
        return rates;
      }
    } catch {
      // ignore cache read error and proceed
    }

    let fedFundsRate = 5.33;
    let us10yYield = 4.28;
    let us02yYield = 4.15;
    const cpiInflation = 3.1;

    if (this.apiKey) {
      try {
        await retryWithLog(
          async () => {
            const [fedRes, y10Res, y02Res] = await Promise.allSettled([
              fetch(`https://api.stlouisfed.org/fred/series/observations?series_id=FEDFUNDS&api_key=${this.apiKey}&file_type=json&sort_order=desc&limit=1`).then(r => r.json()),
              fetch(`https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&api_key=${this.apiKey}&file_type=json&sort_order=desc&limit=1`).then(r => r.json()),
              fetch(`https://api.stlouisfed.org/fred/series/observations?series_id=DGS2&api_key=${this.apiKey}&file_type=json&sort_order=desc&limit=1`).then(r => r.json()),
            ]);

            if (fedRes.status === 'fulfilled' && fedRes.value?.observations?.[0]?.value) {
              const val = parseFloat(fedRes.value.observations[0].value);
              if (!isNaN(val)) fedFundsRate = val;
            }
            if (y10Res.status === 'fulfilled' && y10Res.value?.observations?.[0]?.value) {
              const val = parseFloat(y10Res.value.observations[0].value);
              if (!isNaN(val)) us10yYield = val;
            }
            if (y02Res.status === 'fulfilled' && y02Res.value?.observations?.[0]?.value) {
              const val = parseFloat(y02Res.value.observations[0].value);
              if (!isNaN(val)) us02yYield = val;
            }
          },
          {
            taskName: 'FRED:fetchObservations',
            maxAttempts: 3,
            initialDelayMs: 500,
          },
        );
      } catch (err) {
        logger.warn('Failed to fetch from FRED API after retries, using benchmark rates:', err);
      }
    }

    const ratesData: MacroRatesData = {
      fedFundsRate,
      us10yYield,
      us02yYield,
      yieldCurveInversion: us02yYield > us10yYield,
      cpiInflation,
      lastUpdated: new Date(),
    };

    // Save in Redis (24 hours TTL) and MongoDB
    await redisCacheService.set(cacheKey, ratesData, 86400);

    try {
      await MacroCacheModel.findOneAndUpdate(
        { cacheKey: 'macro_rates_fred' },
        { data: ratesData, createdAt: new Date() },
        { upsert: true, new: true },
      );
    } catch {
      // ignore Mongo cache write error
    }

    return ratesData;
  }
}
