import { EconomicEvent } from '../../../domain/value-objects/EconomicEvent';

export interface MacroRatesData {
  fedFundsRate: number;
  us10yYield: number;
  us02yYield: number;
  yieldCurveInversion: boolean;
  cpiInflation?: number;
  lastUpdated: Date;
}

export interface MacroPort {
  getRates(): Promise<MacroRatesData>;
  getCalendar(from?: string, to?: string): Promise<EconomicEvent[]>;
}
