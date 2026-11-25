import { useState, type FormEvent } from 'react';
import { X, AlertCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { type TradeItem, useTradesStore } from '../store/useTradesStore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const symbolOptions = [
  { value: 'XAUUSD', label: 'XAUUSD (Or)' },
  { value: 'NAS100', label: 'NAS100 (NASDAQ)' },
  { value: 'EURUSD', label: 'EURUSD' },
  { value: 'GBPUSD', label: 'GBPUSD' },
  { value: 'US30', label: 'US30 (Dow Jones)' },
  { value: 'BTCUSD', label: 'BTCUSD (Bitcoin)' },
];

const emotionOptions = [
  { value: 'calm', label: '🧘 Calme & Maîtrise' },
  { value: 'fomo', label: '⚡ FOMO (Peur de rater le move)' },
  { value: 'revenge', label: '🔥 Revenge Trading (Rattrapage)' },
  { value: 'greed', label: '🤑 Greed (Appât du gain)' },
  { value: 'fear', label: '😰 Peur / Hésitation' },
  { value: 'confident', label: '🎯 Confiant (A+ Setup)' },
] as const;

interface TradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  tradeToEdit?: TradeItem | null;
}

export function TradeModal({ isOpen, onClose, tradeToEdit }: TradeModalProps) {
  const { createTrade, updateTrade } = useTradesStore();

  const [symbol, setSymbol] = useState(tradeToEdit?.symbol || 'XAUUSD');
  const [side, setSide] = useState<'buy' | 'sell'>(tradeToEdit?.side || 'buy');
  const [entryPrice, setEntryPrice] = useState<number>(tradeToEdit?.entryPrice || 2650.5);
  const [exitPrice, setExitPrice] = useState<number | undefined>(tradeToEdit?.exitPrice || 2665.0);
  const [quantity, setQuantity] = useState<number>(tradeToEdit?.quantity || 1.0);
  const [profit, setProfit] = useState<number>(tradeToEdit?.profit || 145.0);
  const [commission, setCommission] = useState<number>(tradeToEdit?.commission || -5.0);
  const [swap, setSwap] = useState<number>(tradeToEdit?.swap || -1.2);
  const [emotion, setEmotion] = useState<TradeItem['emotion']>(tradeToEdit?.emotion || 'calm');
  const [followedPlan, setFollowedPlan] = useState<boolean>(tradeToEdit?.followedPlan ?? true);
  const [setup, setSetup] = useState(tradeToEdit?.setup || 'FVG + Order Block H1');
  const [timeframe, setTimeframe] = useState(tradeToEdit?.timeframe || 'M15');
  const [notes, setNotes] = useState(tradeToEdit?.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Real-time Net PnL = Profit + Commission + Swap
  const netPnL = Math.round((profit + commission + swap) * 100) / 100;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        symbol: symbol.toUpperCase(),
        side,
        entryPrice: Number(entryPrice),
        exitPrice: exitPrice ? Number(exitPrice) : undefined,
        quantity: Number(quantity),
        profit: Number(profit),
        commission: Number(commission),
        swap: Number(swap),
        emotion,
        followedPlan,
        setup,
        timeframe,
        notes,
        source: 'manual' as const,
      };

      if (tradeToEdit) {
        await updateTrade(tradeToEdit.id, payload);
      } else {
        await createTrade(payload);
      }

      onClose();
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'enregistrement du trade.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="ai-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="trade-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="trade-modal-header">
          <div>
            <h2>{tradeToEdit ? 'Modifier le Trade' : 'Enregistrer un Nouveau Trade'}</h2>
            <p>Journalisez l'exécution financière et la psychologie ressentie</p>
          </div>
          <button className="ai-close-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="error-banner">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="trade-form">
          <div className="form-row-grid">
            <div className="form-group">
              <label>Actif / Symbole</label>
              <Select onValueChange={setSymbol} value={symbol}>
                <SelectTrigger aria-label="Actif / Symbole" className="trade-modal-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  {symbolOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="form-group">
              <label>Direction</label>
              <div className="side-toggle">
                <button
                  type="button"
                  className={`side-btn buy ${side === 'buy' ? 'active' : ''}`}
                  onClick={() => setSide('buy')}
                >
                  <ArrowUpRight size={14} /> ACHAT (BUY)
                </button>
                <button
                  type="button"
                  className={`side-btn sell ${side === 'sell' ? 'active' : ''}`}
                  onClick={() => setSide('sell')}
                >
                  <ArrowDownRight size={14} /> VENTE (SELL)
                </button>
              </div>
            </div>
          </div>

          <div className="form-row-grid three-col">
            <div className="form-group">
              <label>Prix d'entrée</label>
              <input
                type="number"
                step="any"
                required
                value={entryPrice}
                onChange={(e) => setEntryPrice(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div className="form-group">
              <label>Prix de sortie</label>
              <input
                type="number"
                step="any"
                value={exitPrice ?? ''}
                onChange={(e) => setExitPrice(e.target.value ? parseFloat(e.target.value) : undefined)}
              />
            </div>
            <div className="form-group">
              <label>Volume / Lots</label>
              <input
                type="number"
                step="0.01"
                required
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0.01)}
              />
            </div>
          </div>

          {/* Formules Financières Strictes */}
          <div className="financial-box">
            <div className="box-title">Calcul Financier Réel (Formule PRD)</div>
            <div className="financial-grid">
              <div className="form-group">
                <label>Profit Brut ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={profit}
                  onChange={(e) => setProfit(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="form-group">
                <label>Commissions ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={commission}
                  onChange={(e) => setCommission(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="form-group">
                <label>Swap ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={swap}
                  onChange={(e) => setSwap(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
            <div className="net-pnl-indicator">
              <span>Net PnL = Profit ({profit}$) + Comm ({commission}$) + Swap ({swap}$)</span>
              <strong className={netPnL >= 0 ? 'text-green' : 'text-red'}>
                {netPnL >= 0 ? `+$${netPnL.toFixed(2)}` : `-$${Math.abs(netPnL).toFixed(2)}`}
              </strong>
            </div>
          </div>

          {/* Données Qualitatives & Psychologie */}
          <div className="form-row-grid">
            <div className="form-group">
              <label>Émotion ressentie (Qualitatif)</label>
              <Select
                onValueChange={(value) => {
                  const selectedEmotion = emotionOptions.find((option) => option.value === value)?.value;
                  if (selectedEmotion) setEmotion(selectedEmotion);
                }}
                value={emotion ?? 'calm'}
              >
                <SelectTrigger aria-label="Émotion ressentie (Qualitatif)" className="trade-modal-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  {emotionOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="form-group">
              <label>Plan de trading respecté ?</label>
              <div className="side-toggle">
                <button
                  type="button"
                  className={`plan-toggle ${followedPlan ? 'active-yes' : ''}`}
                  onClick={() => setFollowedPlan(true)}
                >
                  ✓ Oui (Discipline)
                </button>
                <button
                  type="button"
                  className={`plan-toggle ${!followedPlan ? 'active-no' : ''}`}
                  onClick={() => setFollowedPlan(false)}
                >
                  ✗ Non (Déviation)
                </button>
              </div>
            </div>
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label>Setup / Méthode (SMC / ICT)</label>
              <input
                type="text"
                placeholder="Ex: FVG M15 + Killzone London + MSS"
                value={setup}
                onChange={(e) => setSetup(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Timeframe d'entrée</label>
              <input
                type="text"
                placeholder="Ex: M5 / M15 / H1"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Notes & Contexte d'exécution</label>
            <textarea
              rows={2}
              placeholder="Ex: Entrée après balayage de liquidité des plus hauts asiatiques. Prise de profit sur le low de la veille."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="text-button" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement...' : tradeToEdit ? 'Mettre à jour' : 'Enregistrer le Trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
