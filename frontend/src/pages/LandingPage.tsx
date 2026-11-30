import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  Brain,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TradingBackground from '../components/TradingBackground';
import { LanguageSelector } from '../components/LanguageSelector';
import { TestimonialsSection } from '../components/TestimonialsSection';

const markets = [
  { symbol: 'XAUUSD', name: 'Or', icons: [{ src: '/markets/gold.svg', alt: 'Or' }, { src: '/markets/us.svg', alt: 'Dollar américain' }] },
  { symbol: 'EURUSD', name: 'Forex', icons: [{ src: '/markets/eu.svg', alt: 'Euro' }, { src: '/markets/us.svg', alt: 'Dollar américain' }] },
  { symbol: 'GBPUSD', name: 'Forex', icons: [{ src: '/markets/gb.svg', alt: 'Livre sterling' }, { src: '/markets/us.svg', alt: 'Dollar américain' }] },
  { symbol: 'NAS100', name: 'Indices', icons: [{ src: '/markets/us.svg', alt: 'Marché américain' }] },
  { symbol: 'BTCUSD', name: 'Crypto', icons: [{ src: '/markets/btc.svg', alt: 'Bitcoin' }, { src: '/markets/us.svg', alt: 'Dollar américain' }] },
];

function useTypingHeadline() {
  const { t, i18n } = useTranslation();
  const heroPhrases = useMemo(() => [
    t('landing.phraseSpreadsheet'),
    t('landing.phraseScattered'),
    t('landing.phraseHistory'),
    t('landing.phraseIncomplete'),
  ], [i18n.resolvedLanguage, t]);
  const [text, setText] = useState(heroPhrases[0]);

  useEffect(() => {
    setText(heroPhrases[0]);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let phraseIndex = 0;
      const intervalId = window.setInterval(() => {
        phraseIndex = (phraseIndex + 1) % heroPhrases.length;
        setText(heroPhrases[phraseIndex]);
      }, 2600);

      return () => window.clearInterval(intervalId);
    }

    let phraseIndex = 0;
    let deleting = false;
    let currentText = heroPhrases[0];
    let timeoutId: number;

    const tick = () => {
      const phrase = heroPhrases[phraseIndex];

      if (!deleting && currentText === phrase) {
        deleting = true;
        timeoutId = window.setTimeout(tick, 1900);
        return;
      }

      if (deleting && currentText.length === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % heroPhrases.length;
        timeoutId = window.setTimeout(tick, 300);
        return;
      }

      const nextText = phrase.slice(0, currentText.length + (deleting ? -1 : 1));
      currentText = nextText;
      setText(nextText);
      timeoutId = window.setTimeout(tick, deleting ? 38 : 82);
    };

    timeoutId = window.setTimeout(tick, 1900);
    return () => window.clearTimeout(timeoutId);
  }, [heroPhrases]);

  return text;
}

function useLandingScrollReveal() {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>('.landing-page');
    if (!page || !('IntersectionObserver' in window)) return;

    const elements = page.querySelectorAll<HTMLElement>('[data-scroll-reveal]');
    page.classList.add('has-scroll-reveal');

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return () => page.classList.remove('has-scroll-reveal');
    }

    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -44px 0px' });

    elements.forEach((element, index) => {
      element.style.setProperty('--reveal-delay', `${(index % 4) * 90}ms`);
      observer.observe(element);
    });

    return () => {
      observer.disconnect();
      page.classList.remove('has-scroll-reveal');
      elements.forEach((element) => element.style.removeProperty('--reveal-delay'));
    };
  }, []);
}

const features = [
  {
    icon: BarChart3,
    title: 'Un journal de trading complet',
    description: 'Centralisez vos trades manuels et vos exécutions importées. Retrouvez votre historique, vos setups et votre P&L net dans un seul espace.',
    className: 'landing-feature-journal',
  },
  {
    icon: Brain,
    title: 'Votre psychologie, sans angle mort',
    description: 'Associez une émotion et le respect de votre plan à chaque trade pour comprendre vos habitudes et mieux gérer les décisions impulsives.',
    className: 'landing-feature-psychology',
  },
  {
    icon: ShieldCheck,
    title: 'Le risque au premier plan',
    description: 'Suivez vos résultats et estimez la taille de vos positions. Les outils vous aident à structurer votre analyse, sans promesse de gains.',
    className: 'landing-feature-risk',
  },
  {
    icon: Brain,
    title: 'Un coach IA pour prendre du recul',
    description: 'Obtenez une analyse de vos notes et de vos trades afin de faire ressortir des pistes de réflexion sur votre processus.',
    className: 'landing-feature-ai',
  },
];

