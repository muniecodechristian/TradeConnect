import { useState } from 'react';
import { X, Coins, Check, Zap } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

interface RechargeCreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const creditPacks = [
  { amount: 5, price: 'Gratuit (Découverte)', desc: '5 analyses psychologiques détaillées', tag: 'Populaire' },
  { amount: 20, price: '$9.90', desc: 'Pour les traders actifs (1 mois complet)', tag: 'Pro' },
  { amount: 50, price: '$19.90', desc: 'Idéal pour Prop Firms & backtesting intensif', tag: 'Élite' },
];

export function RechargeCreditsModal({ isOpen, onClose }: RechargeCreditsModalProps) {
  const { user, rechargeCredits } = useAuthStore();
  const [selectedPack, setSelectedPack] = useState(5);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleRecharge = async () => {
    setLoading(true);
    try {
      await rechargeCredits(selectedPack);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1200);
    } catch (err) {
      alert("Erreur lors de l'ajout des crédits");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="recharge-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="trade-modal-header">
          <div className="credit-brand-title">
            <Coins size={22} className="text-amber" />
            <div>
              <h3>Recharger des Crédits d'Analyse IA</h3>
              <p>Solde actuel : <strong>{user?.credits ?? 0} crédits</strong></p>
            </div>
          </div>
          <button className="ai-close-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        <div className="packs-grid">
          {creditPacks.map((pack) => (
            <div
              key={pack.amount}
              className={`pack-card ${selectedPack === pack.amount ? 'selected-pack' : ''}`}
              onClick={() => setSelectedPack(pack.amount)}
            >
              <div className="pack-header">
                <span className="pack-tag">{pack.tag}</span>
                <span className="pack-price">{pack.price}</span>
              </div>
              <strong className="pack-amount">+{pack.amount} Crédits</strong>
              <p className="pack-desc">{pack.desc}</p>
            </div>
          ))}
        </div>

        <div className="recharge-footer">
          <button
            type="button"
            className="primary-button recharge-action-btn"
            onClick={handleRecharge}
            disabled={loading || success}
          >
            {success ? (
              <>
                <Check size={16} /> Crédits ajoutés !
              </>
            ) : loading ? (
              'Traitement...'
            ) : (
              <>
                <Zap size={16} /> Ajouter +{selectedPack} crédits à mon compte
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
