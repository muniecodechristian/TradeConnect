import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Bell,
  Bookmark,
  CalendarDays,
  Check,
  ChevronDown,
  Heart,
  ImagePlus,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UsersRound,
} from 'lucide-react';
import './CommunitiesPage.css';

type CommunityPost = {
  id: string;
  author: string;
  initials: string;
  handle: string;
  time: string;
  instrument: string;
  body: string;
  likes: number;
  comments: number;
  tone: 'silver' | 'dark' | 'light';
};

const examplePosts: CommunityPost[] = [
  {
    id: 'eurusd-plan',
    author: 'Lina Moreau',
    initials: 'LM',
    handle: '@lina.trades',
    time: 'Il y a 18 min',
    instrument: 'EURUSD',
    body: 'Je surveille la zone de liquidité de la session de Londres. Pas d’entrée sans confirmation sur le retest : le plan avant l’impulsion.',
    likes: 24,
    comments: 6,
    tone: 'silver',
  },
  {
    id: 'gold-review',
    author: 'Noah Benali',
    initials: 'NB',
    handle: '@noah.market',
    time: 'Il y a 42 min',
    instrument: 'XAUUSD',
    body: 'Revue du trade du matin : j’ai réduit le risque après la première réaction. Le journal m’aide à rester discipliné quand la volatilité augmente.',
    likes: 17,
    comments: 3,
    tone: 'dark',
  },
  {
    id: 'risk-note',
    author: 'Maya Chen',
    initials: 'MC',
    handle: '@maya.risk',
    time: 'Il y a 1 h',
    instrument: 'GESTION DU RISQUE',
    body: 'Petit rappel : définir l’invalidation avant l’entrée change complètement la qualité d’une décision. Quelle règle vous aide le plus à éviter le revenge trading ?',
    likes: 31,
    comments: 11,
    tone: 'light',
  },
];

const conversations = [
  { initials: 'AM', name: 'Adam M.', preview: 'Bien vu pour le niveau…', online: true },
  { initials: 'SB', name: 'Sarah B.', preview: 'Tu as gardé le même risque ?', online: true },
  { initials: 'JR', name: 'Julien R.', preview: 'Merci pour la revue !', online: false },
];

const upcomingEvents = [
  { time: 'Aujourd’hui · 14:30', title: 'Revue de marché', detail: 'Session en direct · 12 participants' },
  { time: 'Demain · 18:00', title: 'Atelier gestion du risque', detail: 'Atelier communautaire' },
];

