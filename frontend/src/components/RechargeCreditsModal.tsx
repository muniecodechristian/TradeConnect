import { X, Coins, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

interface RechargeCreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RechargeCreditsModal({ isOpen, onClose }: RechargeCreditsModalProps) {
  const user = useAuthStore((state) => state.user);

  if (!isOpen) return null;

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

        <div className="credit-unavailable-notice">
          <ShieldCheck size={18} />
          <div>
            <strong>Recharge sécurisée bientôt disponible</strong>
            <p>Aucun crédit payant n’est ajouté tant que le paiement n’est pas intégré et vérifié côté serveur.</p>
          </div>
        </div>

        <div className="recharge-footer">
          <button type="button" className="primary-button recharge-action-btn" onClick={onClose}>
            Compris
          </button>
        </div>
      </div>
    </div>
  );
}
