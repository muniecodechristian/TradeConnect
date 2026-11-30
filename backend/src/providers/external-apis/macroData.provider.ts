import { MacroProvider, MacroRatesData } from '../../types/macro.types';
import { EconomicEvent } from '../../models/EconomicEvent';
import { FredMacroAdapter } from './FredMacroAdapter';
import { FinnhubCalendarAdapter } from './FinnhubCalendarAdapter';

export class MacroDataProvider implements MacroProvider {
  private readonly fredAdapter: FredMacroAdapter;
  private readonly finnhubAdapter: FinnhubCalendarAdapter;

  constructor() {
    this.fredAdapter = new FredMacroAdapter();
    this.finnhubAdapter = new FinnhubCalendarAdapter();
  }

  public async getRates(): Promise<MacroRatesData> {
    return await this.fredAdapter.fetchRates();
  }

  public async getCalendar(from?: string, to?: string): Promise<EconomicEvent[]> {
    return await this.finnhubAdapter.fetchEconomicCalendar(from, to);
  }
}
