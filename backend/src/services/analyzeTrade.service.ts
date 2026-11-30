import { AnalyzeTradeInput } from '../types/analyzeTrade.input';
import { AiCoachingProvider } from '../types/aiCoaching.types';
import { TradeRepository } from '../types/tradeRepository.types';
import { UserRepository } from '../types/userRepository.types';
import { TradeNotFoundError } from '../utils/errors/TradeNotFoundError';
import { InsufficientCreditsError } from '../utils/errors/InsufficientCreditsError';
import { AiAnalysis } from '../models/AiAnalysis';

export class AnalyzeTradeService {
  constructor(
    private readonly tradeRepository: TradeRepository,
    private readonly userRepository: UserRepository,
    private readonly aiCoachingProvider: AiCoachingProvider,
  ) {}

  public async analyze(input: AnalyzeTradeInput): Promise<AiAnalysis> {
    const { tradeId, userId } = input;

    // 1. Fetch trade
    const trade = await this.tradeRepository.findById(tradeId);
    if (!trade) {
      throw new TradeNotFoundError(tradeId);
    }

    if (trade.userId !== userId) {
      throw new Error('Access denied: You can only analyze your own trades.');
    }

    // 2. CACHING OBLIGATOIRE & ZERO GASPILLAGE:
    // If the trade has already been analyzed, return the cached analysis directly!
    // No API call, no credits deducted.
    if (trade.hasAiAnalysis() && trade.aiAnalysis) {
      return trade.aiAnalysis;
    }

    // 3. ATOMIC CREDITS CHECK:
    // User must have > 0 credits before any external AI call.
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found.`);
    }

    if (!user.hasSufficientCredits(1)) {
      throw new InsufficientCreditsError();
    }

    // 4. CALL AI COACHING ENGINE (Google Gemini)
    const analysis = await this.aiCoachingProvider.analyzeTrade(trade, user);

    // 5. ATOMIC CREDIT CONSUMPTION
    await this.userRepository.decrementCredits(userId, 1);

    // 6. PERMANENT CACHE IN DATABASE
    await this.tradeRepository.saveAiAnalysis(tradeId, analysis);

    return analysis;
  }
}
