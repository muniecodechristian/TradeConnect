import axios from 'axios';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  Activity,
  BarChart3,
  Check,
  ChevronRight,
  CircleDollarSign,
  Gem,
  Globe2,
  LineChart,
  ShieldCheck,
  SlidersHorizontal,
  WalletCards,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import TradingBackground from '../components/TradingBackground';
import { UpgradeOffersModal } from '../components/UpgradeOffersModal';
import { completeOnboarding } from '../lib/onboarding';
import { useAuthStore } from '../store/useAuthStore';
import { usePortfolioStore } from '../store/usePortfolioStore';

const markets = [
  { name: 'Forex', detail: 'Paires de devises', icon: Globe2 },
  { name: 'Indices', detail: 'Indices mondiaux', icon: LineChart },
  { name: 'Matières premières', detail: 'Or, pétrole, métaux', icon: Gem },
  { name: 'Crypto', detail: 'Actifs numériques', icon: CircleDollarSign },
];

const strategies = [
  { name: 'SMC', detail: 'Smart Money Concepts', icon: BarChart3 },
  { name: 'ICT', detail: 'Inner Circle Trader', icon: Activity },
  { name: 'Price action', detail: 'Structure et niveaux', icon: LineChart },
  { name: 'Autre approche', detail: 'Ma méthode personnelle', icon: SlidersHorizontal },
];

const slideVariants = {
  initial: { opacity: 0, x: 18 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -18 },
};

const amountInput = z.string().trim().refine(
  (value) => value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 1_000_000_000_000,
  'Saisis un montant positif valide.',
);
const optionalAmountInput = z.string().trim().refine(
  (value) => value === '' || (
    Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 1_000_000_000_000
  ),
  'Saisis un montant positif valide.',
);

const portfolioFormSchema = z.object({
  name: z.string().trim().min(1, 'Le nom du portefeuille est obligatoire.').max(80).regex(/^[^\u0000-\u001F\u007F]*$/, 'Caractères non autorisés.'),
  broker: z.string().trim().max(100).regex(/^[^\u0000-\u001F\u007F]*$/, 'Caractères non autorisés.'),
  accountNumber: z.string().trim().max(80).regex(/^[A-Za-z0-9_-]*$/, 'Utilise uniquement lettres, chiffres, _ ou -.'),
  accountType: z.enum(['Demo', 'Live', 'Prop Firm']),
  platform: z.enum(['MT4', 'MT5', 'cTrader', 'TradingView', 'Manual']),
  currency: z.string().regex(/^[A-Z]{3}$/),
  market: z.enum(['Forex', 'Indices', 'Commodities', 'Crypto']),
  initialBalance: amountInput,
  currentBalance: optionalAmountInput,
  equity: optionalAmountInput,
  availableMargin: amountInput,
  usedMargin: amountInput,
  leverage: z.string().trim().refine(
    (value) => Number.isFinite(Number(value)) && Number(value) >= 0.01 && Number(value) <= 10_000,
    'L’effet de levier doit être compris entre 0,01 et 10 000.',
  ),
  profitTarget: amountInput,
  maxDailyLoss: amountInput,
  maxTotalDrawdown: amountInput,
});

type PortfolioFormValues = z.infer<typeof portfolioFormSchema>;

interface OnboardingPageProps {
  modalMode?: boolean;
  onClose?: () => void;
}