const faqs = [
  {
    question: 'À quoi sert TradeConnect ?',
    answer: 'TradeConnect est un journal de trading qui vous aide à enregistrer vos exécutions, suivre vos résultats et réfléchir à votre discipline et à votre psychologie.',
  },
  {
    question: 'Dois-je connecter mon broker pour commencer ?',
    answer: 'Non. Vous pouvez commencer en saisissant vos trades manuellement. La connexion à un broker est facultative et se configure depuis votre espace.',
  },
  {
    question: 'Les analyses prédisent-elles les performances futures ?',
    answer: 'Non. Les analyses et statistiques décrivent les données que vous avez saisies. Elles ne prédisent pas les marchés et ne constituent pas des conseils financiers.',
  },
  {
    question: 'Puis-je exporter mon journal ?',
    answer: 'Oui. Depuis votre espace, vous pouvez télécharger vos trades au format CSV pour les conserver ou les analyser avec vos propres outils.',
  },
];

function Brand() {
  return (
    <Link aria-label="TradeConnect, accueil" className="landing-brand" to="/">
      <span className="landing-brand-icon"><Activity size={19} strokeWidth={2.5} /></span>
      <span>Trade<span>Connect</span></span>
    </Link>
  );
}

function DashboardPreview() {
  return (
    <div aria-label="Aperçu du tableau de bord TradeConnect" className="landing-dashboard-preview">
      <div className="preview-topbar">
        <div className="preview-brand-mark"><Activity size={15} /></div>
        <div className="preview-top-title"><strong>Mon espace</strong><span>Votre progression, en un coup d’œil</span></div>
        <span className="preview-period"><Clock3 size={12} /> 30 derniers jours</span>
        <span className="preview-user">JD</span>
      </div>
      <div className="preview-metrics">
        <div className="preview-metric"><span>P&amp;L net</span><strong className="preview-positive">+$1,248.50</strong><small><ArrowUpRight size={11} /> Vos résultats</small></div>
        <div className="preview-metric"><span>Taux de réussite</span><strong>62.5%</strong><small>25 trades gagnants</small></div>
        <div className="preview-metric"><span>Trades journalisés</span><strong>40</strong><small>Sur la période</small></div>
        <div className="preview-metric"><span>Respect du plan</span><strong>78%</strong><small>Discipline suivie</small></div>
      </div>
      <div className="preview-content-grid">
        <div className="preview-panel preview-chart-panel">
          <div className="preview-panel-heading"><span>Évolution du P&amp;L</span><small>Données de démonstration</small></div>
          <div className="preview-chart">
            <div className="preview-chart-lines"><i /><i /><i /><i /></div>
            <svg viewBox="0 0 640 180" preserveAspectRatio="none" role="img" aria-label="Courbe de performance avec des données de démonstration">
              <defs><linearGradient id="previewFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#65a6ff" stopOpacity=".32" /><stop offset="100%" stopColor="#65a6ff" stopOpacity="0" /></linearGradient></defs>
              <path d="M0 148 C22 136 31 119 52 126 S82 154 103 137 S133 96 157 105 S186 130 207 113 S237 70 262 82 S291 111 314 91 S344 51 366 65 S394 105 418 82 S446 48 468 58 S495 94 518 73 S545 35 567 48 S594 77 610 49 S629 33 640 15 L640 180 L0 180Z" fill="url(#previewFill)" />
              <path className="market-chart-line" d="M0 148 C22 136 31 119 52 126 S82 154 103 137 S133 96 157 105 S186 130 207 113 S237 70 262 82 S291 111 314 91 S344 51 366 65 S394 105 418 82 S446 48 468 58 S495 94 518 73 S545 35 567 48 S594 77 610 49 S629 33 640 15" fill="none" stroke="#65a6ff" strokeWidth="3" pathLength="1300" vectorEffect="non-scaling-stroke" />
              <path className="market-chart-trace" d="M0 148 C22 136 31 119 52 126 S82 154 103 137 S133 96 157 105 S186 130 207 113 S237 70 262 82 S291 111 314 91 S344 51 366 65 S394 105 418 82 S446 48 468 58 S495 94 518 73 S545 35 567 48 S594 77 610 49 S629 33 640 15" fill="none" stroke="#c4deff" strokeWidth="3" pathLength="1300" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="preview-chart-dates"><span>01 sept.</span><span>08 sept.</span><span>15 sept.</span><span>22 sept.</span><span>30 sept.</span></div>
        </div>
        <div className="preview-panel preview-breakdown">
          <div className="preview-panel-heading"><span>Répartition des trades</span><small>40 au total</small></div>
          <div className="preview-donut-wrap"><div className="preview-donut"><strong>40<small>trades</small></strong></div><div className="preview-legend"><span><i />Gagnants <b>25</b></span><span><i />Perdants <b>15</b></span></div></div>
          <div className="preview-small-bars"><span>XAUUSD<i style={{ width: '78%' }} /></span><span>EURUSD<i style={{ width: '54%' }} /></span><span>GBPUSD<i style={{ width: '36%' }} /></span></div>
        </div>
      </div>
      <div className="preview-trades">
        <div className="preview-panel-heading"><span>Derniers trades</span><small>Vue de démonstration</small></div>
        <div className="preview-trade-row preview-trade-header"><span>Actif</span><span>Direction</span><span>Setup</span><span>Résultat net</span></div>
        <div className="preview-trade-row"><strong>XAUUSD</strong><span className="preview-buy">ACHAT</span><span>Order Block · M15</span><b className="preview-positive">+$148.20</b></div>
        <div className="preview-trade-row"><strong>EURUSD</strong><span className="preview-sell">VENTE</span><span>FVG · H1</span><b className="preview-negative">−$32.10</b></div>
      </div>
    </div>
  );
}