export default function CommunitiesPage() {
  const [posts, setPosts] = useState(examplePosts);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState<'Pour vous' | 'Suivis' | 'Récents'>('Pour vous');
  const [search, setSearch] = useState('');
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [followedGroups, setFollowedGroups] = useState<Set<string>>(new Set());

  const visiblePosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts.filter((post) => (
      !query
      || post.author.toLowerCase().includes(query)
      || post.instrument.toLowerCase().includes(query)
      || post.body.toLowerCase().includes(query)
    ));
  }, [posts, search]);

  function publishPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;

    setPosts((current) => [{
      id: `local-${Date.now()}`,
      author: 'Vous',
      initials: 'VO',
      handle: '@vous',
      time: 'À l’instant',
      instrument: 'DISCUSSION',
      body,
      likes: 0,
      comments: 0,
      tone: 'light',
    }, ...current]);
    setDraft('');
    setFilter('Récents');
  }

  function toggleLike(postId: string) {
    setLikedPosts((current) => {
      const next = new Set(current);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  }

  function toggleFollow(group: string) {
    setFollowedGroups((current) => {
      const next = new Set(current);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  }

  return (
    <section className="tc-community-page" aria-label="Communautés de traders">
      <header className="tc-community-heading">
        <div>
          <p className="tc-community-eyebrow"><span /> TRADECONNECT · RÉSEAU TRADER</p>
          <h1>Communautés</h1>
          <p>Partagez vos analyses, échangez avec d’autres traders et progressez ensemble.</p>
        </div>
        <div className="tc-community-heading-actions">
          <button type="button" className="tc-community-icon-button" aria-label="Notifications">
            <Bell size={17} />
          </button>
          <button
            type="button"
            className="tc-community-primary"
            onClick={() => document.getElementById('community-composer')?.focus()}
          >
            <Plus size={16} /> Nouvelle publication
          </button>
        </div>
      </header>

      <div className="tc-community-demo-note">
        <Sparkles size={14} />
        <span>Aperçu de la communauté : les publications affichées sont des exemples et les vôtres restent locales.</span>
      </div>

      <div className="tc-community-grid">
        <aside className="tc-community-left">
          <section className="tc-community-card tc-community-profile">
            <div className="tc-community-profile-row">
              <span className="tc-community-avatar tc-community-avatar-large">TC</span>
              <div><strong>Votre espace</strong><span>@votre.profil</span></div>
              <ShieldCheck size={15} />
            </div>
            <p>Votre profil de trader, vos échanges et vos communautés suivies.</p>
            <div className="tc-community-profile-stats">
              <div><strong>0</strong><span>Abonnés</span></div>
              <div><strong>{followedGroups.size}</strong><span>Groupes suivis</span></div>
              <div><strong>{posts.filter((post) => post.author === 'Vous').length}</strong><span>Posts</span></div>
            </div>
          </section>

          <nav className="tc-community-card tc-community-nav" aria-label="Navigation des communautés">
            <button type="button" className="is-active"><UsersRound size={16} /> Fil d’actualité</button>
            <button type="button"><MessageCircle size={16} /> Discussions <span className="tc-community-count">3</span></button>
            <button type="button"><CalendarDays size={16} /> Événements</button>
            <button type="button"><Bookmark size={16} /> Enregistrés</button>
          </nav>

          <section className="tc-community-card tc-community-groups">
            <div className="tc-community-section-title">
              <div><span>COMMUNAUTÉS</span><strong>Vos espaces</strong></div>
              <button type="button" aria-label="Découvrir les communautés"><ArrowUpRight size={15} /></button>
            </div>
            {[
              { name: 'Forex & Price Action', initials: 'FX', people: 'Analyse des paires majeures' },
              { name: 'Gold Traders', initials: 'AU', people: 'Or · XAUUSD' },
              { name: 'Trading Psychology', initials: 'TP', people: 'Discipline et habitudes' },
            ].map((group) => {
              const isFollowed = followedGroups.has(group.name);
              return (
                <div className="tc-community-group" key={group.name}>
                  <span className="tc-community-group-mark">{group.initials}</span>
                  <div><strong>{group.name}</strong><span>{group.people}</span></div>
                  <button
                    type="button"
                    aria-label={`${isFollowed ? 'Ne plus suivre' : 'Suivre'} ${group.name}`}
                    aria-pressed={isFollowed}
                    onClick={() => toggleFollow(group.name)}
                  >
                    {isFollowed ? <Check size={14} /> : <Plus size={14} />}
                  </button>
                </div>
              );
            })}
            <button className="tc-community-text-link" type="button">Explorer les communautés <ArrowUpRight size={13} /></button>
          </section>
        </aside>

        <main className="tc-community-feed">
          <section className="tc-community-card tc-community-stories" aria-label="Traders à découvrir">
            <div className="tc-community-section-title">
              <div><span>RÉSEAU</span><strong>À découvrir</strong></div>
              <button type="button" aria-label="Voir tous les traders"><ArrowUpRight size={15} /></button>
            </div>
            <div className="tc-community-story-list">
              {[
                { initials: 'LM', name: 'Lina', active: true },
                { initials: 'NB', name: 'Noah', active: false },
                { initials: 'MC', name: 'Maya', active: true },
                { initials: 'JR', name: 'Julien', active: false },
                { initials: 'AS', name: 'Amine', active: true },
                { initials: 'SK', name: 'Sara', active: false },
              ].map((person) => (
                <button className="tc-community-story" type="button" key={person.name}>
                  <span className={`tc-community-story-ring${person.active ? ' is-active' : ''}`}>
                    <span className="tc-community-avatar">{person.initials}</span>
                  </span>
                  <span>{person.name}</span>
                </button>
              ))}
            </div>
          </section>

          <form className="tc-community-card tc-community-composer" onSubmit={publishPost}>
            <div className="tc-community-composer-top">
              <span className="tc-community-avatar">TC</span>
              <textarea
                id="community-composer"
                aria-label="Écrire une publication"
                maxLength={500}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Partagez une idée de marché ou une leçon de trading…"
                value={draft}
                rows={2}
              />
              <button type="submit" className="tc-community-primary" disabled={!draft.trim()}>
                Publier <Send size={14} />
              </button>
            </div>
            <div className="tc-community-composer-bottom">
              <span><ImagePlus size={15} /> Ajouter une image</span>
              <span><TrendingUp size={15} /> Ajouter un actif</span>
              <span className="tc-community-char-count">{draft.length}/500</span>
            </div>
          </form>

          <section className="tc-community-feed-controls">
            <div className="tc-community-tabs" role="tablist" aria-label="Fil de publications">
              {(['Pour vous', 'Suivis', 'Récents'] as const).map((tab) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === tab}
                  className={filter === tab ? 'is-active' : ''}
                  key={tab}
                  onClick={() => setFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
            <label className="tc-community-search">
              <Search size={15} />
              <input
                aria-label="Rechercher dans les publications"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher"
                value={search}
              />
            </label>
            <button type="button" className="tc-community-filter-button" aria-label="Filtres"><SlidersHorizontal size={15} /></button>
          </section>

          <div className="tc-community-post-list">
            {visiblePosts.map((post) => {
              const isLiked = likedPosts.has(post.id);
              return (
                <article className="tc-community-card tc-community-post" key={post.id}>
                  <div className="tc-community-post-head">
                    <span className="tc-community-avatar">{post.initials}</span>
                    <div className="tc-community-post-author">
                      <strong>{post.author} <ShieldCheck size={13} /></strong>
                      <span>{post.handle} · {post.time}</span>
                    </div>
                    <button className="tc-community-more" type="button" aria-label="Plus d’options"><MoreHorizontal size={18} /></button>
                  </div>
                  <div className="tc-community-post-copy">
                    <span className="tc-community-instrument">{post.instrument}</span>
                    <p>{post.body}</p>
                  </div>
                  <div className={`tc-community-post-visual is-${post.tone}`} aria-label={`Illustration de marché ${post.instrument}`}>
                    <div className="tc-community-visual-grid" />
                    <div className="tc-community-visual-copy">
                      <span>TRADE NOTES</span>
                      <strong>{post.instrument}</strong>
                      <small>Plan · Patience · Exécution</small>
                    </div>
                    <div className="tc-community-visual-chart" aria-hidden="true">
                      {[35, 48, 41, 58, 52, 68, 61, 76, 65, 82, 72, 91].map((height, index) => (
                        <i key={`${post.id}-${index}`} style={{ height: `${height}%` }} />
                      ))}
                    </div>
                  </div>
                  <div className="tc-community-post-actions">
                    <button
                      type="button"
                      className={isLiked ? 'is-liked' : ''}
                      aria-pressed={isLiked}
                      onClick={() => toggleLike(post.id)}
                    >
                      <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} /> {post.likes + (isLiked ? 1 : 0)}
                    </button>
                    <button type="button"><MessageCircle size={16} /> {post.comments} commentaires</button>
                    <button type="button"><Share2 size={15} /> Partager</button>
                    <button type="button" className="tc-community-save" aria-label="Enregistrer la publication"><Bookmark size={15} /></button>
                  </div>
                </article>
              );
            })}
            {visiblePosts.length === 0 && (
              <div className="tc-community-card tc-community-empty">Aucune publication ne correspond à cette recherche.</div>
            )}
          </div>
        </main>

        <aside className="tc-community-right">
          <section className="tc-community-card tc-community-messages">
            <div className="tc-community-section-title">
              <div><span>ESPACE PRIVÉ</span><strong>Messages</strong></div>
              <button type="button" aria-label="Nouveau message"><Plus size={15} /></button>
            </div>
            <label className="tc-community-search">
              <Search size={14} />
              <input aria-label="Rechercher une conversation" placeholder="Rechercher un trader" />
            </label>
            <div className="tc-community-message-tabs"><button className="is-active" type="button">Principaux</button><button type="button">Demandes <span>2</span></button></div>
            {conversations.map((conversation) => (
              <button className="tc-community-conversation" type="button" key={conversation.name}>
                <span className="tc-community-avatar">
                  {conversation.initials}
                  {conversation.online && <i />}
                </span>
                <span><strong>{conversation.name}</strong><small>{conversation.preview}</small></span>
              </button>
            ))}
            <button type="button" className="tc-community-text-link">Voir les messages <ArrowUpRight size={13} /></button>
          </section>

          <section className="tc-community-card tc-community-events">
            <div className="tc-community-section-title">
              <div><span>À VENIR</span><strong>Événements</strong></div>
              <button type="button" aria-label="Voir le calendrier"><ChevronDown size={15} /></button>
            </div>
            {upcomingEvents.map((event) => (
              <button className="tc-community-event" type="button" key={event.title}>
                <span className="tc-community-event-date"><CalendarDays size={15} /></span>
                <span><small>{event.time}</small><strong>{event.title}</strong><em>{event.detail}</em></span>
              </button>
            ))}
            <button type="button" className="tc-community-text-link">Tous les événements <ArrowUpRight size={13} /></button>
          </section>

          <section className="tc-community-card tc-community-guidelines">
            <span className="tc-community-guidelines-icon"><ShieldCheck size={17} /></span>
            <strong>Un espace de progrès</strong>
            <p>Partagez vos idées avec respect. Les échanges ne constituent pas des conseils financiers.</p>
          </section>
        </aside>
      </div>
    </section>
  );
}
