import { MongoUserRepository } from '../infrastructure/adapters/persistence/MongoUserRepository';
import { MongoTradeRepository } from '../infrastructure/adapters/persistence/MongoTradeRepository';
import { GeminiAiAdapter } from '../infrastructure/adapters/ai/GeminiAiAdapter';
import { MacroAdapter } from '../infrastructure/adapters/external-apis/MacroAdapter';
import { AnalyzeTradeUseCase } from '../application/use-cases/AnalyzeTradeUseCase';
import { RecordTradeUseCase } from '../application/use-cases/RecordTradeUseCase';
import { RecordMetaTraderTradeUseCase } from '../application/use-cases/RecordMetaTraderTradeUseCase';
import { GetMacroDataUseCase } from '../application/use-cases/GetMacroDataUseCase';

// Repositories & Adapters
export const userRepository = new MongoUserRepository();
export const tradeRepository = new MongoTradeRepository();
export const aiCoachingAdapter = new GeminiAiAdapter();
export const macroAdapter = new MacroAdapter();

// Use Cases
export const analyzeTradeUseCase = new AnalyzeTradeUseCase(
  tradeRepository,
  userRepository,
  aiCoachingAdapter,
);

export const recordTradeUseCase = new RecordTradeUseCase(tradeRepository);

export const recordMetaTraderTradeUseCase = new RecordMetaTraderTradeUseCase(tradeRepository);

export const getMacroDataUseCase = new GetMacroDataUseCase(macroAdapter);
