import { Download, Smartphone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import './PwaInstallPrompt.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type InstallPromptListener = (event: BeforeInstallPromptEvent | null) => void;

const DISMISSED_UNTIL_KEY = 'tradeconnect-pwa-install-dismissed-until';
const REMIND_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const INVITATION_DELAY_MS = 20_000;
const installPromptListeners = new Set<InstallPromptListener>();
const appInstalledListeners = new Set<() => void>();
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let appWasInstalled = false;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    installPromptListeners.forEach((listener) => listener(deferredInstallPrompt));
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    appWasInstalled = true;
    installPromptListeners.forEach((listener) => listener(null));
    appInstalledListeners.forEach((listener) => listener());
  });
}

export function PwaInstallPrompt() {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installError, setInstallError] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [isStandalone, setIsStandalone] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches
  ));

  useEffect(() => {
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      setIsOpen(false);
    };

    const handleInstallPrompt = (event: BeforeInstallPromptEvent | null) => setInstallPrompt(event);
    installPromptListeners.add(handleInstallPrompt);
    appInstalledListeners.add(handleAppInstalled);
    if (deferredInstallPrompt) setInstallPrompt(deferredInstallPrompt);
    if (appWasInstalled) handleAppInstalled();

    return () => {
      installPromptListeners.delete(handleInstallPrompt);
      appInstalledListeners.delete(handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (isStandalone) return;

    let dismissedUntil = 0;
    try {
      dismissedUntil = Number(window.localStorage.getItem(DISMISSED_UNTIL_KEY));
    } catch (error) {
      console.warn('Could not read the PWA installation reminder preference.', error);
    }

    if (dismissedUntil > Date.now()) return;

    const timer = window.setTimeout(() => setIsOpen(true), INVITATION_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isStandalone]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  const dismiss = () => {
    setIsOpen(false);
    setShowInstructions(false);
    setInstallError(false);
    try {
      window.localStorage.setItem(DISMISSED_UNTIL_KEY, String(Date.now() + REMIND_AFTER_MS));
    } catch (error) {
      console.warn('Could not save the PWA installation reminder preference.', error);
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }

    setIsInstalling(true);
    try {
      const currentPrompt = installPrompt;
      await currentPrompt.prompt();
      const { outcome } = await currentPrompt.userChoice;
      setInstallPrompt(null);
      if (outcome === 'accepted') {
        setIsOpen(false);
      } else {
        dismiss();
      }
    } catch (error) {
      console.error('Could not open the PWA installation prompt.', error);
      setInstallPrompt(null);
      setInstallError(true);
      setShowInstructions(true);
    } finally {
      setIsInstalling(false);
    }
  };

  return (
    <dialog
      aria-labelledby="tc-pwa-install-title"
      aria-describedby="tc-pwa-install-description"
      className="tc-pwa-install-dialog"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
      onClose={() => setIsOpen(false)}
      ref={dialogRef}
    >
      <section className="tc-pwa-install-card">
        <button
          aria-label={t('pwa.close')}
          className="tc-pwa-install-close"
          onClick={dismiss}
          type="button"
        >
          <X aria-hidden="true" size={18} />
        </button>
        <div aria-hidden="true" className="tc-pwa-install-icon">
          <Smartphone size={25} />
        </div>
        <p className="tc-pwa-install-eyebrow">{t('pwa.eyebrow')}</p>
        <h2 id="tc-pwa-install-title">
          {showInstructions ? t('pwa.instructionsTitle') : t('pwa.title')}
        </h2>
        <p className="tc-pwa-install-description" id="tc-pwa-install-description">
          {showInstructions ? t('pwa.instructionsIntro') : t('pwa.description')}
        </p>
        {showInstructions && (
          <ol className="tc-pwa-install-steps">
            <li>{t('pwa.instructionOne')}</li>
            <li>{t('pwa.instructionTwo')}</li>
          </ol>
        )}
        {installError && <p className="tc-pwa-install-error" role="alert">{t('pwa.installError')}</p>}
        <div className="tc-pwa-install-actions">
          <button
            autoFocus
            aria-busy={isInstalling}
            className="tc-pwa-install-primary"
            disabled={isInstalling}
            onClick={showInstructions ? dismiss : handleInstall}
            type="button"
          >
            {!showInstructions && <Download aria-hidden="true" size={17} />}
            <span>
              {showInstructions
                ? t('pwa.done')
                : installPrompt
                  ? t('pwa.install')
                  : t('pwa.howToInstall')}
            </span>
          </button>
          {!showInstructions && (
            <button className="tc-pwa-install-secondary" onClick={dismiss} type="button">
              {t('pwa.later')}
            </button>
          )}
        </div>
      </section>
    </dialog>
  );
}
