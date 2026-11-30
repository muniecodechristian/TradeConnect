import { MacroProvider, MacroRatesData } from '../types/macro.types';
import { EconomicEvent } from '../models/EconomicEvent';

export interface MacroDataResult {
  rates: MacroRatesData;
  calendar: ReturnType<EconomicEvent['toJSON']>[];
}

export class GetMacroDataService {
  constructor(private readonly macroProvider: MacroProvider) {}

  public async getData(from?: string, to?: string): Promise<MacroDataResult> {
    const [rates, calendarEvents] = await Promise.all([
      this.macroProvider.getRates(),
      this.macroProvider.getCalendar(from, to),
    ]);

    return {
      rates,
      calendar: calendarEvents.map((event) => event.toJSON()),
    };
  }
}
