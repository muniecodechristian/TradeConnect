import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  CalendarDays,
  Check,
  Clock3,
  Edit3,
  Globe2,
  LockKeyhole,
  Save,
  ShieldCheck,
  Target,
  TrendingUp,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';
import { useTradesStore } from '../store/useTradesStore';

const PROFILE_STORAGE_KEY = 'tradeconnect-trader-profile';

type TraderProfile = {
  displayName: string;
  bio: string;
  tradingStyle: string;
  primaryMarket: string;
  timezone: string;
};

const defaultProfile: TraderProfile = {
  displayName: '',
  bio: '',
  tradingStyle: 'Intraday',
  primaryMarket: 'Forex',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
};

function readProfile(): TraderProfile {
  try {
    const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!savedProfile) return defaultProfile;

    const parsed: unknown = JSON.parse(savedProfile);
    if (!parsed || typeof parsed !== 'object') return defaultProfile;
    const candidate = parsed as Partial<TraderProfile>;
    return {
      displayName: typeof candidate.displayName === 'string' ? candidate.displayName : '',
      bio: typeof candidate.bio === 'string' ? candidate.bio : '',
      tradingStyle: typeof candidate.tradingStyle === 'string' ? candidate.tradingStyle : defaultProfile.tradingStyle,
      primaryMarket: typeof candidate.primaryMarket === 'string' ? candidate.primaryMarket : defaultProfile.primaryMarket,
      timezone: typeof candidate.timezone === 'string' ? candidate.timezone : defaultProfile.timezone,
    };
  } catch {
    return defaultProfile;
  }
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase() ?? '')
    .join('') || 'TC';
}

