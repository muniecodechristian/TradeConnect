import { GoogleGenAI } from '@google/genai';
import { AiCoachingPort } from '../../../application/ports/output/AiCoachingPort';
import { TradeAggregate } from '../../../domain/aggregates/TradeAggregate';
import { UserAggregate } from '../../../domain/aggregates/UserAggregate';
import { AiAnalysis } from '../../../domain/value-objects/AiAnalysis';
import { env } from '../../../config/env';
import { retryWithLog } from '../../../utils/retryWithLog';
import { logger } from '../../web/middlewares/logger';

export class GeminiAiAdapter implements AiCoachingPort {
  private aiClient?: GoogleGenAI;

  constructor() {
    if (env.geminiApiKey) {
      this.aiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
    }
  }

  public async analyzeTrade(trade: TradeAggregate, user: UserAggregate): Promise<AiAnalysis> {
    const tradeData = {
      symbol: trade.symbol,
      side: trade.side,
      entryPrice: trade.entryPrice,
      exitPrice: trade.exitPrice,
      quantity: trade.quantity,
      profit: trade.netPnL.profit,
      commission: trade.netPnL.commission,
      swap: trade.netPnL.swap,
      netPnL: trade.netPnL.value,
      emotion: trade.userNotes.emotion || 'Non spécifié',
      followedPlan: trade.userNotes.followedPlan !== null ? (trade.userNotes.followedPlan ? 'Oui' : 'Non') : 'Non spécifié',
      notes: trade.userNotes.notes || 'Aucune note',
      setup: trade.userNotes.setup || 'Non spécifié',
      timeframe: trade.userNotes.timeframe || 'Intraday',
      durationMinutes: trade.closedAt ? Math.round((trade.closedAt.getTime() - trade.openedAt.getTime()) / 60000) : 'En cours',
      traderName: user.displayName,
    };

    const systemPrompt = `Tu es le coach d'élite et mentor psychologique de TradeConnect.
Tu es expert en trading institutionnel, Smart Money Concepts (SMC), Inner Circle Trader (ICT) et Price Action (Order Blocks, Fair Value Gaps, Liquidity sweeps, Killzones).
Tu analyses les trades en croisant rigoureusement la performance financière (Net PnL = profit + commission + swap) et la psychologie du trader (FOMO, Revenge Trading, Greed, Peur, Respect du plan).

Réponds OBLIGATOIREMENT sous format JSON strict avec les clés suivantes :
{
  "summary": "Résumé concis et percutant de la performance financière et technique du trade (2-3 phrases)",
  "psychologicalInsight": "Analyse psychologique poussée : impact de l'émotion ressentie sur la prise de décision, discipline mentale, biais cognitifs détectés",
  "patternDetected": "Nom du pattern ou du comportement clé (ex: 'FOMO Entry on Premium', 'Revenge Trading après perte', 'A+ Setup SMC respecté', 'Sortie prématurée par anxiété')",
  "recommendation": "Conseil d'action concret pour le prochain trade (règles de risk management ou ancrage émotionnel)",
  "confidence": 0.92,
  "setup": "${tradeData.setup || 'SMC Liquidity Run'}",
  "riskRewardRatio": 2.5
}`;

    const userPrompt = `Voici les données du trade à analyser pour le trader ${tradeData.traderName} :
${JSON.stringify(tradeData, null, 2)}

Produis ton diagnostic de coach psychologique en JSON.`;

    if (this.aiClient) {
      try {
        const parsed = await retryWithLog(
          async () => {
            const response = await this.aiClient!.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: `${systemPrompt}\n\n${userPrompt}`,
              config: {
                responseMimeType: 'application/json',
              },
            });

            const rawText = response.text || '';
            const cleanedJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(cleanedJson);
          },
          {
            taskName: `Gemini:AnalyzeTrade:${trade.id}`,
            maxAttempts: 3,
            initialDelayMs: 1000,
            maxDelayMs: 5000,
            backoffFactor: 2,
            jitter: true,
            context: { tradeId: trade.id, symbol: trade.symbol },
          },
        );

        return new AiAnalysis({
          summary: parsed.summary,
          psychologicalInsight: parsed.psychologicalInsight,
          patternDetected: parsed.patternDetected,
          recommendation: parsed.recommendation,
          setup: parsed.setup || trade.userNotes.setup,
          confidence: Number(parsed.confidence) || 0.9,
          riskRewardRatio: Number(parsed.riskRewardRatio) || 2.0,
          analyzedAt: new Date(),
        });
      } catch (err: any) {
        logger.error('Gemini API call failed after retries, falling back to heuristic coaching engine:', err?.message || err);
      }
    }

    // Heuristic fallback if Gemini API key is missing or errored
    return this.generateHeuristicAnalysis(trade);
  }

  private generateHeuristicAnalysis(trade: TradeAggregate): AiAnalysis {
    const isWin = trade.netPnL.value > 0;
    const emotion = trade.userNotes.emotion;
    const followedPlan = trade.userNotes.followedPlan;

    let pattern = 'Exécution SMC Standard';
    let psychologicalInsight = '';
    let recommendation = '';

    if (emotion === 'fomo') {
      pattern = 'FOMO Chasing / Entrée impulsive';
      psychologicalInsight = `L'émotion de FOMO a dominé ce trade sur ${trade.symbol}. Même en cas de gain, entrer par précipitation sur une expansion sans attendre le retest d'un FVG ou d'un Order Block crée des habitudes à espérance négative.`;
      recommendation = 'Attendez systématiquement la clôture de la bougie H1 ou M15 et un retracement en zone de discount avant tout déclenchement.';
    } else if (emotion === 'revenge') {
      pattern = 'Revenge Trading agressif';
      psychologicalInsight = `Revenge trading détecté. L'envie de récupérer une perte récente a altéré votre respect du Risk/Reward et votre neutralité émotionnelle.`;
      recommendation = 'Appliquez la règle des 30 minutes de pause obligatoire hors des écrans après chaque trade perdant.';
    } else if (emotion === 'calm' && followedPlan) {
      pattern = 'Discipline & Exécution A+';
      psychologicalInsight = `Excellente maîtrise émotionnelle. Rester calme et respecter scrupuleusement votre plan de trading est la marque distinctive des traders institutionnels rentables.`;
      recommendation = 'Maintenez ce protocole de validation avant chaque position (Checklist ICT : Liquidité + Déplacement + FVG).';
    } else {
      pattern = isWin ? 'Trade Gagnant Contrôlé' : 'Trade Invalidé Sous Contrôle';
      psychologicalInsight = isWin
        ? `Le trade s'est soldé par un Net PnL de +$${trade.netPnL.value.toFixed(2)}. Veillez à ne pas basculer dans l'excès de confiance (Greed) lors de la prochaine session.`
        : `Perte maîtrisée de -$${Math.abs(trade.netPnL.value).toFixed(2)}. Les pertes font partie intégrante des probabilités de votre stratégie tant que le risque unitaire reste inférieur à 1%.`;
      recommendation = 'Validez toujours que votre ratio Risk:Reward théorique est supérieur ou égal à 1:2 avant de placer votre ordre limite.';
    }

    const summary = `${isWin ? 'Gain' : 'Perte'} de Net PnL $${trade.netPnL.value.toFixed(2)} sur ${trade.symbol} (${trade.side.toUpperCase()}) avec un sentiment "${emotion || 'Neutre'}". ${followedPlan ? 'Plan respecté.' : 'Déviation du plan observée.'}`;

    return new AiAnalysis({
      summary,
      psychologicalInsight,
      patternDetected: pattern,
      recommendation,
      setup: trade.userNotes.setup || 'Smart Money Concepts',
      confidence: 0.95,
      riskRewardRatio: isWin ? 2.3 : 1.0,
      analyzedAt: new Date(),
    });
  }
}
