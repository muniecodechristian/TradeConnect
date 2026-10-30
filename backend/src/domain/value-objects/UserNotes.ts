export type TradingEmotion = 'calm' | 'fomo' | 'revenge' | 'greed' | 'fear' | 'anxious' | 'confident';

export interface UserNotesProps {
  emotion?: TradingEmotion | null;
  followedPlan?: boolean | null;
  notes?: string;
  setup?: string;
  timeframe?: string;
}

export class UserNotes {
  private readonly _emotion: TradingEmotion | null;
  private readonly _followedPlan: boolean | null;
  private readonly _notes: string;
  private readonly _setup: string;
  private readonly _timeframe: string;

  constructor(props: UserNotesProps = {}) {
    this._emotion = props.emotion ?? null;
    this._followedPlan = props.followedPlan ?? null;
    this._notes = (props.notes ?? '').trim();
    this._setup = (props.setup ?? '').trim();
    this._timeframe = (props.timeframe ?? '').trim();
  }

  public get emotion(): TradingEmotion | null {
    return this._emotion;
  }

  public get followedPlan(): boolean | null {
    return this._followedPlan;
  }

  public get notes(): string {
    return this._notes;
  }

  public get setup(): string {
    return this._setup;
  }

  public get timeframe(): string {
    return this._timeframe;
  }

  public toJSON() {
    return {
      emotion: this._emotion,
      followedPlan: this._followedPlan,
      notes: this._notes,
      setup: this._setup,
      timeframe: this._timeframe,
    };
  }
}
