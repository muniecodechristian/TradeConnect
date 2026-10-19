import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  Monitor,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import TradingBackground from '../components/TradingBackground';
import { completeOnboarding } from '../lib/onboarding';

type BrokerPlatform = 'mt5' | 'mt4';
type BrokerPreferences = {
  markets?: string[];
  strategies?: string[];
};

export function BrokerConnectionPage() {
  const [platform, setPlatform] = useState<BrokerPlatform>('mt5');
  const [server, setServer] = useState('');
  const [login, setLogin] = useState('');
  const [investorPassword, setInvestorPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [deductFees, setDeductFees] = useState(true);
  const [centAccount, setCentAccount] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const preferences = (location.state ?? {}) as BrokerPreferences;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  function finishSetup() {
    completeOnboarding();
    navigate('/dashboard');
  }

  return (
    <main className="setup-page broker-page">
      <TradingBackground />
      <div className="setup-grain" />
      <header className="setup-topbar">
        <a className="setup-brand" href="/dashboard" aria-label="TradeConnect accueil">
          <span className="brand-mark"><Terminal size={17} /></span>
          <span>trade<span>connect</span></span>
        </a>
        <div className="setup-progress-copy">CONFIGURATION <span>·</span> DERNIÈRE ÉTAPE</div>
        <button className="setup-skip" onClick={finishSetup} type="button">Configurer plus tard</button>
      </header>

      <section className="broker-stage">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="broker-card"
          initial={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.35 }}
        >
          <button className="broker-back" onClick={() => navigate('/onboarding')} type="button">
            <ArrowLeft size={14} /> Préférences
          </button>
          <div className="broker-heading">
            <div className="broker-heading-icon"><Terminal size={19} /></div>
            <p className="setup-eyebrow">SYNCHRONISATION SÉCURISÉE</p>
            <h1>Connectez votre compte</h1>
            <p>Reliez votre compte de trading pour importer automatiquement vos positions.</p>
          </div>

          <div className="platform-selector">
            <span className="field-label">PLATEFORME DE TRADING</span>
            <div className="platform-options">
              <button
                aria-pressed={platform === 'mt5'}
                className={`platform-option${platform === 'mt5' ? ' selected' : ''}`}
                onClick={() => { setPlatform('mt5'); setSubmitted(false); }}
                type="button"
              >
                <span className="platform-icon mt5-icon"><Terminal size={16} /></span>
                <span><strong>MetaTrader 5</strong><small>Recommandé</small></span>
                <i className="platform-radio" />
              </button>
              <button
                aria-pressed={platform === 'mt4'}
                className={`platform-option${platform === 'mt4' ? ' selected' : ''}`}
                onClick={() => { setPlatform('mt4'); setSubmitted(false); }}
                type="button"
              >
                <span className="platform-icon mt4-icon"><Monitor size={16} /></span>
                <span><strong>MetaTrader 4</strong><small>Classique</small></span>
                <i className="platform-radio" />
              </button>
            </div>
            <div className="platform-coming-soon"><span>TradingView</span><span>Bientôt disponible</span></div>
          </div>

          <form className="broker-form" onSubmit={handleSubmit}>
            <label className="broker-field">
              <span className="field-label">SERVEUR DU BROKER</span>
              <input
                autoComplete="organization"
                onChange={(event) => setServer(event.target.value)}
                placeholder={platform === 'mt5' ? 'Exness-MT5Real' : 'Exness-MT4Real'}
                required
                value={server}
              />
            </label>
            <label className="broker-field">
              <span className="field-label">IDENTIFIANT DE CONNEXION</span>
              <input
                autoComplete="username"
                inputMode="numeric"
                onChange={(event) => setLogin(event.target.value)}
                placeholder="Votre numéro de compte"
                required
                value={login}
              />
            </label>
            <label className="broker-field">
              <span className="field-label">MOT DE PASSE INVESTISSEUR</span>
              <span className="broker-password-wrap">
                <LockKeyhole size={15} />
                <input
                  autoComplete="current-password"
                  onChange={(event) => setInvestorPassword(event.target.value)}
                  placeholder="Mot de passe en lecture seule"
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={investorPassword}
                />
                <button
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
              <span className="field-hint"><Info size={12} /> Utilisez le mot de passe investisseur, jamais votre mot de passe principal.</span>
            </label>

            <div className="broker-options">
              <label className="broker-check">
                <input checked={deductFees} onChange={(event) => setDeductFees(event.target.checked)} type="checkbox" />
                <span className="custom-check">{deductFees && <Check size={12} />}</span>
                <span><strong>Déduire les frais du PnL</strong><small>Inclure commissions et swaps.</small></span>
              </label>
              <label className="broker-check">
                <input checked={centAccount} onChange={(event) => setCentAccount(event.target.checked)} type="checkbox" />
                <span className="custom-check">{centAccount && <Check size={12} />}</span>
                <span><strong>Compte Cent</strong><small>Convertir les valeurs en centimes.</small></span>
              </label>
            </div>

            {submitted && (
              <div className="broker-feedback" role="status">
                <Info size={16} />
                <span>Les informations sont valides. La connexion MetaApi sera disponible après l’intégration du backend. Cet écran n’envoie ni ne stocke vos identifiants.</span>
              </div>
            )}

            {submitted ? (
              <button className="broker-submit" onClick={finishSetup} type="button">
                Continuer vers le tableau de bord <ArrowRight size={16} />
              </button>
            ) : (
              <button className="broker-submit" type="submit">
                Vérifier les informations <ArrowRight size={16} />
              </button>
            )}
          </form>
          <div className="broker-security"><ShieldCheck size={15} /><span>Connexion chiffrée · accès investisseur en lecture seule</span></div>
          {preferences.markets?.length ? (
            <p className="broker-pref-summary">
              Préférences enregistrées : {preferences.markets.join(', ')}
              {preferences.strategies?.length ? ` · ${preferences.strategies.join(', ')}` : ''}
            </p>
          ) : null}
        </motion.div>
        <div className="broker-caption"><span /> VOS IDENTIFIANTS RESTENT SOUS VOTRE CONTRÔLE</div>
      </section>
      <footer className="setup-footer">
        <button className="setup-footer-back" onClick={() => navigate('/onboarding')} type="button"><ArrowLeft size={13} /> Retour aux préférences</button>
        <span>© 2026 TradeConnect</span>
        <button className="setup-footer-next" onClick={finishSetup} type="button">Continuer sans connecter <ArrowRight size={13} /></button>
      </footer>
    </main>
  );
}
