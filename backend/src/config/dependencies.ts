import { MongoUserRepository } from '../repositories/MongoUserRepository';
import { MongoTradeRepository } from '../repositories/MongoTradeRepository';
import { GeminiAiProvider } from '../providers/ai/geminiAi.provider';
import { MacroDataProvider } from '../providers/external-apis/macroData.provider';
import { AnalyzeTradeService } from '../services/analyzeTrade.service';
import { RecordTradeService } from '../services/recordTrade.service';
import { RecordMetaTraderTradeService } from '../services/recordMetaTraderTrade.service';
import { GetMacroDataService } from '../services/getMacroData.service';
import { TradeAssistantService } from '../services/tradeAssistant.service';
import { GetMarketCandlesService } from '../services/getMarketCandles.service';
import { BinanceMarketDataAdapter } from '../providers/external-apis/BinanceMarketDataAdapter';
import {
  FinnhubMarketDataAdapter,
  MarketDataProviderRouter,
} from '../providers/external-apis/FinnhubMarketDataAdapter';
import { MongoCandleRepository } from '../repositories/MongoCandleRepository';
import { MarketController } from '../controllers/MarketController';
import { rabbitMQEventBus } from '../messaging/RabbitMQEventBus';
import { redisCacheService } from '../services/cache/RedisCacheService';
import { PortfolioService } from '../services/portfolio.service';

// Shared backend dependencies
export const userRepository = new MongoUserRepository();
export const portfolioService = new PortfolioService(userRepository);
export const tradeRepository = new MongoTradeRepository();
export const tradeAssistantService = new TradeAssistantService(tradeRepository);
export const candleRepository = new MongoCandleRepository();
export const binanceMarketDataProvider = new BinanceMarketDataAdapter();
export const finnhubMarketDataProvider = new FinnhubMarketDataAdapter();
export const marketDataProvider = new MarketDataProviderRouter(
  binanceMarketDataProvider,
  finnhubMarketDataProvider,
);
export const getMarketCandlesService = new GetMarketCandlesService(
  candleRepository,
  marketDataProvider,
);
export const marketController = new MarketController(getMarketCandlesService);
export const aiCoachingProvider = new GeminiAiProvider();
export const macroProvider = new MacroDataProvider();
export const eventBus = rabbitMQEventBus;
export const cacheService = redisCacheService;

export const analyzeTradeService = new AnalyzeTradeService(
  tradeRepository,
  userRepository,
  aiCoachingProvider,
);

export const recordTradeService = new RecordTradeService(tradeRepository, eventBus);

export const recordMetaTraderTradeService = new RecordMetaTraderTradeService(tradeRepository, eventBus);

export const getMacroDataService = new GetMacroDataService(macroProvider);
