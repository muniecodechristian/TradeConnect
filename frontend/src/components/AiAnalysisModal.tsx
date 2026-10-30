import { useState } from 'react';
import { Sparkles, X, Brain, ShieldCheck, Zap, AlertTriangle, Coins, RefreshCw } from 'lucide-react';
import { type TradeItem, useTradesStore } from '../store/useTradesStore';
import { useAuthStore } from '../store/useAuthStore';

interface AiAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  trade: TradeItem | null;
  onOpenRecharge?: () => void;
}

export function AiAnalysisModal({ isOpen, onClose, trade, onOpenRecharge }: AiAnalysisModalProps) {
  const { user } = useAuthStore();
  const { analyzeTrade, isAnalyzing } = useTradesStore();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !trade) return null;

  const hasCachedAnalysis = Boolean(trade.aiAnalysis && trade.aiAnalysis.summary);
  const analysis = trade.aiAnalysis;

  const handleTriggerAnalysis = async () => {
    setError(null);
    try {
      await analyzeTrade(trade.id);
    } catch (err: any) {
      setError(err?.message || "Échec de l'analyse IA");
    }
  };

  return (
    <div className="ai-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="ai-coach-card" onClick={(e) => e.stopPropagation()}>
        <div className="coach-header">
          <div className="coach-brand">
            <span className="coach-icon-badge">
              <Sparkles size={20} />
            </span>
            <div>
              <h3>Coach Psychologique IA · Gemini</h3>
              <p>Analyse croisée de la performance financière & de la discipline mentale</p>
            </div>
          </div>
          <button className="ai-close-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        {/* Credit Banner */}
        <div className="credit-status-bar">
          <div className="credit-info">
            <Coins size={16} className="text-amber" />
            <span>
              Solde disponible : <strong>{user?.credits ?? 0} crédits</strong>
            </span>
          </div>
          {hasCachedAnalysis ? (
            <span className="cached-badge">
              <Zap size={13} /> Analyse en cache MongoDB (0 crédit consommé)
            </span>
          ) : (
            <span className="cost-badge">Coût de l'analyse : 1 crédit</span>
          )}
        </div>

        {error && (
          <div className="error-banner">
            <AlertTriangle size={16} />
            <span>{error}</span>
            {error.includes('403') && onOpenRecharge && (
              <button type="button" className="inline-recharge-btn" onClick={onOpenRecharge}>
                Recharger des crédits
              </button>
            )}
          </div>
        )}

        {/* Trade Context Pills */}
        <div className="trade-meta-summary">
          <div className="meta-pill">
            <span className="label">Actif</span>
            <strong>{trade.symbol}</strong>
          </div>
          <div className="meta-pill">
            <span className="label">Direction</span>
            <strong className={trade.side === 'buy' ? 'text-green' : 'text-red'}>
              {trade.side.toUpperCase()}
            </strong>
          </div>
          <div className="meta-pill">
            <span className="label">Net PnL</span>
            <strong className={trade.netPnL >= 0 ? 'text-green' : 'text-red'}>
              {trade.netPnL >= 0 ? `+$${trade.netPnL.toFixed(2)}` : `-$${Math.abs(trade.netPnL).toFixed(2)}`}
            </strong>
          </div>
          <div className="meta-pill">
            <span className="label">Émotion</span>
            <span className="emotion-tag">{trade.emotion || 'Calme'}</span>
          </div>
          <div className="meta-pill">
            <span className="label">Plan respecté</span>
            <strong>{trade.followedPlan ? '✓ Oui' : '✗ Déviation'}</strong>
          </div>
        </div>

        {/* Analysis Body */}
        {hasCachedAnalysis && analysis ? (
          <div className="analysis-results">
            {/* Résumé Technique */}
            <div className="analysis-card summary-card">
              <div className="section-title">
                <ShieldCheck size={16} className="text-emerald" />
                <span>Diagnostic de session</span>
                {analysis.confidence && (
                  <span className="confidence-pill">
                    Indice de confiance : {Math.round(analysis.confidence * 100)}%
                  </span>
                )}
              </div>
              <p className="summary-text">{analysis.summary}</p>
            </div>

            {/* Analyse Psychologique & Biais */}
            <div className="analysis-card psycho-card">
              <div className="section-title">
                <Brain size={16} className="text-violet" />
                <span>Impact Psychologique & Biais Cognitifs</span>
              </div>
              <p className="psycho-text">{analysis.psychologicalInsight}</p>
            </div>

            {/* Pattern Détecté & Recommandation SMC */}
            <div className="dual-cards-row">
              <div className="analysis-card pattern-card">
                <div className="section-sub">Pattern Institutionnel (SMC/ICT)</div>
                <strong>{analysis.patternDetected || 'Order Block + Liquidity Sweep'}</strong>
              </div>

              <div className="analysis-card recommendation-card">
                <div className="section-sub">Action concrète pour le prochain trade</div>
                <p>{analysis.recommendation}</p>
              </div>
            </div>

            <div className="cached-footer-note">
              <span>Analysé le {new Date(analysis.analyzedAt).toLocaleString('fr-FR')}</span>
            </div>
          </div>
        ) : (
          <div className="unprompted-state">
            <div className="unprompted-icon">
              <Brain size={36} />
            </div>
            <h4>Aucune analyse générée pour ce trade</h4>
            <p>
              Le coach Gemini va décortiquer vos ratios financiers réels (PnL, commission, swap)
              et l'impact de l'émotion <em>"{trade.emotion || 'calme'}"</em> sur vos prises de décision SMC.
            </p>
            <button
              type="button"
              className="primary-button trigger-analysis-btn"
              onClick={handleTriggerAnalysis}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw size={16} className="spinning" /> Diagnostic psychologique en cours...
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Déclencher l'analyse IA (1 crédit)
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
