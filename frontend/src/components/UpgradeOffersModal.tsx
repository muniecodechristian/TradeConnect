import { useEffect } from 'react';
import { Check, LockKeyhole, X } from 'lucide-react';
import './UpgradeOffersModal.css';

interface UpgradeOffersModalProps {
  onClose: () => void;
}

export function UpgradeOffersModal({ onClose }: UpgradeOffersModalProps) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return (
    <div className="upgrade-offers-backdrop" onClick={onClose} role="presentation">
      <section
        aria-labelledby="upgrade-offers-title"
        aria-modal="true"
        className="upgrade-offers-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button aria-label="Fermer les offres" className="upgrade-offers-close" onClick={onClose} type="button">
          <X size={18} />
        </button>
        <p className="upgrade-offers-eyebrow">OFFRES TRADECONNECT</p>
        <h2 id="upgrade-offers-title">Passez à plusieurs portefeuilles</h2>
        <p className="upgrade-offers-intro">
          Le plan gratuit inclut le portefeuille démo par défaut et un portefeuille supplémentaire.
          Le plan Pro permet d’en créer d’autres.
        </p>

        <div className="upgrade-offers-grid">
          <article className="upgrade-offer-card">
            <span className="upgrade-offer-name">Gratuit</span>
            <strong>2 portefeuilles</strong>
            <p>Le portefeuille démo par défaut, plus un compte créé par vous.</p>
            <span className="upgrade-offer-current"><Check size={14} /> Votre offre actuelle</span>
          </article>
          <article className="upgrade-offer-card upgrade-offer-card--pro">
            <span className="upgrade-offer-name">Pro</span>
            <strong>Plusieurs portefeuilles</strong>
            <p>Organisez vos comptes supplémentaires depuis le sélecteur global.</p>
            <span className="upgrade-offer-current"><Check size={14} /> Portefeuilles supplémentaires</span>
          </article>
        </div>

        <p className="upgrade-offers-notice">
          <LockKeyhole size={15} />
          <span>Le paiement en ligne n’est pas encore activé. Aucun montant ne sera débité.</span>
        </p>
        <button className="upgrade-offers-confirm" onClick={onClose} type="button">Compris</button>
      </section>
    </div>
  );
}
