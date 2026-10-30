import { AiAnalysis } from '../../../domain/value-objects/AiAnalysis';

export interface AnalyzeTradeCommand {
  tradeId: string;
  userId: string;
}

export interface AnalyzeTradeInputPort {
  execute(command: AnalyzeTradeCommand): Promise<AiAnalysis>;
}
