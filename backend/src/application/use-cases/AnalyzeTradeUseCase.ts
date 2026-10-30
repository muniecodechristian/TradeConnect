import { AnalyzeTradeCommand, AnalyzeTradeInputPort } from '../ports/input/AnalyzeTradeInputPort';
import { AiCoachingPort } from '../ports/output/AiCoachingPort';
import { TradeRepositoryPort } from '../ports/output/TradeRepositoryPort';
import { UserRepositoryPort } from '../ports/output/UserRepositoryPort';
import { TradeNotFoundError } from '../../domain/exceptions/TradeNotFoundError';
import { InsufficientCreditsError } from '../../domain/exceptions/InsufficientCreditsError';
import { AiAnalysis } from '../../domain/value-objects/AiAnalysis';

export class AnalyzeTradeUseCase implements AnalyzeTradeInputPort {
  constructor(
    private readonly tradeRepository: TradeRepositoryPort,
    private readonly userRepository: UserRepositoryPort,
    private readonly aiCoachingPort: AiCoachingPort,
  ) {}

  public async execute(command: AnalyzeTradeCommand): Promise<AiAnalysis> {
    const { tradeId, userId } = command;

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
    const analysis = await this.aiCoachingPort.analyzeTrade(trade, user);

    // 5. ATOMIC CREDIT CONSUMPTION
    await this.userRepository.decrementCredits(userId, 1);

    // 6. PERMANENT CACHE IN DATABASE
    await this.tradeRepository.saveAiAnalysis(tradeId, analysis);

    return analysis;
  }
}