function AiInsightIllustration() {
  return (
    <div aria-label="Illustration animée du traitement d’une analyse IA" className="ai-insight-visual" role="img">
      <div className="ai-insight-glow" />
      <div className="ai-insight-orbit ai-insight-orbit-one" />
      <div className="ai-insight-orbit ai-insight-orbit-two" />
      <div className="ai-insight-core"><Brain size={43} strokeWidth={1.35} /><span>IA</span></div>
      <div className="ai-insight-node ai-insight-node-trade"><Activity size={15} /><span>Journal</span></div>
      <div className="ai-insight-node ai-insight-node-mind"><Sparkles size={15} /><span>Émotions</span></div>
      <div className="ai-insight-node ai-insight-node-plan"><Target size={15} /><span>Discipline</span></div>
      <div className="ai-insight-data"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
      <div className="ai-insight-caption"><span /><strong>Analyse en cours</strong><small>Vos notes · vos habitudes · vos trades</small></div>
    </div>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  useLandingScrollReveal();
  const heroText = useTypingHeadline();
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setShowBackToTop(window.scrollY > 420);
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  return (
    <main className="landing-page">
      <TradingBackground className="landing-background" />
      <header className="landing-header">
        <Brand />
        <nav aria-label="Navigation du site" className="landing-nav">
          <a href="#features">{t('landing.navFeatures')}</a>
          <a href="#apercu">{t('landing.navPreview')}</a>
          <a href="#faq">{t('landing.navFaq')}</a>
        </nav>
        <div className="landing-header-actions">
          <LanguageSelector />
          <Link className="landing-login-link" to="/login">{t('landing.signIn')}</Link>
          <Link className="landing-header-cta" to="/register">{t('landing.signUp')} <ArrowRight size={14} /></Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-grid-texture" />
        <div className="landing-hero-orbit landing-hero-orbit-one" />
        <div className="landing-hero-orbit landing-hero-orbit-two" />
        <div className="landing-hero-content">
          <div className="landing-pill"><span /> {t('landing.heroKicker')}</div>
          <h1>
            {t('landing.heroTitle')}<br />
            mieux qu’un <span aria-hidden="true" className="landing-hero-typing">{heroText}</span>
            <span className="landing-hero-sr-only">{t('landing.srSpreadsheet')}</span>
          </h1>
          <p>{t('landing.heroBody')}</p>
          <div className="landing-hero-actions">
            <Link className="landing-button landing-button-light" to="/register">{t('landing.startFree')} <ArrowRight size={16} /></Link>
            <a className="landing-button landing-button-quiet" href="#apercu">{t('landing.discover')} <ChevronDown size={15} /></a>
          </div>
          <div className="landing-trust-note"><ShieldCheck size={14} /> {t('landing.trustNote')}</div>
        </div>
        <a aria-label="Découvrir les fonctionnalités" className="landing-scroll-cue" href="#features"><span /> DéFILER POUR DÉCOUVRIR</a>
      </section>

      <section aria-labelledby="markets-title" className="landing-markets" data-scroll-reveal>
        <div className="landing-section-kicker">UN SEUL ESPACE POUR VOTRE JOURNAL</div>
        <h2 id="markets-title">Gardez vos marchés et vos décisions en perspective.</h2>
        <div className="landing-market-list">
          {markets.map(({ symbol, name, icons }) => (
            <div key={symbol}>
              <span aria-label={icons.map((icon) => icon.alt).join(' contre ')} className="market-symbol-stack" role="img">
                {icons.map((icon) => <img alt="" key={icon.src} src={icon.src} />)}
              </span>
              <strong>{symbol}</strong>
              <small>{name}</small>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="features-title" className="landing-section landing-features-section" id="features">
        <div className="landing-section-heading" data-scroll-reveal>
          <div className="landing-pill"><Activity size={12} /> PENSÉ POUR LES TRADERS</div>
          <h2 id="features-title">Une meilleure lecture<br />de vos propres trades.</h2>
          <p>Du journal quotidien à l’analyse de vos habitudes, rassemblez l’essentiel pour faire le point sur votre processus.</p>
        </div>
        <div className="landing-feature-grid">
          {features.map(({ icon: Icon, title, description, className }, index) => (
            <article className={`landing-feature-card ${className}`} data-scroll-reveal key={title}>
              <div className="landing-feature-top"><span className="landing-feature-icon"><Icon size={17} /></span><span className="landing-feature-index">0{index + 1}</span></div>
              <h3>{title}</h3>
              <p>{description}</p>
              <div aria-hidden="true" className="landing-feature-visual">
                {index === 0 && <div className="feature-mini-chart"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>}
                {index === 1 && <div className="feature-emotions"><span>Calme <b>72%</b></span><i><em style={{ width: '72%' }} /></i><span>Confiance <b>64%</b></span><i><em style={{ width: '64%' }} /></i><span>FOMO <b>18%</b></span><i><em style={{ width: '18%' }} /></i></div>}
                {index === 2 && <div className="feature-risk-ring"><div><ShieldCheck size={20} /><span>Risque suivi</span></div></div>}
                {index === 3 && <div className="feature-ai-note"><Brain size={15} /><span>Votre discipline progresse quand vous suivez votre plan.</span></div>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="overview-title" className="landing-showcase" id="apercu">
        <div className="landing-showcase-copy" data-scroll-reveal>
          <div className="landing-pill"><Activity size={12} /> VOTRE ESPACE DE TRADING</div>
          <h2 id="overview-title">Le contexte complet.<br /><span>Sans perdre le fil.</span></h2>
          <p>Une vue d’ensemble de votre P&amp;L, de vos trades et de vos habitudes. Passez du résumé à l’analyse détaillée quand vous en avez besoin.</p>
          <ul><li><Check size={14} /> Journal et historique de trades</li><li><Check size={14} /> Analyses technique et psychologique</li><li><Check size={14} /> Export CSV de vos données</li></ul>
          <Link className="landing-button landing-button-light" to="/register">Créer mon espace <ArrowRight size={16} /></Link>
        </div>
        <div data-scroll-reveal><DashboardPreview /></div>
      </section>

      <section aria-labelledby="process-title" className="landing-process">
        <div className="landing-section-heading" data-scroll-reveal>
          <div className="landing-pill"><Target size={12} /> SIMPLE ET CONCRET</div>
          <h2 id="process-title">De l’exécution à la réflexion.</h2>
          <p>Un rituel simple pour transformer votre historique en observations utiles.</p>
        </div>
        <div className="landing-process-grid">
          <article data-scroll-reveal><span>01</span><Activity size={19} /><h3>Journalisez</h3><p>Ajoutez vos trades et notez votre setup, votre plan et votre ressenti.</p></article>
          <article data-scroll-reveal><span>02</span><TrendingUp size={19} /><h3>Analysez</h3><p>Relisez vos résultats par actif, période et habitudes d’exécution.</p></article>
          <article data-scroll-reveal><span>03</span><ArrowUpRight size={19} /><h3>Ajustez</h3><p>Identifiez des pistes de progression et revenez à votre plan de trading.</p></article>
        </div>
        <Link className="landing-button landing-button-light landing-process-cta" to="/register">
          Créer mon compte gratuitement <ArrowRight size={16} />
        </Link>
      </section>

      <section aria-labelledby="ai-insight-title" className="landing-ai-insight">
        <div className="landing-ai-copy" data-scroll-reveal>
          <div className="landing-pill"><Sparkles size={12} /> UN COACH IA POUR PRENDRE DU RECUL</div>
          <h2 id="ai-insight-title">Comprendre vos décisions, pas prédire le marché.</h2>
          <p>
            TradeConnect intègre l’IA pour analyser les informations que vous ajoutez à votre journal
            et vous aider à réfléchir à votre processus de trading.
          </p>
          <ul>
            <li><Check size={15} /><span><strong>Analyse psychologique</strong> — met en perspective vos notes, émotions et habitudes d’exécution.</span></li>
            <li><Check size={15} /><span><strong>Lecture de vos trades</strong> — résume les éléments documentés et fait ressortir des tendances à examiner.</span></li>
            <li><Check size={15} /><span><strong>Pistes de réflexion</strong> — aide à relire le respect de votre plan, sans se substituer à votre jugement.</span></li>
          </ul>
          <p className="landing-ai-disclaimer">
            L’IA peut se tromper. Ses analyses ne prédisent pas les cours et ne constituent pas un conseil financier.
          </p>
          <Link className="landing-button landing-button-light" to="/register">Découvrir mon espace <ArrowRight size={16} /></Link>
        </div>
        <div className="landing-ai-art" data-scroll-reveal>
          <AiInsightIllustration />
        </div>
      </section>

      <TestimonialsSection />

      <section aria-labelledby="faq-title" className="landing-faq" id="faq">
        <div className="landing-faq-heading" data-scroll-reveal>
          <div className="landing-pill"><CircleHelp size={12} /> QUESTIONS FRÉQUENTES</div>
          <h2 id="faq-title">Des questions ?<br />Commençons par là.</h2>
          <p>TradeConnect est un journal et un outil d’analyse. Il ne garantit pas de résultat financier.</p>
          <Link className="landing-button landing-button-outline" to="/register">Découvrir TradeConnect <ArrowRight size={15} /></Link>
        </div>
        <div className="landing-faq-list" data-scroll-reveal>
          {faqs.map(({ question, answer }) => <details key={question}><summary>{question}<ChevronDown size={16} /></summary><p>{answer}</p></details>)}
        </div>
      </section>

      <section className="landing-cta" data-scroll-reveal>
        <div className="landing-cta-glow" />
        <div className="landing-pill"><Activity size={12} /> VOTRE PROCHAIN TRADE COMMENCE ICI</div>
        <h2>Faites de votre journal<br />un allié de votre discipline.</h2>
        <p>Créez votre espace TradeConnect et commencez à documenter vos décisions.</p>
        <Link className="landing-button landing-button-light" to="/register">Créer un compte gratuit <ArrowRight size={16} /></Link>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-main">
          <div className="landing-footer-brand"><Brand /><p>Journalisez vos trades. Analysez votre processus. Progressez avec méthode.</p></div>
          <div className="landing-footer-column"><strong>Plateforme</strong><a href="#features">Fonctionnalités</a><a href="#apercu">Aperçu</a><a href="#faq">Questions fréquentes</a></div>
          <div className="landing-footer-column"><strong>Votre espace</strong><Link to="/login">Se connecter</Link><Link to="/register">Créer un compte</Link></div>
          <div className="landing-footer-column"><strong>À retenir</strong><span>Les marchés comportent des risques.</span><span>Les performances passées ne préjugent pas des résultats futurs.</span></div>
        </div>
        <div className="landing-footer-bottom"><span>© {new Date().getFullYear()} TradeConnect</span><span>Outil de journalisation et d’analyse — ne constitue pas un conseil financier.</span></div>
      </footer>
      <button
        aria-label="Revenir en haut de la page"
        className={`landing-back-to-top${showBackToTop ? ' is-visible' : ''}`}
        onClick={() => window.scrollTo(0, 0)}
        tabIndex={showBackToTop ? 0 : -1}
        type="button"
      >
        <ArrowUp size={18} />
      </button>
    </main>
  );
}
