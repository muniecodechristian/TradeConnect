import { MongoUserRepository } from '../infrastructure/adapters/persistence/MongoUserRepository';
import { MongoTradeRepository } from '../infrastructure/adapters/persistence/MongoTradeRepository';
import { GeminiAiAdapter } from '../infrastructure/adapters/ai/GeminiAiAdapter';
import { MacroAdapter } from '../infrastructure/adapters/external-apis/MacroAdapter';
import { AnalyzeTradeUseCase } from '../application/use-cases/AnalyzeTradeUseCase';
import { RecordTradeUseCase } from '../application/use-cases/RecordTradeUseCase';
import { RecordMetaTraderTradeUseCase } from '../application/use-cases/RecordMetaTraderTradeUseCase';
import { GetMacroDataUseCase } from '../application/use-cases/GetMacroDataUseCase';
import { TradeAssistantService } from '../application/services/TradeAssistantService';
import { GetMarketCandlesUseCase } from '../application/use-cases/GetMarketCandlesUseCase';
import { BinanceMarketDataAdapter } from '../infrastructure/adapters/external-apis/BinanceMarketDataAdapter';
import {
  FinnhubMarketDataAdapter,
  MarketDataProviderRouter,
} from '../infrastructure/adapters/external-apis/FinnhubMarketDataAdapter';
import { MongoCandleRepository } from '../infrastructure/adapters/persistence/MongoCandleRepository';
import { MarketController } from '../infrastructure/web/controllers/MarketController';
import { rabbitMQEventBus } from '../infrastructure/messaging/RabbitMQEventBus';
import { redisCacheService } from '../infrastructure/redis/RedisCacheService';

// Repositories & Adapters
export const userRepository = new MongoUserRepository();
export const tradeRepository = new MongoTradeRepository();
export const tradeAssistantService = new TradeAssistantService(tradeRepository);
export const candleRepository = new MongoCandleRepository();
export const binanceMarketDataProvider = new BinanceMarketDataAdapter();
export const finnhubMarketDataProvider = new FinnhubMarketDataAdapter();
export const marketDataProvider = new MarketDataProviderRouter(
  binanceMarketDataProvider,
  finnhubMarketDataProvider,
);
export const getMarketCandlesUseCase = new GetMarketCandlesUseCase(
  candleRepository,
  marketDataProvider,
);
export const marketController = new MarketController(getMarketCandlesUseCase);
export const aiCoachingAdapter = new GeminiAiAdapter();
export const macroAdapter = new MacroAdapter();
export const eventBus = rabbitMQEventBus;
export const cacheService = redisCacheService;

// Use Cases
export const analyzeTradeUseCase = new AnalyzeTradeUseCase(
  tradeRepository,
  userRepository,
  aiCoachingAdapter,
);

export const recordTradeUseCase = new RecordTradeUseCase(tradeRepository, eventBus);

export const recordMetaTraderTradeUseCase = new RecordMetaTraderTradeUseCase(tradeRepository, eventBus);

export const getMacroDataUseCase = new GetMacroDataUseCase(macroAdapter);
