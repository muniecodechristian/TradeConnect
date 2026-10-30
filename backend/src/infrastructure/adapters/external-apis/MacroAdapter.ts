import { MacroPort, MacroRatesData } from '../../../application/ports/output/MacroPort';
import { EconomicEvent } from '../../../domain/value-objects/EconomicEvent';
import { FredMacroAdapter } from './FredMacroAdapter';
import { FinnhubCalendarAdapter } from './FinnhubCalendarAdapter';

export class MacroAdapter implements MacroPort {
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
