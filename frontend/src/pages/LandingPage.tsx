import {
  Activity,
  ArrowDownRight,
  ArrowRight,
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
    icon: Sparkles,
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
          <div className="preview-panel-heading"><span>Évolution du P&amp;L</span><small>Résultats enregistrés</small></div>
          <div className="preview-chart">
            <div className="preview-chart-lines"><i /><i /><i /><i /></div>
            <svg viewBox="0 0 640 180" preserveAspectRatio="none" role="img" aria-label="Illustration d’une courbe de performance">
              <defs><linearGradient id="previewFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#69ddba" stopOpacity=".32" /><stop offset="100%" stopColor="#69ddba" stopOpacity="0" /></linearGradient></defs>
              <path d="M0 148 C38 132 48 146 84 120 S135 135 166 106 S211 126 253 87 S306 108 337 72 S378 87 420 55 S465 76 501 48 S550 59 580 30 S617 40 640 15 L640 180 L0 180Z" fill="url(#previewFill)" />
              <path d="M0 148 C38 132 48 146 84 120 S135 135 166 106 S211 126 253 87 S306 108 337 72 S378 87 420 55 S465 76 501 48 S550 59 580 30 S617 40 640 15" fill="none" stroke="#66dfb8" strokeWidth="3" vectorEffect="non-scaling-stroke" />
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

export function LandingPage() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Brand />
        <nav aria-label="Navigation du site" className="landing-nav">
          <a href="#features">Fonctionnalités</a>
          <a href="#apercu">Aperçu</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="landing-header-actions">
          <Link className="landing-login-link" to="/login">Se connecter</Link>
          <Link className="landing-header-cta" to="/register">Créer un compte <ArrowRight size={14} /></Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-grid-texture" />
        <div className="landing-hero-orbit landing-hero-orbit-one" />
        <div className="landing-hero-orbit landing-hero-orbit-two" />
        <div className="landing-hero-content">
          <div className="landing-pill"><span /> JOURNAL DE TRADING · ANALYSE · DISCIPLINE</div>
          <h1>Votre trading mérite<br />mieux qu’un <span>tableur.</span></h1>
          <p>Un espace clair pour suivre vos trades, comprendre vos habitudes et progresser avec méthode. Vos données, votre rythme, votre plan.</p>
          <div className="landing-hero-actions">
            <Link className="landing-button landing-button-light" to="/register">Commencer gratuitement <ArrowRight size={16} /></Link>
            <a className="landing-button landing-button-quiet" href="#apercu">Découvrir la plateforme <ChevronDown size={15} /></a>
          </div>
          <div className="landing-trust-note"><ShieldCheck size={14} /> Un journal construit autour de vos décisions, pas de promesses de gains.</div>
        </div>
        <a aria-label="Découvrir les fonctionnalités" className="landing-scroll-cue" href="#features"><span /> DéFILER POUR DÉCOUVRIR</a>
      </section>

      <section aria-labelledby="markets-title" className="landing-markets">
        <div className="landing-section-kicker">UN SEUL ESPACE POUR VOTRE JOURNAL</div>
        <h2 id="markets-title">Gardez vos marchés et vos décisions en perspective.</h2>
        <div className="landing-market-list">
          <div><span className="market-symbol market-gold">Au</span><strong>XAUUSD</strong><small>Or</small></div>
          <div><span className="market-symbol market-euro">€</span><strong>EURUSD</strong><small>Forex</small></div>
          <div><span className="market-symbol market-pound">£</span><strong>GBPUSD</strong><small>Forex</small></div>
          <div><span className="market-symbol market-index"><BarChart3 size={16} /></span><strong>NAS100</strong><small>Indices</small></div>
          <div><span className="market-symbol market-bitcoin">₿</span><strong>BTCUSD</strong><small>Crypto</small></div>
        </div>
      </section>

      <section aria-labelledby="features-title" className="landing-section landing-features-section" id="features">
        <div className="landing-section-heading">
          <div className="landing-pill"><Sparkles size={12} /> PENSÉ POUR LES TRADERS</div>
          <h2 id="features-title">Une meilleure lecture<br />de vos propres trades.</h2>
          <p>Du journal quotidien à l’analyse de vos habitudes, rassemblez l’essentiel pour faire le point sur votre processus.</p>
        </div>
        <div className="landing-feature-grid">
          {features.map(({ icon: Icon, title, description, className }, index) => (
            <article className={`landing-feature-card ${className}`} key={title}>
              <div className="landing-feature-top"><span className="landing-feature-icon"><Icon size={17} /></span><span className="landing-feature-index">0{index + 1}</span></div>
              <h3>{title}</h3>
              <p>{description}</p>
              <div aria-hidden="true" className="landing-feature-visual">
                {index === 0 && <div className="feature-mini-chart"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>}
                {index === 1 && <div className="feature-emotions"><span>Calme <b>72%</b></span><i><em style={{ width: '72%' }} /></i><span>Confiance <b>64%</b></span><i><em style={{ width: '64%' }} /></i><span>FOMO <b>18%</b></span><i><em style={{ width: '18%' }} /></i></div>}
                {index === 2 && <div className="feature-risk-ring"><div><ShieldCheck size={20} /><span>Risque suivi</span></div></div>}
                {index === 3 && <div className="feature-ai-note"><Sparkles size={15} /><span>Votre discipline progresse quand vous suivez votre plan.</span></div>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="overview-title" className="landing-showcase" id="apercu">
        <div className="landing-showcase-copy">
          <div className="landing-pill"><Activity size={12} /> VOTRE ESPACE DE TRADING</div>
          <h2 id="overview-title">Le contexte complet.<br /><span>Sans perdre le fil.</span></h2>
          <p>Une vue d’ensemble de votre P&amp;L, de vos trades et de vos habitudes. Passez du résumé à l’analyse détaillée quand vous en avez besoin.</p>
          <ul><li><Check size={14} /> Journal et historique de trades</li><li><Check size={14} /> Analyses technique et psychologique</li><li><Check size={14} /> Export CSV de vos données</li></ul>
          <Link className="landing-button landing-button-light" to="/register">Créer mon espace <ArrowRight size={16} /></Link>
        </div>
        <DashboardPreview />
      </section>

      <section aria-labelledby="process-title" className="landing-process">
        <div className="landing-section-heading">
          <div className="landing-pill"><Target size={12} /> SIMPLE ET CONCRET</div>
          <h2 id="process-title">De l’exécution à la réflexion.</h2>
          <p>Un rituel simple pour transformer votre historique en observations utiles.</p>
        </div>
        <div className="landing-process-grid">
          <article><span>01</span><Activity size={19} /><h3>Journalisez</h3><p>Ajoutez vos trades et notez votre setup, votre plan et votre ressenti.</p></article>
          <article><span>02</span><TrendingUp size={19} /><h3>Analysez</h3><p>Relisez vos résultats par actif, période et habitudes d’exécution.</p></article>
          <article><span>03</span><ArrowUpRight size={19} /><h3>Ajustez</h3><p>Identifiez des pistes de progression et revenez à votre plan de trading.</p></article>
        </div>
      </section>

      <section aria-labelledby="faq-title" className="landing-faq" id="faq">
        <div className="landing-faq-heading">
          <div className="landing-pill"><CircleHelp size={12} /> QUESTIONS FRÉQUENTES</div>
          <h2 id="faq-title">Des questions ?<br />Commençons par là.</h2>
          <p>TradeConnect est un journal et un outil d’analyse. Il ne garantit pas de résultat financier.</p>
          <Link className="landing-button landing-button-outline" to="/register">Découvrir TradeConnect <ArrowRight size={15} /></Link>
        </div>
        <div className="landing-faq-list">
          {faqs.map(({ question, answer }) => <details key={question}><summary>{question}<ChevronDown size={16} /></summary><p>{answer}</p></details>)}
        </div>
      </section>

      <section className="landing-cta">
        <div className="landing-cta-glow" />
        <div className="landing-pill"><Sparkles size={12} /> VOTRE PROCHAIN TRADE COMMENCE ICI</div>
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
        <div className="landing-footer-bottom"><span>© {new Date().getFullYear()} TradeConnect</span><span>Outil de journalisation et d’analyse — ne constitue pas un conseil financier.</span><a href="#top" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Retour en haut <ArrowDownRight size={13} /></a></div>
      </footer>
    </main>
  );
}
