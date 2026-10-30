import { MacroRatesData } from '../../../application/ports/output/MacroPort';
import { MacroCacheModel } from '../../../models/MacroCache';

export class FredMacroAdapter {
  private readonly apiKey?: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.FRED_API_KEY;
  }

  public async fetchRates(): Promise<MacroRatesData> {
    const cacheKey = 'macro_rates_fred';

    // 1. Check TTL cache in MongoDB
    try {
      const cached = await MacroCacheModel.findOne({ cacheKey });
      if (cached && cached.data) {
        return cached.data as MacroRatesData;
      }
    } catch (e) {
      // ignore cache read error and proceed
    }

    let fedFundsRate = 5.33;
    let us10yYield = 4.28;
    let us02yYield = 4.15;
    let cpiInflation = 3.1;

    if (this.apiKey) {
      try {
        // FRED API endpoint: https://api.stlouisfed.org/fred/series/observations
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
      } catch (err) {
        console.warn('Failed to fetch from FRED API, using benchmark rates:', err);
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

    // Save in cache (TTL 24 hours handled by MongoDB index)
    try {
      await MacroCacheModel.findOneAndUpdate(
        { cacheKey },
        { data: ratesData, createdAt: new Date() },
        { upsert: true, new: true },
      );
    } catch (e) {
      // ignore cache write error
    }

    return ratesData;
  }
}
