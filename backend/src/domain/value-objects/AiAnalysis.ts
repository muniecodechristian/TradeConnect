export interface AiAnalysisProps {
  summary: string;
  psychologicalInsight: string;
  patternDetected?: string;
  recommendation: string;
  setup?: string;
  confidence?: number;
  riskRewardRatio?: number;
  analyzedAt?: Date;
}

export class AiAnalysis {
  private readonly _summary: string;
  private readonly _psychologicalInsight: string;
  private readonly _patternDetected: string;
  private readonly _recommendation: string;
  private readonly _setup?: string;
  private readonly _confidence?: number;
  private readonly _riskRewardRatio?: number;
  private readonly _analyzedAt: Date;

  constructor(props: AiAnalysisProps) {
    if (!props.summary || !props.psychologicalInsight) {
      throw new Error('AI analysis summary and psychological insight are required.');
    }
    this._summary = props.summary;
    this._psychologicalInsight = props.psychologicalInsight;
    this._patternDetected = props.patternDetected || 'Non spécifié';
    this._recommendation = props.recommendation || 'Continuez à journaliser avec discipline.';
    this._setup = props.setup;
    this._confidence = typeof props.confidence === 'number' ? Math.min(1, Math.max(0, props.confidence)) : 0.85;
    this._riskRewardRatio = props.riskRewardRatio;
    this._analyzedAt = props.analyzedAt || new Date();
  }

  public get summary(): string {
    return this._summary;
  }

  public get psychologicalInsight(): string {
    return this._psychologicalInsight;
  }

  public get patternDetected(): string {
    return this._patternDetected;
  }

  public get recommendation(): string {
    return this._recommendation;
  }

  public get setup(): string | undefined {
    return this._setup;
  }

  public get confidence(): number | undefined {
    return this._confidence;
  }

  public get riskRewardRatio(): number | undefined {
    return this._riskRewardRatio;
  }

  public get analyzedAt(): Date {
    return this._analyzedAt;
  }

  public toJSON() {
    return {
      summary: this._summary,
      psychologicalInsight: this._psychologicalInsight,
      patternDetected: this._patternDetected,
      recommendation: this._recommendation,
      setup: this._setup,
      confidence: this._confidence,
      riskRewardRatio: this._riskRewardRatio,
      analyzedAt: this._analyzedAt,
    };
  }
}