export function OnboardingPage({ modalMode = false, onClose }: OnboardingPageProps = {}) {
  const location = useLocation();
  const locationState = location.state as { step?: string; returnTo?: string } | null;
  const [step, setStep] = useState(() => modalMode || locationState?.step === 'account' ? 2 : 0);
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>([]);
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([]);
  const [accountError, setAccountError] = useState('');
  const [offersOpen, setOffersOpen] = useState(false);
  const navigate = useNavigate();
  const createPortfolio = usePortfolioStore((state) => state.createPortfolio);
  const portfolios = usePortfolioStore((state) => state.portfolios);
  const isCreatingPortfolio = usePortfolioStore((state) => state.isLoading);
  const user = useAuthStore((state) => state.user);
  const hasReachedPortfolioLimit = user?.plan === 'free'
    && portfolios.filter((portfolio) => !portfolio.isDefault).length >= 1;
  const {
    register: registerPortfolio,
    handleSubmit: handlePortfolioSubmit,
    watch: watchPortfolio,
    formState: { errors: portfolioErrors, isSubmitting },
  } = useForm<PortfolioFormValues>({
    resolver: zodResolver(portfolioFormSchema),
    defaultValues: {
      name: '',
      broker: '',
      accountNumber: '',
      accountType: 'Demo',
      platform: 'Manual',
      currency: 'USD',
      market: 'Forex',
      initialBalance: '0',
      currentBalance: '',
      equity: '',
      availableMargin: '0',
      usedMargin: '0',
      leverage: '1',
      profitTarget: '0',
      maxDailyLoss: '0',
      maxTotalDrawdown: '0',
    },
  });
  const choices = step === 0 ? markets : strategies;
  const selectedChoices = step === 0 ? selectedMarkets : step === 1 ? selectedStrategies : [];
  const portfolioCurrency = watchPortfolio('currency');

  useEffect(() => {
    if (!modalMode) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [modalMode, onClose]);

  function toggleChoice(choice: string) {
    const update = step === 0 ? setSelectedMarkets : setSelectedStrategies;
    update((current) =>
      current.includes(choice) ? current.filter((item) => item !== choice) : [...current, choice],
    );
  }

  function continueToNextStep() {
    setStep((current) => Math.min(current + 1, 2));
  }

  function skipOnboarding() {
    if (modalMode) {
      onClose?.();
      return;
    }
    if (locationState?.returnTo) {
      navigate(locationState.returnTo);
      return;
    }
    completeOnboarding();
    navigate('/dashboard');
  }

  const handleCreatePortfolio = handlePortfolioSubmit(async (values) => {
    setAccountError('');
    try {
      await createPortfolio({
        name: values.name.trim(),
        broker: values.broker.trim() || undefined,
        accountNumber: values.accountNumber.trim() || undefined,
        accountType: values.accountType,
        platform: values.platform,
        currency: values.currency,
        market: values.market,
        initialBalance: Number(values.initialBalance),
        currentBalance: values.currentBalance === '' ? undefined : Number(values.currentBalance),
        equity: values.equity === '' ? undefined : Number(values.equity),
        availableMargin: Number(values.availableMargin),
        usedMargin: Number(values.usedMargin),
        leverage: Number(values.leverage),
        profitTarget: Number(values.profitTarget),
        maxDailyLoss: Number(values.maxDailyLoss),
        maxTotalDrawdown: Number(values.maxTotalDrawdown),
      });
      if (modalMode) {
        onClose?.();
        return;
      }
      if (locationState?.returnTo) {
        navigate(locationState.returnTo);
        return;
      }
      navigate('/connect-broker', {
        state: { markets: selectedMarkets, strategies: selectedStrategies },
      });
    } catch (error) {
      const response = axios.isAxiosError<{ code?: string; message?: unknown }>(error)
        ? error.response?.data
        : undefined;
      if (response?.code === 'PORTFOLIO_LIMIT_REACHED') {
        setAccountError('');
        setOffersOpen(true);
        return;
      }
      setAccountError(
        typeof response?.message === 'string'
          ? response.message
          : error instanceof Error ? error.message : 'La création du compte a échoué.',
      );
    }
  });

  function continueWithoutPortfolio() {
    if (modalMode) {
      onClose?.();
      return;
    }
    if (locationState?.returnTo) {
      navigate(locationState.returnTo);
      return;
    }
    navigate('/connect-broker', {
      state: { markets: selectedMarkets, strategies: selectedStrategies },
    });
  }

  return (
    <>
    <main
      aria-label={modalMode ? 'Créer un portefeuille' : undefined}
      aria-modal={modalMode || undefined}
      className={`setup-page${modalMode ? ' setup-page--modal' : ''}`}
      role={modalMode ? 'dialog' : undefined}
    >
      <TradingBackground />
      <div className="setup-grain" />
      <header className="setup-topbar">
        <a className="setup-brand" href="/dashboard" aria-label="TradeConnect accueil">
          <span className="brand-mark"><LineChart size={17} /></span>
          <span>trade<span>connect</span></span>
        </a>
        <div className="setup-progress-copy">CONFIGURATION <span>·</span> ÉTAPE {step + 1} SUR 3</div>
        <button className="setup-skip" onClick={skipOnboarding} type="button">
          {modalMode ? 'Fermer' : 'Passer pour l’instant'}
        </button>
      </header>

      <section className="setup-stage">
        <div className={`setup-card${step === 2 ? ' setup-card--account' : ''}`}>
          <div className="setup-card-top">
            {step > 0 ? (
              <button aria-label="Étape précédente" className="setup-back" onClick={() => setStep(0)} type="button">
                <ArrowLeft size={16} />
              </button>
            ) : <span className="setup-card-spacer" />}
            <div className="setup-step-indicators" aria-label={`Étape ${step + 1} sur 3`}>
              <span className={step === 0 ? 'current' : 'complete'}>{step > 0 ? <Check size={11} /> : '01'}</span>
              <i />
              <span className={step === 1 ? 'current' : step > 1 ? 'complete' : ''}>{step > 1 ? <Check size={11} /> : '02'}</span>
              <i />
              <span className={step === 2 ? 'current' : ''}>03</span>
            </div>
            <span className="setup-card-spacer" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              animate="animate"
              className="setup-step-content"
              exit="exit"
              initial="initial"
              key={step}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              variants={slideVariants}
            >
              <div className="setup-icon-orbit">
                {step === 0 ? <Globe2 size={22} /> : step === 1 ? <BarChart3 size={22} /> : <WalletCards size={22} />}
              </div>
              {step < 2 ? (
                <>
                  <p className="setup-eyebrow">{step === 0 ? 'VOTRE UNIVERS' : 'VOTRE MÉTHODE'}</p>
                  <h1>{step === 0 ? 'Quels marchés tradez-vous ?' : 'Comment analysez-vous le marché ?'}</h1>
                  <p className="setup-description">
                    {step === 0
                      ? 'Choisissez les marchés que vous suivez. Vous pourrez ajuster vos préférences à tout moment.'
                      : 'Sélectionnez les approches que vous utilisez pour personnaliser votre journal et vos analyses.'}
                  </p>
                  <div className="setup-options">
                    {choices.map(({ name, detail, icon: Icon }, index) => {
                      const selected = selectedChoices.includes(name);
                      return (
                        <motion.button
                          animate={{ opacity: 1, y: 0 }}
                          className={`setup-option${selected ? ' selected' : ''}`}
                          initial={{ opacity: 0, y: 9 }}
                          key={name}
                          onClick={() => toggleChoice(name)}
                          transition={{ delay: index * 0.045, duration: 0.22 }}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.985 }}
                        >
                          <span className="setup-option-icon"><Icon size={17} /></span>
                          <span className="setup-option-copy"><strong>{name}</strong><small>{detail}</small></span>
                          <span className="setup-checkbox">{selected && <Check size={13} />}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                  <div className="setup-actions">
                    <span>{selectedChoices.length ? `${selectedChoices.length} sélectionné${selectedChoices.length > 1 ? 's' : ''}` : 'Sélectionnez au moins une option'}</span>
                    <button className="setup-continue" disabled={selectedChoices.length === 0} onClick={continueToNextStep} type="button">
                      Continuer <ArrowRight size={16} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {hasReachedPortfolioLimit ? (
                    <>
                      <p className="setup-eyebrow">VOTRE PORTEFEUILLE DÉMO</p>
                      <h1>Votre portefeuille est prêt</h1>
                      <p className="setup-description">
                        {portfolios[0]?.name ?? 'Portefeuille démo'} est inclus dans votre offre gratuite.
                        Les portefeuilles supplémentaires sont réservés au plan Pro.
                      </p>
                      <div className="setup-actions">
                        <button className="setup-skip" onClick={continueWithoutPortfolio} type="button">
                          Continuer
                        </button>
                        <button className="setup-continue" onClick={() => setOffersOpen(true)} type="button">
                          Voir les offres Pro <ArrowRight size={16} />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                  <p className="setup-eyebrow">VOTRE ESPACE DE TRADING</p>
                  <h1>{portfolios.length ? 'Ajouter un portefeuille' : 'Créez votre premier compte'}</h1>
                  <p className="setup-description">
                    Organisez vos trades par portefeuille. Vous pourrez les gérer depuis le sélecteur global.
                  </p>
                  <form className="setup-account-form" onSubmit={handleCreatePortfolio}>
                    <section className="setup-account-section">
                      <h2>Informations générales</h2>
                      <div className="setup-account-fields">
                        <label className="setup-account-field">
                          <span>Nom du portefeuille</span>
                          <input autoComplete="organization" maxLength={80} placeholder="Ex. My Funded Account" {...registerPortfolio('name')} />
                          {portfolioErrors.name && <small role="alert">{portfolioErrors.name.message}</small>}
                        </label>
                        <label className="setup-account-field">
                          <span>Broker / Prop Firm</span>
                          <input maxLength={100} placeholder="Ex. FTMO, IC Markets" {...registerPortfolio('broker')} />
                          {portfolioErrors.broker && <small role="alert">{portfolioErrors.broker.message}</small>}
                        </label>
                        <label className="setup-account-field">
                          <span>Identifiant du compte</span>
                          <input autoComplete="off" maxLength={80} placeholder="Ex. 12345678" {...registerPortfolio('accountNumber')} />
                          {portfolioErrors.accountNumber && <small role="alert">{portfolioErrors.accountNumber.message}</small>}
                        </label>
                        <label className="setup-account-field">
                          <span>Type de compte</span>
                          <select {...registerPortfolio('accountType')}>
                            <option value="Demo">Demo</option>
                            <option value="Live">Live</option>
                            <option value="Prop Firm">Prop Firm</option>
                          </select>
                        </label>
                        <label className="setup-account-field">
                          <span>Plateforme</span>
                          <select {...registerPortfolio('platform')}>
                            <option value="Manual">Manual</option>
                            <option value="MT4">MT4</option>
                            <option value="MT5">MT5</option>
                            <option value="cTrader">cTrader</option>
                            <option value="TradingView">TradingView</option>
                          </select>
                        </label>
                        <label className="setup-account-field">
                          <span>Devise</span>
                          <select {...registerPortfolio('currency')}>
                            <option value="USD">USD · Dollar américain</option>
                            <option value="EUR">EUR · Euro</option>
                            <option value="GBP">GBP · Livre sterling</option>
                            <option value="CAD">CAD · Dollar canadien</option>
                            <option value="CHF">CHF · Franc suisse</option>
                            <option value="JPY">JPY · Yen japonais</option>
                          </select>
                        </label>
                        <label className="setup-account-field">
                          <span>Marché principal</span>
                          <select {...registerPortfolio('market')}>
                            <option value="Forex">Forex</option>
                            <option value="Indices">Indices</option>
                            <option value="Commodities">Commodities</option>
                            <option value="Crypto">Crypto</option>
                          </select>
                        </label>
                      </div>
                    </section>
                    <section className="setup-account-section">
                      <h2>Informations financières</h2>
                      <div className="setup-account-fields">
                        {([
                          ['initialBalance', 'Capital initial'],
                          ['currentBalance', 'Solde actuel'],
                          ['equity', 'Equity'],
                          ['availableMargin', 'Marge disponible'],
                          ['usedMargin', 'Marge utilisée'],
                          ['leverage', 'Effet de levier'],
                          ['profitTarget', 'Objectif de profit'],
                          ['maxDailyLoss', 'Perte quotidienne maximale'],
                          ['maxTotalDrawdown', 'Drawdown total maximal'],
                        ] as const).map(([field, label]) => (
                          <label className="setup-account-field" key={field}>
                            <span>{label}{field === 'leverage' ? '' : ` · ${portfolioCurrency}`}</span>
                            <input
                              inputMode="decimal"
                              min={field === 'leverage' ? '0.01' : '0'}
                              max={field === 'leverage' ? '10000' : '1000000000000'}
                              step="any"
                              type="number"
                              {...registerPortfolio(field)}
                            />
                            {portfolioErrors[field] && <small role="alert">{portfolioErrors[field]?.message}</small>}
                          </label>
                        ))}
                      </div>
                    </section>
                    {accountError && <p className="setup-account-error" role="alert">{accountError}</p>}
                    <div className="setup-actions">
                      <button className="setup-skip" onClick={continueWithoutPortfolio} type="button">Continuer sans compte</button>
                      <button className="setup-continue" disabled={isSubmitting || isCreatingPortfolio} type="submit">
                        {isSubmitting || isCreatingPortfolio ? 'Création…' : 'Créer mon portefeuille'} <ArrowRight size={16} />
                      </button>
                    </div>
                  </form>
                    </>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <p className="setup-card-footer"><ShieldCheck size={13} /> Vos préférences restent privées et modifiables.</p>
        </div>
        <div className="setup-side-note"><span /> CONÇU POUR LES TRADERS QUI PROGRESSENT</div>
      </section>
      <footer className="setup-footer">
        <span>© 2026 TradeConnect</span>
        <span>Votre journal. Votre méthode. Vos progrès.</span>
        <button className="setup-footer-link" onClick={skipOnboarding} type="button">Passer cette étape <ChevronRight size={13} /></button>
      </footer>
    </main>
    {offersOpen && <UpgradeOffersModal onClose={() => setOffersOpen(false)} />}
    </>
  );
}
