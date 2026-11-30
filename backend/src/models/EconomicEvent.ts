export type EventImpact = 'low' | 'medium' | 'high';

export interface EconomicEventProps {
  id?: string;
  title: string;
  country: string;
  date: Date;
  impact: EventImpact;
  actual?: number | string | null;
  estimate?: number | string | null;
  previous?: number | string | null;
  unit?: string;
}

export class EconomicEvent {
  private readonly _id?: string;
  private readonly _title: string;
  private readonly _country: string;
  private readonly _date: Date;
  private readonly _impact: EventImpact;
  private readonly _actual: number | string | null;
  private readonly _estimate: number | string | null;
  private readonly _previous: number | string | null;
  private readonly _unit?: string;

  constructor(props: EconomicEventProps) {
    this._id = props.id;
    this._title = props.title;
    this._country = props.country.toUpperCase();
    this._date = props.date;
    this._impact = props.impact;
    this._actual = props.actual ?? null;
    this._estimate = props.estimate ?? null;
    this._previous = props.previous ?? null;
    this._unit = props.unit;
  }

  public get id(): string | undefined {
    return this._id;
  }

  public get title(): string {
    return this._title;
  }

  public get country(): string {
    return this._country;
  }

  public get date(): Date {
    return this._date;
  }

  public get impact(): EventImpact {
    return this._impact;
  }

  public get actual(): number | string | null {
    return this._actual;
  }

  public get estimate(): number | string | null {
    return this._estimate;
  }

  public get previous(): number | string | null {
    return this._previous;
  }

  public get unit(): string | undefined {
    return this._unit;
  }

  public toJSON() {
    return {
      id: this._id,
      title: this._title,
      country: this._country,
      date: this._date,
      impact: this._impact,
      actual: this._actual,
      estimate: this._estimate,
      previous: this._previous,
      unit: this._unit,
    };
  }
}
