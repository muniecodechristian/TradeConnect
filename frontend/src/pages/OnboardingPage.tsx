import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import TradingBackground from '../components/TradingBackground';
import { completeOnboarding } from '../lib/onboarding';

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

export function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>([]);
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([]);
  const navigate = useNavigate();
  const choices = step === 0 ? markets : strategies;
  const selectedChoices = step === 0 ? selectedMarkets : selectedStrategies;

  function toggleChoice(choice: string) {
    const update = step === 0 ? setSelectedMarkets : setSelectedStrategies;
    update((current) =>
      current.includes(choice) ? current.filter((item) => item !== choice) : [...current, choice],
    );
  }

  function continueToNextStep() {
    if (step === 0) {
      setStep(1);
      return;
    }

    navigate('/connect-broker', {
      state: { markets: selectedMarkets, strategies: selectedStrategies },
    });
  }

  function skipOnboarding() {
    completeOnboarding();
    navigate('/dashboard');
  }

  return (
    <main className="setup-page">
      <TradingBackground />
      <div className="setup-grain" />
      <header className="setup-topbar">
        <a className="setup-brand" href="/dashboard" aria-label="TradeConnect accueil">
          <span className="brand-mark"><LineChart size={17} /></span>
          <span>trade<span>connect</span></span>
        </a>
        <div className="setup-progress-copy">CONFIGURATION <span>·</span> ÉTAPE {step + 1} SUR 2</div>
        <button className="setup-skip" onClick={skipOnboarding} type="button">Passer pour l’instant</button>
      </header>

      <section className="setup-stage">
        <div className="setup-card">
          <div className="setup-card-top">
            {step > 0 ? (
              <button aria-label="Étape précédente" className="setup-back" onClick={() => setStep(0)} type="button">
                <ArrowLeft size={16} />
              </button>
            ) : <span className="setup-card-spacer" />}
            <div className="setup-step-indicators" aria-label={`Étape ${step + 1} sur 2`}>
              <span className={step === 0 ? 'current' : 'complete'}>{step > 0 ? <Check size={11} /> : '01'}</span>
              <i />
              <span className={step === 1 ? 'current' : ''}>02</span>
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
                {step === 0 ? <Globe2 size={22} /> : <BarChart3 size={22} />}
              </div>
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
                <button
                  className="setup-continue"
                  disabled={selectedChoices.length === 0}
                  onClick={continueToNextStep}
                  type="button"
                >
                  {step === 0 ? 'Continuer' : 'Lier mon broker'} <ArrowRight size={16} />
                </button>
              </div>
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
  );
}
