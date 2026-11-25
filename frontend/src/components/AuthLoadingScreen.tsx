import { Activity, LoaderCircle, ShieldCheck } from 'lucide-react';
import './AuthLoadingScreen.css';

export function AuthLoadingScreen() {
  return (
    <main aria-busy="true" className="auth-loading-screen">
      <a className="auth-loading-brand" href="/" aria-label="TradeConnect, accueil">
        <span className="auth-loading-brand-icon"><Activity aria-hidden="true" size={18} /></span>
        <span>
          <strong>TradeConnect</strong>
          <small>JOURNAL DE TRADING</small>
        </span>
      </a>

      <section aria-labelledby="auth-loading-title" className="auth-loading-card">
        <div aria-live="polite" className="auth-loading-status" role="status">
          <span className="auth-loading-spinner"><LoaderCircle aria-hidden="true" size={18} /></span>
          <span>Connexion sécurisée</span>
        </div>
        <h1 id="auth-loading-title">On prépare votre journal.</h1>
        <p className="auth-loading-description">
          Nous vérifions votre session et chargeons vos informations de trading.
        </p>

        <aside className="auth-loading-tip">
          <span className="auth-loading-tip-icon"><ShieldCheck aria-hidden="true" size={18} /></span>
          <div>
            <strong>Rappel du trader</strong>
            <p>Le marché sera encore là demain : définissez votre risque, attendez un setup clair et laissez le FOMO de côté.</p>
          </div>
        </aside>
      </section>

      <p className="auth-loading-footer">Le plan d’abord. Le marché ensuite.</p>
    </main>
  );
}
