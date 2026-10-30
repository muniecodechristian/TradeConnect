import { MacroPort, MacroRatesData } from '../ports/output/MacroPort';
import { EconomicEvent } from '../../domain/value-objects/EconomicEvent';

export interface MacroDataResult {
  rates: MacroRatesData;
  calendar: ReturnType<EconomicEvent['toJSON']>[];
}

export class GetMacroDataUseCase {
  constructor(private readonly macroPort: MacroPort) {}

  public async execute(from?: string, to?: string): Promise<MacroDataResult> {
    const [rates, calendarEvents] = await Promise.all([
      this.macroPort.getRates(),
      this.macroPort.getCalendar(from, to),
    ]);

    return {
      rates,
      calendar: calendarEvents.map((event) => event.toJSON()),
    };
  }
}
