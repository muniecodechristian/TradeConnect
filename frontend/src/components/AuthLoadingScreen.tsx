import { lazy, Suspense, useEffect, useState } from 'react';
import { Activity, ArrowUpRight, LockKeyhole } from 'lucide-react';
import './AuthLoadingScreen.css';

const AuthLoadingScene = lazy(() => import('./AuthLoadingScene'));

export function AuthLoadingScreen() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => setSceneReady(true), 450);
    return () => window.clearTimeout(timerId);
  }, []);

  return (
    <main className="auth-check-screen" role="status" aria-live="polite">
      <div className="auth-check-grid" aria-hidden="true" />
      <div className="auth-check-scene" aria-hidden="true">
        {sceneReady && (
          <Suspense fallback={<div className="auth-check-scene-fallback" />}>
            <AuthLoadingScene reducedMotion={reducedMotion} />
          </Suspense>
        )}
      </div>

      <a className="auth-check-brand" href="/" aria-label="TradeConnect, accueil">
        <span className="auth-check-brand-icon"><Activity size={17} strokeWidth={2.2} /></span>
        <span><strong>TradeConnect</strong><small>JOURNAL DE TRADING</small></span>
        <ArrowUpRight className="auth-check-brand-arrow" size={15} />
      </a>

      <section className="auth-check-copy" aria-labelledby="auth-check-title">
        <p className="auth-check-eyebrow"><span /> ESPACE DE TRADING / SÉCURISÉ</p>
        <h1 id="auth-check-title">Votre espace<br />prend forme.</h1>
        <p className="auth-check-description">Nous préparons votre espace de trading et synchronisons votre compte.</p>

        <div className="auth-check-progress" role="progressbar" aria-label="Préparation de votre espace">
          <span />
        </div>

        <div className="auth-check-status-row">
          <span className="auth-check-status-icon"><LockKeyhole size={15} /></span>
          <span className="auth-check-status-copy">
            <strong>Connexion sécurisée</strong>
            <small>Synchronisation du compte en cours</small>
          </span>
          <span className="auth-check-spinner" aria-hidden="true" />
        </div>
      </section>

      <footer className="auth-check-footer">
        <span><i /> CHIFFREMENT ACTIF</span>
        <span>TRADECONNECT <b>·</b> SESSION PRIVÉE</span>
      </footer>
    </main>
  );
}