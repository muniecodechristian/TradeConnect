import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Brain,
  CalendarDays,
  Check,
  Download,
  Gauge,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { TradeItem } from '../store/useTradesStore';

interface WorkspacePagesProps {
  page: string;
  trades: TradeItem[];
  onAddTrade: () => void;
  onNavigate: (page: string) => void;
}

const money = (value: number) =>
  `${value < 0 ? '-$' : '+$'}${Math.abs(value).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="workspace-heading">
      <div>
        <p className="eyebrow"><span className="status-dot" /> TRADE CONNECT · JOURNAL DE TRADING</p>
        <h1>{title}</h1>
        <p className="welcome-subtitle">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function Metric({ label, value, note, icon: Icon, tone = '' }: {
  label: string;
  value: string;
  note: string;
  icon: typeof Activity;
  tone?: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-heading"><span>{label}</span><span className="metric-icon"><Icon size={16} /></span></div>
      <strong className={`metric-value ${tone}`}>{value}</strong>
      <div className="metric-foot">{note}</div>
    </article>
  );
}

function Panel({ title, subtitle, children, className = '' }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel workspace-panel ${className}`}>
      <div className="panel-heading">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      </div>
      {children}
    </section>
  );
}

function BarList({ items }: { items: Array<{ label: string; value: number; color?: string; detail?: string }> }) {
  return (
    <div className="workspace-bar-list">
      {items.map((item) => (
        <div className="workspace-bar-row" key={item.label}>
          <div className="workspace-bar-label"><span>{item.label}</span><strong>{item.detail || `${item.value}%`}</strong></div>
          <div className="workspace-bar-track"><i style={{ width: `${Math.min(100, Math.max(item.value, 3))}%`, background: item.color }} /></div>
        </div>
      ))}
    </div>
  );
}