function money(value: number) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value);
}

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const trades = useTradesStore((state) => state.trades);
  const shouldReduceMotion = useReducedMotion();
  const [profile, setProfile] = useState<TraderProfile>(() => readProfile());
  const [draft, setDraft] = useState<TraderProfile>(profile);
  const [isEditing, setIsEditing] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (profile.displayName || !user?.displayName) return;
    const next = { ...profile, displayName: user.displayName };
    setProfile(next);
    setDraft(next);
  }, [profile, user?.displayName]);

  const stats = useMemo(() => {
    const closedTrades = trades.filter((trade) => trade.closedAt || trade.exitPrice !== undefined);
    const wins = closedTrades.filter((trade) => trade.netPnL > 0).length;
    const pnl = closedTrades.reduce((total, trade) => total + trade.netPnL, 0);
    const bestAsset = Object.entries(closedTrades.reduce<Record<string, number>>((counts, trade) => {
      counts[trade.symbol] = (counts[trade.symbol] ?? 0) + 1;
      return counts;
    }, {})).sort((first, second) => second[1] - first[1])[0]?.[0];
    const firstTradeDate = closedTrades
      .map((trade) => new Date(trade.openedAt).getTime())
      .filter(Number.isFinite)
      .sort((first, second) => first - second)[0];

    return {
      total: closedTrades.length,
      winRate: closedTrades.length ? (wins / closedTrades.length) * 100 : null,
      pnl,
      bestAsset,
      firstTradeDate,
    };
  }, [trades]);

  const displayName = profile.displayName || user?.displayName || 'Trader TradeConnect';
  const accountPlan = user?.plan === 'pro' ? 'TradeConnect Pro' : 'Plan découverte';

  const saveProfile = () => {
    setSaveError('');
    setSaveMessage('');
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(draft));
      setProfile(draft);
      setIsEditing(false);
      setSaveMessage('Profil enregistré sur cet appareil.');
    } catch {
      setSaveError('Impossible d’enregistrer le profil dans le stockage local de cet appareil.');
    }
  };

  const cancelEditing = () => {
    setDraft(profile);
    setIsEditing(false);
    setSaveError('');
    setSaveMessage('');
  };

  const animation = shouldReduceMotion
    ? {}
    : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };

  return (
    <section aria-labelledby="trader-profile-title" className="trader-profile-page">
      <motion.header className="trader-profile-heading" {...animation}>
        <div>
          <p className="trader-profile-eyebrow"><span /> ESPACE PERSONNEL</p>
          <h1 id="trader-profile-title">Mon profil</h1>
          <p>Votre identité de trader, vos préférences et un aperçu de votre journal.</p>
        </div>
        {!isEditing ? (
          <button className="trader-profile-primary-button" onClick={() => { setDraft(profile); setIsEditing(true); setSaveMessage(''); }} type="button">
            <Edit3 size={15} /> Modifier le profil
          </button>
        ) : (
          <div className="trader-profile-heading-actions">
            <button className="trader-profile-secondary-button" onClick={cancelEditing} type="button"><X size={15} /> Annuler</button>
            <button className="trader-profile-primary-button" onClick={saveProfile} type="button"><Save size={15} /> Enregistrer</button>
          </div>
        )}
      </motion.header>

      {(saveMessage || saveError) && (
        <div className={`trader-profile-feedback${saveError ? ' is-error' : ''}`} role={saveError ? 'alert' : 'status'}>
          {saveError ? <X size={15} /> : <Check size={15} />}
          {saveError || saveMessage}
        </div>
      )}

      <motion.section aria-label="Résumé du profil" className="trader-profile-hero" {...animation}>
        <div className="trader-profile-hero-main">
          <div aria-label={`Avatar de ${displayName}`} className="trader-profile-avatar">{initials(displayName)}</div>
          <div className="trader-profile-identity">
            <div className="trader-profile-name-row">
              <h2>{displayName}</h2>
              {isAuthenticated && <span className="trader-profile-verified"><BadgeCheck size={14} /> Compte connecté</span>}
            </div>
            <p>{user?.email || 'Connectez-vous pour synchroniser les informations de votre compte.'}</p>
            <div className="trader-profile-tags">
              <span><Target size={13} /> {profile.tradingStyle}</span>
              <span><Globe2 size={13} /> {profile.primaryMarket}</span>
              <span><Clock3 size={13} /> {profile.timezone}</span>
            </div>
          </div>
        </div>
        <div className="trader-profile-plan">
          <span className="trader-profile-plan-icon"><Wallet size={17} /></span>
          <div><small>FORMULE</small><strong>{accountPlan}</strong></div>
          <ArrowUpRight size={15} />
        </div>
      </motion.section>

      <div className="trader-profile-main-grid">
        <motion.section aria-labelledby="trader-profile-details-title" className="trader-profile-card trader-profile-details" {...animation}>
          <div className="trader-profile-card-heading">
            <div><span className="trader-profile-heading-icon"><UserRound size={16} /></span><div><h2 id="trader-profile-details-title">Identité de trading</h2><p>Quelques repères pour personnaliser votre espace.</p></div></div>
            <span className="trader-profile-private-label"><LockKeyhole size={12} /> Privé</span>
          </div>
          {isEditing ? (
            <div className="trader-profile-form">
              <label>Nom affiché<input maxLength={60} onChange={(event) => setDraft({ ...draft, displayName: event.target.value })} placeholder="Votre nom de trader" value={draft.displayName} /></label>
              <label>Style de trading<select onChange={(event) => setDraft({ ...draft, tradingStyle: event.target.value })} value={draft.tradingStyle}><option>Intraday</option><option>Scalping</option><option>Swing</option><option>Position</option><option>À définir</option></select></label>
              <label>Marché principal<select onChange={(event) => setDraft({ ...draft, primaryMarket: event.target.value })} value={draft.primaryMarket}><option>Forex</option><option>Indices</option><option>Actions</option><option>Matières premières</option><option>Crypto</option><option>Multi-marchés</option></select></label>
              <label>Fuseau horaire<input maxLength={80} onChange={(event) => setDraft({ ...draft, timezone: event.target.value })} value={draft.timezone} /></label>
              <label className="trader-profile-bio-field">Ma philosophie<textarea maxLength={240} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} placeholder="Décrivez votre approche, vos objectifs ou vos règles de discipline…" rows={3} value={draft.bio} /><small>{draft.bio.length}/240</small></label>
            </div>
          ) : (
            <div className="trader-profile-detail-list">
              <div><span>Style</span><strong>{profile.tradingStyle}</strong></div>
              <div><span>Marché suivi</span><strong>{profile.primaryMarket}</strong></div>
              <div><span>Fuseau horaire</span><strong>{profile.timezone}</strong></div>
              <div className="trader-profile-bio"><span>Ma philosophie</span><p>{profile.bio || 'Ajoutez quelques mots sur votre approche et les règles qui guident vos décisions.'}</p></div>
            </div>
          )}
        </motion.section>

        <motion.section aria-labelledby="trader-profile-security-title" className="trader-profile-card trader-profile-security" {...animation}>
          <div className="trader-profile-card-heading">
            <div><span className="trader-profile-heading-icon"><ShieldCheck size={16} /></span><div><h2 id="trader-profile-security-title">Compte & confidentialité</h2><p>État de votre espace personnel.</p></div></div>
          </div>
          <div className="trader-profile-security-status">
            <span className={isAuthenticated ? 'is-connected' : 'is-preview'}><span />{isAuthenticated ? 'Session synchronisée' : 'Mode aperçu'}</span>
            <p>{isAuthenticated ? 'Votre compte est connecté à TradeConnect.' : 'Les modifications de profil restent enregistrées sur cet appareil.'}</p>
          </div>
          <div className="trader-profile-security-row"><span><LockKeyhole size={14} /> Adresse e-mail</span><strong>{user?.email || 'Non connectée'}</strong></div>
          <div className="trader-profile-security-row"><span><BadgeCheck size={14} /> Connexion broker</span><strong>{user?.hasWebhookSecret ? 'Configurée' : 'À connecter'}</strong></div>
          <div className="trader-profile-security-note"><ShieldCheck size={15} /><span>Vos informations de profil sont privées et ne sont pas publiées comme un profil social.</span></div>
        </motion.section>
      </div>

      <section aria-label="Résumé du journal de trading" className="trader-profile-stats">
        {[
          { label: 'Trades clôturés', value: stats.total ? stats.total.toLocaleString('fr-FR') : '—', note: stats.total ? 'Dans les données chargées' : 'Aucune donnée chargée', icon: BarChart3, tone: '' },
          { label: 'Taux de réussite', value: stats.winRate === null ? '—' : `${stats.winRate.toFixed(1)}%`, note: 'Sur les trades clôturés', icon: Target, tone: '' },
          { label: 'P&L net', value: stats.total ? money(stats.pnl) : '—', note: stats.total ? 'Somme des résultats nets' : 'Ajoutez des trades au journal', icon: stats.pnl >= 0 ? TrendingUp : ArrowDownRight, tone: stats.total ? (stats.pnl >= 0 ? 'is-positive' : 'is-negative') : '' },
          { label: 'Actif le plus tradé', value: stats.bestAsset || '—', note: stats.bestAsset ? 'Dans le journal chargé' : 'En attente de trades', icon: CalendarDays, tone: '' },
        ].map(({ label, value, note, icon: Icon, tone }) => (
          <motion.article className="trader-profile-stat-card" key={label} {...animation}>
            <div className="trader-profile-stat-top"><span>{label}</span><Icon size={16} /></div>
            <strong className={tone}>{value}</strong>
            <small>{note}</small>
          </motion.article>
        ))}
      </section>

      <motion.section aria-label="Progression du journal" className="trader-profile-progress-card" {...animation}>
        <div className="trader-profile-progress-icon"><TrendingUp size={18} /></div>
        <div className="trader-profile-progress-copy">
          <strong>{stats.firstTradeDate ? `Votre journal a commencé le ${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(stats.firstTradeDate)}.` : 'Construisez une routine, un trade à la fois.'}</strong>
          <p>{stats.total ? 'Prenez le temps de revoir vos résultats et de noter ce que vous souhaitez améliorer à la prochaine session.' : 'Ajoutez vos premiers trades pour faire apparaître ici un résumé fidèle de votre activité.'}</p>
        </div>
        <span className="trader-profile-progress-badge"><ArrowUpRight size={14} /> Suivi personnel</span>
      </motion.section>
    </section>
  );
}
