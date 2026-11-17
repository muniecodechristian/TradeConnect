import { Activity, ArrowLeft, BarChart3, Brain, ShieldCheck } from 'lucide-react';
import { SignIn, SignUp } from '@clerk/react';
import { Link, useLocation } from 'react-router-dom';
import TradingBackground from '../components/TradingBackground';

const authAppearance = {
  variables: {
    colorPrimary: '#f5f5f2',
    colorBackground: '#08090b',
    colorText: '#f1f2ef',
    colorTextSecondary: '#a2a59f',
    colorInputBackground: '#191b1d',
    colorInputText: '#f1f2ef',
    colorNeutral: '#f1f2ef',
    borderRadius: '8px',
    fontFamily: '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
    fontSize: '13px',
  },
  elements: {
    rootBox: 'auth-clerk-root',
    card: 'auth-clerk-card',
    headerTitle: 'auth-clerk-title',
    headerSubtitle: 'auth-clerk-subtitle',
    socialButtonsBlockButton: 'auth-clerk-social-button',
    socialButtonsBlockButtonText: 'auth-clerk-social-text',
    dividerLine: 'auth-clerk-divider-line',
    dividerText: 'auth-clerk-divider-text',
    formFieldLabel: 'auth-clerk-label',
    formFieldInput: 'auth-clerk-input',
    formFieldInputShowPasswordButton: 'auth-clerk-password-toggle',
    formButtonPrimary: 'auth-clerk-submit',
    footerActionText: 'auth-clerk-footer-text',
    footerActionLink: 'auth-clerk-footer-link',
    identityPreviewText: 'auth-clerk-identity',
    formFieldSuccessText: 'auth-clerk-success',
    formFieldErrorText: 'auth-clerk-error',
    alertText: 'auth-clerk-error',
    otpCodeFieldInput: 'auth-clerk-input',
    formResendCodeLink: 'auth-clerk-footer-link',
  },
};

const onboardingSteps = [
  { icon: ShieldCheck, title: 'Créez votre compte', detail: 'Inscription sécurisée avec Clerk' },
  { icon: BarChart3, title: 'Configurez votre espace', detail: 'Ajoutez vos trades à votre rythme' },
  { icon: Brain, title: 'Suivez votre progression', detail: 'Analysez votre processus et vos habitudes' },
];

export function AuthPage() {
  const isRegister = useLocation().pathname.startsWith('/register');

  return (
    <main className="auth-page-container">
      <TradingBackground className="auth-background" />
      <div className={`auth-experience ${isRegister ? 'auth-experience-register' : 'auth-experience-login'}`}>
        <section className="auth-story-panel">
          <div className="auth-story-glow" />
          <Link className="auth-back-link" to="/"><ArrowLeft size={14} /> Retour au site</Link>
          <div className="auth-story-content">
            <Link aria-label="TradeConnect, accueil" className="auth-brand" to="/">
              <span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span>
              <span className="brand-title">trade<span className="brand-light">connect</span></span>
            </Link>
            <div className="auth-story-message">
              <div className="auth-story-kicker"><Activity size={13} /> JOURNAL DE TRADING · ANALYSE · DISCIPLINE</div>
              <h1>{isRegister ? 'Le prochain chapitre de votre trading commence ici.' : 'Ravi de vous retrouver.'}</h1>
              <p>{isRegister
                ? 'Créez votre espace pour journaliser vos trades et mieux comprendre votre processus.'
                : 'Retrouvez votre journal, vos analyses et votre progression au même endroit.'}</p>
            </div>
            <div className="auth-steps">
              {onboardingSteps.map(({ icon: Icon, title, detail }, index) => (
                <div className={`auth-step ${index === 0 ? 'current' : ''}`} key={title}>
                  <span className="auth-step-number">{index === 0 ? <CheckMark /> : index + 1}</span>
                  <span className="auth-step-icon"><Icon size={15} /></span>
                  <span className="auth-step-copy"><strong>{title}</strong><small>{detail}</small></span>
                </div>
              ))}
            </div>
          </div>
          <div className="auth-story-footer"><ShieldCheck size={14} /> Vos identifiants sont gérés par Clerk. Votre mot de passe n’est pas stocké par TradeConnect.</div>
        </section>

        <section aria-label={isRegister ? 'Créer un compte' : 'Se connecter'} className="auth-form-panel">
          <div className="auth-mobile-brand"><Activity size={19} /><span>Trade<span>Connect</span></span></div>
          <div className="auth-form-heading">
            <span className="auth-form-kicker">{isRegister ? 'REJOIGNEZ TRADECONNECT' : 'VOTRE ESPACE TRADECONNECT'}</span>
            <h2>{isRegister ? 'Créer un compte' : 'Connexion'}</h2>
            <p>{isRegister ? 'Quelques instants pour créer votre espace de trading.' : 'Connectez-vous pour retrouver votre espace de trading.'}</p>
          </div>
          <div className="auth-clerk-widget">
            {isRegister ? (
              <SignUp
                appearance={authAppearance}
                fallbackRedirectUrl="/dashboard"
                forceRedirectUrl="/dashboard"
                path="/register"
                routing="path"
                signInUrl="/login"
              />
            ) : (
              <SignIn
                appearance={authAppearance}
                fallbackRedirectUrl="/dashboard"
                forceRedirectUrl="/dashboard"
                path="/login"
                routing="path"
                signUpUrl="/register"
              />
            )}
          </div>
          <p className="auth-legal-note">En continuant, vous acceptez les conditions d’utilisation. Le trading comporte des risques ; aucune performance n’est garantie.</p>
        </section>
      </div>
    </main>
  );
}

function CheckMark() {
  return <span aria-hidden="true">✓</span>;
}