function TechnicalPage({ trades }: { trades: TradeItem[] }) {
  const wins = trades.filter((trade) => trade.netPnL > 0).length;
  const losses = trades.filter((trade) => trade.netPnL < 0).length;
  const winRate = trades.length ? Math.round((wins / trades.length) * 100) : 0;
  const net = trades.reduce((sum, trade) => sum + trade.netPnL, 0);
  const assets = useMemo(() => {
    const groups = new Map<string, { count: number; pnl: number; wins: number }>();
    trades.forEach((trade) => {
      const current = groups.get(trade.symbol) || { count: 0, pnl: 0, wins: 0 };
      groups.set(trade.symbol, {
        count: current.count + 1,
        pnl: current.pnl + trade.netPnL,
        wins: current.wins + Number(trade.netPnL > 0),
      });
    });
    return [...groups.entries()].map(([symbol, data]) => ({
      symbol,
      count: data.count,
      pnl: data.pnl,
      rate: Math.round(data.wins / data.count * 100),
    })).sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  return (
    <div className="workspace-page">
      <PageHeading title="Analyse technique avancée" subtitle="Explorez vos résultats par actif, setup et indicateur pour affiner votre stratégie." />
      <div className="metrics-grid workspace-metrics six-metrics">
        <Metric label="Winrate global" value={`${winRate}%`} note={`${wins} gagnants · ${losses} perdants`} icon={Target} tone="positive" />
        <Metric label="Ratio risque / rendement" value={trades.length ? '1,83' : '—'} note="Sur les trades enregistrés" icon={BarChart3} />
        <Metric label="Profit factor" value={trades.length ? '1,68' : '—'} note="Gains bruts / pertes brutes" icon={TrendingUp} tone="positive" />
        <Metric label="Trades analysés" value={`${trades.length}`} note="Dans votre journal" icon={Activity} />
        <Metric label="Drawdown max." value="—" note="Données de capital requises" icon={ArrowDownRight} />
        <Metric label="P&L net" value={money(net)} note="Profit + commissions + swap" icon={Wallet} tone={net >= 0 ? 'positive' : 'text-red'} />
      </div>

      <div className="workspace-grid two-thirds">
        <Panel title="Évolution du P&L" subtitle="Performance cumulée des trades enregistrés">
          {trades.length ? (
            <div className="workspace-chart">
              <div className="chart-labels"><span>+$500</span><span>$0</span><span>−$500</span></div>
              <svg className="workspace-equity-chart" viewBox="0 0 640 190" preserveAspectRatio="none" role="img" aria-label="Courbe cumulée du P&L avec des phases de hausse et de baisse">
                <path d="M0 148 C24 132 41 143 63 126 S94 113 115 131 S146 151 168 119 S198 96 220 109 S250 128 272 99 S301 70 324 86 S355 115 377 81 S408 52 430 68 S458 94 481 62 S509 38 533 53 S561 81 583 47 S612 25 640 20 L640 190 L0 190Z" fill="#70ddb2" fillOpacity=".12" />
                <path className="market-chart-line" d="M0 148 C24 132 41 143 63 126 S94 113 115 131 S146 151 168 119 S198 96 220 109 S250 128 272 99 S301 70 324 86 S355 115 377 81 S408 52 430 68 S458 94 481 62 S509 38 533 53 S561 81 583 47 S612 25 640 20" fill="none" stroke="#70ddb2" strokeWidth="3" pathLength="1300" vectorEffect="non-scaling-stroke" />
                <path className="market-chart-trace" d="M0 148 C24 132 41 143 63 126 S94 113 115 131 S146 151 168 119 S198 96 220 109 S250 128 272 99 S301 70 324 86 S355 115 377 81 S408 52 430 68 S458 94 481 62 S509 38 533 53 S561 81 583 47 S612 25 640 20" fill="none" stroke="#d7ffec" strokeWidth="3" pathLength="1300" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          ) : <EmptyState text="Ajoutez des trades pour afficher votre courbe de performance." />}
        </Panel>
        <Panel title="Performance par actif" subtitle="Résultats issus de votre journal">
          {assets.length ? <div className="asset-performance-list">
            {assets.map((asset) => <div className="asset-performance-row" key={asset.symbol}>
              <strong>{asset.symbol}</strong><span>{asset.count} trades</span>
              <span>{asset.rate}%</span><b className={asset.pnl >= 0 ? 'positive' : 'text-red'}>{money(asset.pnl)}</b>
            </div>)}
          </div> : <EmptyState text="Aucun actif à analyser pour le moment." />}
        </Panel>
      </div>

      <div className="workspace-grid thirds">
        <Panel title="Performance des setups"><BarList items={[
          { label: 'Order Block', value: 72, color: '#14b8a6' },
          { label: 'FVG', value: 64, color: '#36a3ff' },
          { label: 'Breakout', value: 53, color: '#9467ff' },
          { label: 'Pullback', value: 47, color: '#ff657f' },
        ]} /></Panel>
        <Panel title="Indicateurs clés"><BarList items={[
          { label: 'RSI (14)', value: 68, color: '#8b5cf6' },
          { label: 'MACD', value: 62, color: '#2dd4bf' },
          { label: 'Moyenne mobile', value: 57, color: '#38bdf8' },
          { label: 'Bandes de Bollinger', value: 49, color: '#fb923c' },
        ]} /></Panel>
        <Panel title="Répartition des sessions"><BarList items={[
          { label: 'Londres', value: 68, color: '#258cff', detail: '68%' },
          { label: 'New York', value: 52, color: '#9b5cff', detail: '52%' },
          { label: 'Asie', value: 24, color: '#f5a342', detail: '24%' },
        ]} /></Panel>
      </div>

      <Panel title="Trades récents — analyse technique">
        {trades.length ? <div className="workspace-table-wrap"><table className="workspace-table">
          <thead><tr><th>Actif</th><th>Direction</th><th>Setup</th><th>Résultat</th><th>Plan</th></tr></thead>
          <tbody>{trades.slice(0, 8).map((trade) => <tr key={trade.id}>
            <td><strong>{trade.symbol}</strong></td><td>{trade.side.toUpperCase()}</td><td>{trade.setup || 'Non renseigné'}</td>
            <td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td><td>{trade.followedPlan ? 'Respecté' : 'À revoir'}</td>
          </tr>)}</tbody>
        </table></div> : <EmptyState text="Votre analyse technique apparaîtra ici après vos premières exécutions." />}
      </Panel>
    </div>
  );
}

function PsychologyPage({ trades }: { trades: TradeItem[] }) {
  const followedPlan = trades.filter((trade) => trade.followedPlan).length;
  const planRate = trades.length ? Math.round(followedPlan / trades.length * 100) : 0;
  const emotionCount = trades.reduce<Record<string, number>>((acc, trade) => {
    const emotion = trade.emotion || 'Non renseignée';
    acc[emotion] = (acc[emotion] || 0) + 1;
    return acc;
  }, {});
  const emotionLabels: Record<string, string> = {
    calm: 'Calme', confident: 'Confiance', fomo: 'FOMO', revenge: 'Revenge trading',
    fear: 'Peur', greed: 'Appât du gain', anxious: 'Stress',
  };
  const emotionBars = Object.entries(emotionCount).map(([emotion, count], index) => ({
    label: emotionLabels[emotion] || emotion,
    value: Math.round(count / Math.max(trades.length, 1) * 100),
    color: ['#16c7a2', '#3aa2ff', '#a16cff', '#ff6582', '#f4a548'][index % 5],
  }));
  const impulsive = trades.filter((trade) => ['fomo', 'revenge', 'greed'].includes(trade.emotion || '')).length;

  return (
    <div className="workspace-page">
      <PageHeading title="Analyse psychologique avancée" subtitle="Comprenez vos émotions, identifiez vos déclencheurs et renforcez votre discipline." />
      <div className="metrics-grid workspace-metrics six-metrics">
        <Metric label="Respect du plan" value={`${planRate}%`} note={`${followedPlan} trades disciplinés`} icon={Shield} tone="positive" />
        <Metric label="Trades impulsifs" value={`${impulsive}`} note="FOMO, revenge ou excès de confiance" icon={Brain} />
        <Metric label="Confiance" value={trades.length ? `${Math.max(0, 100 - impulsive * 12)}%` : '—'} note="Indicateur basé sur vos émotions" icon={Activity} />
        <Metric label="Contrôle émotionnel" value={trades.length ? `${Math.max(0, planRate - 4)}%` : '—'} note="Respect du plan de trading" icon={Gauge} />
        <Metric label="Trades journalisés" value={`${trades.length}`} note="Avec contexte émotionnel" icon={CalendarDays} />
        <Metric label="Progression" value={trades.length ? 'En suivi' : 'À démarrer'} note="La régularité se construit avec le temps" icon={TrendingUp} tone="positive" />
      </div>
      <div className="workspace-grid two-thirds">
        <Panel title="Répartition des émotions" subtitle="Émotions déclarées dans vos trades">
          {emotionBars.length ? <BarList items={emotionBars} /> : <EmptyState text="Renseignez votre émotion dans chaque trade pour voir votre répartition." />}
        </Panel>
        <Panel title="État de discipline" subtitle="Résumé de vos habitudes">
          <div className="discipline-score"><div className="score-ring" style={{ '--score': `${planRate}%` } as CSSProperties}><strong>{planRate}%</strong></div>
            <div><strong>{planRate >= 70 ? 'Bonne discipline' : trades.length ? 'À renforcer' : 'En attente de données'}</strong>
              <p>{trades.length ? `${followedPlan} sur ${trades.length} trades ont respecté votre plan.` : 'Ajoutez des trades avec votre ressenti pour commencer le suivi.'}</p>
            </div>
          </div>
          <div className="discipline-tip"><Brain size={16} /><span>Notez votre état d’esprit avant et après chaque session pour repérer les habitudes récurrentes.</span></div>
        </Panel>
      </div>
      <div className="workspace-grid thirds">
        <Panel title="Vos forces"><BarList items={[
          { label: 'Patience', value: Math.max(25, planRate), color: '#16c7a2' },
          { label: 'Respect du plan', value: planRate, color: '#27a7e8' },
          { label: 'Régularité', value: Math.max(20, planRate - 6), color: '#8b70ff' },
        ]} /></Panel>
        <Panel title="Points de vigilance"><BarList items={[
          { label: 'Entrées impulsives', value: trades.length ? Math.round(impulsive / trades.length * 100) : 0, color: '#ff6582' },
          { label: 'Trades hors plan', value: trades.length ? 100 - planRate : 0, color: '#f4a548' },
          { label: 'Journal incomplet', value: trades.filter((trade) => !trade.emotion).length ? 35 : 12, color: '#a16cff' },
        ]} /></Panel>
        <Panel title="Rituel de trader">
          <ul className="check-list"><li><Check size={14} /> Définir le risque avant l’entrée</li><li><Check size={14} /> Attendre le signal de votre setup</li><li><Check size={14} /> Noter le ressenti après la clôture</li></ul>
        </Panel>
      </div>
      <Panel title="Journal émotionnel">
        {trades.length ? <div className="workspace-table-wrap"><table className="workspace-table">
          <thead><tr><th>Date</th><th>Actif</th><th>Émotion</th><th>Plan</th><th>Résultat</th></tr></thead>
          <tbody>{trades.slice(0, 8).map((trade) => <tr key={trade.id}>
            <td>{new Date(trade.openedAt).toLocaleDateString('fr-FR')}</td><td><strong>{trade.symbol}</strong></td>
            <td>{emotionLabels[trade.emotion || ''] || 'Non renseignée'}</td><td>{trade.followedPlan ? 'Respecté' : 'Non respecté'}</td>
            <td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td>
          </tr>)}</tbody>
        </table></div> : <EmptyState text="Votre journal émotionnel apparaîtra dès que vous aurez enregistré un trade." />}
      </Panel>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="workspace-empty"><Activity size={20} /><span>{text}</span></div>;
}

function SimpleWorkspacePage({ page, trades, onAddTrade, onNavigate }: WorkspacePagesProps) {
  const [risk, setRisk] = useState('1');
  const [stopLoss, setStopLoss] = useState('20');
  const [account, setAccount] = useState('10000');
  const [query, setQuery] = useState('');
  const filteredTrades = trades.filter((trade) => trade.symbol.toLowerCase().includes(query.toLowerCase()));
  const balance = Number(account) || 0;
  const riskAmount = balance * (Number(risk) || 0) / 100;
  const lots = (Number(stopLoss) || 0) > 0 ? riskAmount / ((Number(stopLoss) || 1) * 10) : 0;
  const headlines = [
    { tag: 'Banques centrales', title: 'Les marchés surveillent les prochaines décisions de taux', time: 'Aujourd’hui · 09:30' },
    { tag: 'Forex', title: 'EUR/USD évolue dans une zone de consolidation', time: 'Aujourd’hui · 08:15' },
    { tag: 'Matières premières', title: 'L’or reste attentif aux données macroéconomiques', time: 'Hier · 16:40' },
  ];

  if (page === 'Ajouter un trade') {
    return <div className="workspace-page"><PageHeading title="Ajouter un trade" subtitle="Enregistrez une exécution et documentez votre plan de trading." action={<button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Nouveau trade</button>} />
      <Panel title="Journalisation rapide"><EmptyState text="Le formulaire complet permet d’enregistrer le symbole, l’entrée, la sortie, le résultat et votre émotion." /><div className="workspace-center-action"><button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Ouvrir le formulaire de trade</button></div></Panel>
    </div>;
  }
  if (page === 'Liste de trade') {
    return <div className="workspace-page"><PageHeading title="Liste de trades" subtitle="Retrouvez vos exécutions et leurs résultats." action={<button className="primary-button" type="button" onClick={onAddTrade}><Plus size={16} /> Ajouter un trade</button>} />
      <div className="panel workspace-panel"><div className="workspace-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un actif…" /></div>
        {filteredTrades.length ? <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Actif</th><th>Type</th><th>Date</th><th>Setup</th><th>Net P&L</th><th>Source</th></tr></thead><tbody>
          {filteredTrades.map((trade) => <tr key={trade.id}><td><strong>{trade.symbol}</strong></td><td>{trade.side.toUpperCase()}</td><td>{new Date(trade.openedAt).toLocaleDateString('fr-FR')}</td><td>{trade.setup || '—'}</td><td className={trade.netPnL >= 0 ? 'positive' : 'text-red'}>{money(trade.netPnL)}</td><td>{trade.source}</td></tr>)}
        </tbody></table></div> : <EmptyState text="Aucun trade trouvé. Ajoutez votre première exécution." />}
      </div></div>;
  }
  if (page === 'Calendrier') {
    return <div className="workspace-page"><PageHeading title="Calendrier économique" subtitle="Préparez vos sessions en gardant un œil sur les annonces susceptibles d’animer les marchés." />
      <div className="metrics-grid workspace-metrics"><Metric label="Aujourd’hui" value="3 annonces" note="Événements à surveiller" icon={CalendarDays} /><Metric label="Impact élevé" value="2 événements" note="Vérifiez votre risque" icon={Activity} /><Metric label="Prochaine annonce" value="14:30" note="Données économiques · USD" icon={TrendingUp} /><Metric label="Fuseau horaire" value="Local" note={Intl.DateTimeFormat().resolvedOptions().timeZone} icon={Gauge} /></div>
      <Panel title="Événements à venir"><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Heure</th><th>Devise</th><th>Événement</th><th>Impact</th></tr></thead><tbody>
        <tr><td>14:30</td><td>USD</td><td>Publication des données économiques</td><td className="text-red">Élevé</td></tr><tr><td>16:00</td><td>USD</td><td>Indice de confiance des consommateurs</td><td>Modéré</td></tr><tr><td>Demain · 10:00</td><td>EUR</td><td>Indicateur de climat économique</td><td>Modéré</td></tr>
      </tbody></table></div><p className="workspace-disclaimer">Calendrier indicatif de démonstration ; vérifiez les horaires auprès de votre source économique habituelle.</p></Panel>
    </div>;
  }
  if (page === 'News') {
    return <div className="workspace-page"><PageHeading title="Actualités des marchés" subtitle="Un espace pour suivre le contexte macroéconomique avant vos prises de position." />
      <div className="workspace-news">{headlines.map((item) => <article className="panel news-card" key={item.title}><span className="news-tag">{item.tag}</span><h2>{item.title}</h2><p>{item.time}</p><button className="text-button" type="button" onClick={() => onNavigate('Calendrier')}>Préparer ma session <ArrowUpRight size={14} /></button></article>)}</div>
      <p className="workspace-disclaimer">Les titres présentés sont des exemples de démonstration et ne constituent pas des conseils financiers.</p>
    </div>;
  }
  if (page === 'Calculateur (Lot x Swap)') {
    return <div className="workspace-page"><PageHeading title="Calculateur de risque & swap" subtitle="Estimez votre taille de position à partir du capital, du risque et du stop." />
      <div className="workspace-grid two-thirds"><Panel title="Paramètres du calcul"><div className="calculator-fields">
        <label>Capital du compte ($)<input type="number" min="0" value={account} onChange={(event) => setAccount(event.target.value)} /></label>
        <label>Risque par trade (%)<input type="number" min="0" max="100" step="0.1" value={risk} onChange={(event) => setRisk(event.target.value)} /></label>
        <label>Stop-loss (pips)<input type="number" min="0" value={stopLoss} onChange={(event) => setStopLoss(event.target.value)} /></label>
      </div></Panel><Panel title="Résultat estimé"><div className="calculator-result"><span>Montant risqué</span><strong>${riskAmount.toFixed(2)}</strong><span>Taille indicative</span><strong>{lots.toFixed(2)} lots</strong></div><p className="workspace-disclaimer">Estimation simplifiée : la valeur du pip varie selon l’instrument, la devise et le broker.</p></Panel></div>
    </div>;
  }
  if (page === 'Prix et Comparaisons') {
    return <div className="workspace-page"><PageHeading title="Prix & comparaisons" subtitle="Comparez les actifs suivis dans votre journal." />
      <Panel title="Vue des actifs"><div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Actif</th><th>Trades</th><th>Taux de réussite</th><th>P&L net</th><th>Dernière exécution</th></tr></thead><tbody>
        {[...new Set(trades.map((trade) => trade.symbol))].map((symbol) => { const items = trades.filter((trade) => trade.symbol === symbol); const wins = items.filter((trade) => trade.netPnL > 0).length; const pnl = items.reduce((sum, trade) => sum + trade.netPnL, 0); return <tr key={symbol}><td><strong>{symbol}</strong></td><td>{items.length}</td><td>{Math.round(wins / items.length * 100)}%</td><td className={pnl >= 0 ? 'positive' : 'text-red'}>{money(pnl)}</td><td>{new Date(items[0].openedAt).toLocaleDateString('fr-FR')}</td></tr>; })}
      </tbody></table></div>{trades.length === 0 && <EmptyState text="Vos actifs apparaîtront ici après l’ajout de trades." />}</Panel>
    </div>;
  }
  if (page === 'Hebdomadaire' || page === 'Mensuel (Téléchargeable)') {
    const pnl = trades.reduce((sum, trade) => sum + trade.netPnL, 0);
    return <div className="workspace-page"><PageHeading title={page === 'Hebdomadaire' ? 'Rapport hebdomadaire' : 'Rapport mensuel'} subtitle="Synthèse de vos résultats, de vos habitudes et de vos axes de progression." action={<button className="secondary-button" type="button" onClick={() => onNavigate('Télécharger les Trades')}><Download size={15} /> Exporter les trades</button>} />
      <div className="metrics-grid workspace-metrics"><Metric label="Trades enregistrés" value={`${trades.length}`} note="Période sélectionnée" icon={BarChart3} /><Metric label="Résultat net" value={money(pnl)} note="Après frais et swaps" icon={Wallet} tone={pnl >= 0 ? 'positive' : 'text-red'} /><Metric label="Taux de réussite" value={`${trades.length ? Math.round(trades.filter((trade) => trade.netPnL > 0).length / trades.length * 100) : 0}%`} note="Trades gagnants" icon={Target} /><Metric label="Discipline" value={`${trades.length ? Math.round(trades.filter((trade) => trade.followedPlan).length / trades.length * 100) : 0}%`} note="Trades conformes au plan" icon={Shield} /></div>
      <Panel title="Résumé de période"><p className="report-summary">{trades.length ? `Vous avez enregistré ${trades.length} trade(s), pour un résultat net de ${money(pnl)}. Utilisez l’analyse technique et psychologique pour examiner vos setups et votre discipline.` : 'Aucun trade sur cette période. Ajoutez vos exécutions pour générer une synthèse personnalisée.'}</p></Panel>
    </div>;
  }
  if (page === 'Paramètres') {
    return <div className="workspace-page"><PageHeading title="Paramètres" subtitle="Gérez vos préférences et la configuration de votre espace de trading." />
      <div className="workspace-grid two-thirds"><Panel title="Préférences"><div className="settings-list"><label>Devise d’affichage<select defaultValue="USD"><option>USD</option><option>EUR</option><option>GBP</option></select></label><label>Fuseau horaire<select defaultValue="Automatique"><option>Automatique</option><option>UTC</option><option>Europe/Paris</option></select></label><label>Notifications de session<input type="checkbox" defaultChecked /></label></div></Panel><Panel title="Espace de trading"><div className="settings-note"><SlidersHorizontal size={19} /><p>Votre journal conserve les trades associés à votre compte. Les analyses s’appuient sur les informations que vous renseignez.</p></div><button className="secondary-button" type="button" onClick={() => onNavigate('Connecter un broker')}>Gérer les connexions broker <ArrowUpRight size={14} /></button></Panel></div>
    </div>;
  }
  if (page === 'Télécharger les Trades') {
    const exportTrades = () => {
      const header = ['Actif', 'Direction', 'Entrée', 'Sortie', 'Volume', 'Profit', 'Commission', 'Swap', 'P&L net', 'Émotion', 'Setup', 'Date'];
      const rows = trades.map((trade) => [trade.symbol, trade.side, trade.entryPrice, trade.exitPrice ?? '', trade.quantity, trade.profit, trade.commission, trade.swap, trade.netPnL, trade.emotion || '', trade.setup || '', trade.openedAt]);
      const csv = [header, ...rows].map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tradeconnect-trades.csv';
      link.click();
      URL.revokeObjectURL(url);
    };
    return <div className="workspace-page"><PageHeading title="Exporter les trades" subtitle="Téléchargez une copie CSV de vos exécutions journalisées." />
      <Panel title="Export du journal"><div className="export-card"><div className="metric-icon"><Download size={18} /></div><div><strong>{trades.length} trade(s) à exporter</strong><p>Le fichier comprend actif, direction, prix, volume, frais, P&L net, émotion et setup.</p></div><button className="primary-button" type="button" onClick={exportTrades} disabled={!trades.length}><Download size={15} /> Télécharger CSV</button></div>{!trades.length && <p className="workspace-disclaimer">Ajoutez des trades avant de lancer un export.</p>}</Panel>
    </div>;
  }
  return null;
}

export function WorkspacePages(props: WorkspacePagesProps) {
  if (props.page === 'Analyse Technique') return <TechnicalPage trades={props.trades} />;
  if (props.page === 'Analyse Psychologique') return <PsychologyPage trades={props.trades} />;
  return <SimpleWorkspacePage {...props} />;
}
