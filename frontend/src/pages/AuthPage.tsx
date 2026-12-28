import { Activity, ArrowLeft, BarChart3, Brain, ShieldCheck } from 'lucide-react';
import { SignIn, SignUp } from '@clerk/react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TradingBackground from '../components/TradingBackground';
import { LanguageSelector } from '../components/LanguageSelector';
import { LocalAuthForm } from '../components/LocalAuthForm';
import { isClerkAuthEnabled } from '../lib/authMode';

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
    footer: 'auth-clerk-footer',
    identityPreviewText: 'auth-clerk-identity',
    formFieldSuccessText: 'auth-clerk-success',
    formFieldErrorText: 'auth-clerk-error',
    alertText: 'auth-clerk-error',
    otpCodeFieldInput: 'auth-clerk-input',
    formResendCodeLink: 'auth-clerk-footer-link',
  },
};

const onboardingSteps = [
  { icon: ShieldCheck, titleKey: 'auth.stepAccount', detailKey: 'auth.stepSecure' },
  { icon: BarChart3, titleKey: 'auth.stepWorkspace', detailKey: 'auth.stepTrades' },
  { icon: Brain, titleKey: 'auth.stepProgress', detailKey: 'auth.stepHabits' },
];

export function AuthPage() {
  const isRegister = useLocation().pathname.startsWith('/register');
  const { t } = useTranslation();

  return (
    <main className="auth-page-container">
      <TradingBackground className="auth-background" centered={!isRegister} />
      <div className={`auth-experience ${isRegister ? 'auth-experience-register' : 'auth-experience-login'}`}>
        <section className="auth-story-panel">
          <div className="auth-story-glow" />
          <Link className="auth-back-link" to="/"><ArrowLeft size={14} /> {t('auth.back')}</Link>
          <div className="auth-story-content">
            <Link aria-label="TradeConnect, accueil" className="auth-brand" to="/">
              <span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span>
              <span className="brand-title">trade<span className="brand-light">connect</span></span>
            </Link>
            <div className="auth-story-message">
              <div className="auth-story-kicker"><Activity size={13} /> {t('auth.kicker')}</div>
              <h1>{isRegister ? t('auth.registerTitle') : t('auth.loginTitle')}</h1>
              <p>{isRegister ? t('auth.registerBody') : t('auth.loginBody')}</p>
            </div>
            <div className="auth-steps">
              {onboardingSteps.map(({ icon: Icon, titleKey, detailKey }, index) => (
                <div className={`auth-step ${index === 0 ? 'current' : ''}`} key={titleKey}>
                  <span className="auth-step-number">{index === 0 ? <CheckMark /> : index + 1}</span>
                  <span className="auth-step-icon"><Icon size={15} /></span>
                  <span className="auth-step-copy"><strong>{t(titleKey)}</strong><small>{t(detailKey)}</small></span>
                </div>
              ))}
            </div>
          </div>
          <div className="auth-story-footer"><ShieldCheck size={14} /> {t('auth.credentials')}</div>
        </section>

        <section aria-label={isRegister ? t('auth.createAccount') : t('auth.signIn')} className="auth-form-panel">
          <LanguageSelector />
          <div className="auth-mobile-brand"><Activity size={19} /><span>Trade<span>Connect</span></span></div>
          <div className="auth-form-heading">
            <span className="auth-form-kicker">{isRegister ? t('auth.createAccount').toLocaleUpperCase() : t('auth.signIn').toLocaleUpperCase()}</span>
            <h2>{isRegister ? t('auth.createAccount') : t('auth.signIn')}</h2>
            <p>{isRegister ? t('auth.registerPrompt') : t('auth.loginPrompt')}</p>
          </div>
          <div className="auth-clerk-widget">
            {!isClerkAuthEnabled ? (
              <LocalAuthForm isRegister={isRegister} />
            ) : isRegister ? (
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
          <div className="auth-account-switch">
            <span>{isRegister ? t('auth.alreadyHaveAccount') : t('auth.noAccount')}</span>
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? t('auth.signIn') : t('auth.register')}
            </Link>
          </div>
          {!isRegister && (
            <p className="auth-security-note"><ShieldCheck size={14} /> {t('auth.credentials')}</p>
          )}
          <p className="auth-legal-note">{t('auth.legalNotice')}</p>
        </section>
      </div>
    </main>
  );
}

function CheckMark() {
  return <span aria-hidden="true">✓</span>;
}
