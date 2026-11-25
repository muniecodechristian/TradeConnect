import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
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
  bodyKey?: string;
  instrumentKey?: string;
  timeKey?: string;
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
    body: '',
    bodyKey: 'community.samplePlanPost',
    timeKey: 'community.sampleTime18m',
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
    body: '',
    bodyKey: 'community.sampleReviewPost',
    timeKey: 'community.sampleTime42m',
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
    instrument: 'RISK MANAGEMENT',
    instrumentKey: 'community.riskManagement',
    body: '',
    bodyKey: 'community.sampleRiskPost',
    timeKey: 'community.sampleTime1h',
    likes: 31,
    comments: 11,
    tone: 'light',
  },
];

const conversations = [
  { initials: 'AM', name: 'Adam M.', previewKey: 'community.conversationPreview1', online: true },
  { initials: 'SB', name: 'Sarah B.', previewKey: 'community.conversationPreview2', online: true },
  { initials: 'JR', name: 'Julien R.', previewKey: 'community.conversationPreview3', online: false },
];

const upcomingEvents = [
  { timeKey: 'community.eventTimeToday', titleKey: 'community.eventMarketReview', detailKey: 'community.eventLiveSession' },
  { timeKey: 'community.eventTimeTomorrow', titleKey: 'community.eventRiskWorkshop', detailKey: 'community.eventCommunityWorkshop' },
];

export default function CommunitiesPage() {
  const [posts, setPosts] = useState(examplePosts);
  const [draft, setDraft] = useState('');
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'forYou' | 'followed' | 'recent'>('forYou');
  const [search, setSearch] = useState('');
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [followedGroups, setFollowedGroups] = useState<Set<string>>(new Set());

  const visiblePosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts.filter((post) => (
      !query
      || post.author.toLowerCase().includes(query)
      || (post.instrumentKey ? t(post.instrumentKey) : post.instrument).toLowerCase().includes(query)
      || (post.bodyKey ? t(post.bodyKey) : post.body).toLowerCase().includes(query)
    ));
  }, [posts, search, t]);

  function publishPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;

    setPosts((current) => [{
      id: `local-${Date.now()}`,
      author: 'Vous',
      initials: 'VO',
      handle: '@vous',
      time: t('community.justNow'),
      instrument: t('community.discussion'),
      body,
      likes: 0,
      comments: 0,
      tone: 'light',
    }, ...current]);
    setDraft('');
    setFilter('recent');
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
    <section className="tc-community-page" aria-label={t('community.label')}>
      <header className="tc-community-heading">
        <div>
          <p className="tc-community-eyebrow"><span /> {t('community.eyebrow')}</p>
          <h1>{t('community.heading')}</h1>
          <p>{t('community.description')}</p>
        </div>
        <div className="tc-community-heading-actions">
          <button type="button" className="tc-community-icon-button" aria-label={t('community.notifications')}>
            <Bell size={17} />
          </button>
          <button
            type="button"
            className="tc-community-primary"
            onClick={() => document.getElementById('community-composer')?.focus()}
          >
            <Plus size={16} /> {t('community.newPost')}
          </button>
        </div>
      </header>

      <div className="tc-community-demo-note">
        <Sparkles size={14} />
        <span>{t('community.previewNote')}</span>
      </div>

      <div className="tc-community-grid">
        <aside className="tc-community-left">
          <section className="tc-community-card tc-community-profile">
            <div className="tc-community-profile-row">
              <span className="tc-community-avatar tc-community-avatar-large">TC</span>
              <div><strong>{t('community.yourSpace')}</strong><span>{t('community.profileHandle')}</span></div>
              <ShieldCheck size={15} />
            </div>
            <p>{t('community.profileDescription')}</p>
            <div className="tc-community-profile-stats">
              <div><strong>0</strong><span>{t('community.followers')}</span></div>
              <div><strong>{followedGroups.size}</strong><span>{t('community.followedGroups')}</span></div>
              <div><strong>{posts.filter((post) => post.author === 'Vous').length}</strong><span>{t('community.postCount')}</span></div>
            </div>
          </section>

          <nav className="tc-community-card tc-community-nav" aria-label={t('community.navigation')}>
            <button type="button" className="is-active"><UsersRound size={16} /> {t('community.feed')}</button>
            <button type="button"><MessageCircle size={16} /> {t('community.discussions')} <span className="tc-community-count">3</span></button>
            <button type="button"><CalendarDays size={16} /> {t('community.events')}</button>
            <button type="button"><Bookmark size={16} /> {t('community.saved')}</button>
          </nav>

          <section className="tc-community-card tc-community-groups">
            <div className="tc-community-section-title">
              <div><span>{t('community.heading').toLocaleUpperCase()}</span><strong>{t('community.yourSpaces')}</strong></div>
              <button type="button" aria-label={t('community.discoverCommunities')}><ArrowUpRight size={15} /></button>
            </div>
            {[
              { name: 'Forex & Price Action', initials: 'FX', peopleKey: 'community.forexGroupDescription' },
              { name: 'Gold Traders', initials: 'AU', peopleKey: 'community.goldGroupDescription' },
              { name: 'Trading Psychology', initials: 'TP', peopleKey: 'community.psychologyGroupDescription' },
            ].map((group) => {
              const isFollowed = followedGroups.has(group.name);
              return (
                <div className="tc-community-group" key={group.name}>
                  <span className="tc-community-group-mark">{group.initials}</span>
                  <div><strong>{group.name}</strong><span>{t(group.peopleKey)}</span></div>
                  <button
                    type="button"
                    aria-label={`${t(isFollowed ? 'community.unfollow' : 'community.follow')} ${group.name}`}
                    aria-pressed={isFollowed}
                    onClick={() => toggleFollow(group.name)}
                  >
                    {isFollowed ? <Check size={14} /> : <Plus size={14} />}
                  </button>
                </div>
              );
            })}
            <button className="tc-community-text-link" type="button">{t('community.exploreCommunities')} <ArrowUpRight size={13} /></button>
          </section>
        </aside>

        <main className="tc-community-feed">
          <section className="tc-community-card tc-community-stories" aria-label={t('community.discover')}>
            <div className="tc-community-section-title">
              <div><span>{t('community.network')}</span><strong>{t('community.discover')}</strong></div>
              <button type="button" aria-label={t('community.seeTraders')}><ArrowUpRight size={15} /></button>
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
                aria-label={t('community.writePost')}
                maxLength={500}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t('community.placeholder')}
                value={draft}
                rows={2}
              />
              <button type="submit" className="tc-community-primary" disabled={!draft.trim()}>
                {t('community.publish')} <Send size={14} />
              </button>
            </div>
            <div className="tc-community-composer-bottom">
              <span><ImagePlus size={15} /> {t('community.addImage')}</span>
              <span><TrendingUp size={15} /> {t('community.addAsset')}</span>
              <span className="tc-community-char-count">{draft.length}/500</span>
            </div>
          </form>

          <section className="tc-community-feed-controls">
            <div className="tc-community-tabs" role="tablist" aria-label={t('community.feedPosts')}>
              {(['forYou', 'followed', 'recent'] as const).map((tab) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === tab}
                  className={filter === tab ? 'is-active' : ''}
                  key={tab}
                  onClick={() => setFilter(tab)}
                >
                  {t(`community.${tab === 'followed' ? 'followedTab' : tab}`)}
                </button>
              ))}
            </div>
            <label className="tc-community-search">
              <Search size={15} />
              <input
                aria-label={t('community.searchPosts')}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('community.search')}
                value={search}
              />
            </label>
            <button type="button" className="tc-community-filter-button" aria-label={t('community.filters')}><SlidersHorizontal size={15} /></button>
          </section>

          <div className="tc-community-post-list">
            {visiblePosts.map((post) => {
              const isLiked = likedPosts.has(post.id);
              const instrument = post.instrumentKey ? t(post.instrumentKey) : post.instrument;
              const body = post.bodyKey ? t(post.bodyKey) : post.body;
              return (
                <article className="tc-community-card tc-community-post" key={post.id}>
                  <div className="tc-community-post-head">
                    <span className="tc-community-avatar">{post.initials}</span>
                    <div className="tc-community-post-author">
                      <strong>{post.author} <ShieldCheck size={13} /></strong>
                      <span>{post.handle} · {post.timeKey ? t(post.timeKey) : post.time}</span>
                    </div>
                    <button className="tc-community-more" type="button" aria-label={t('community.moreOptions')}><MoreHorizontal size={18} /></button>
                  </div>
                  <div className="tc-community-post-copy">
                    <span className="tc-community-instrument">{instrument}</span>
                    <p>{body}</p>
                  </div>
                  <div className={`tc-community-post-visual is-${post.tone}`} aria-label={t('community.marketIllustration', { instrument })}>
                    <div className="tc-community-visual-grid" />
                    <div className="tc-community-visual-copy">
                      <span>{t('community.tradeNotes')}</span>
                      <strong>{instrument}</strong>
                      <small>{t('community.planExecution')}</small>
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
                    <button type="button"><MessageCircle size={16} /> {t('community.comments', { count: post.comments })}</button>
                    <button type="button"><Share2 size={15} /> {t('community.share')}</button>
                    <button type="button" className="tc-community-save" aria-label={t('community.savePost')}><Bookmark size={15} /></button>
                  </div>
                </article>
              );
            })}
            {visiblePosts.length === 0 && (
              <div className="tc-community-card tc-community-empty">{t('community.emptySearch')}</div>
            )}
          </div>
        </main>

        <aside className="tc-community-right">
          <section className="tc-community-card tc-community-messages">
            <div className="tc-community-section-title">
              <div><span>{t('community.privateSpace')}</span><strong>{t('community.messages')}</strong></div>
              <button type="button" aria-label={t('community.newMessage')}><Plus size={15} /></button>
            </div>
            <label className="tc-community-search">
              <Search size={14} />
              <input aria-label={t('community.searchConversation')} placeholder={t('community.searchTrader')} />
            </label>
            <div className="tc-community-message-tabs"><button className="is-active" type="button">{t('community.primary')}</button><button type="button">{t('community.requests')} <span>2</span></button></div>
            {conversations.map((conversation) => (
              <button className="tc-community-conversation" type="button" key={conversation.name}>
                <span className="tc-community-avatar">
                  {conversation.initials}
                  {conversation.online && <i />}
                </span>
                <span><strong>{conversation.name}</strong><small>{t(conversation.previewKey)}</small></span>
              </button>
            ))}
            <button type="button" className="tc-community-text-link">{t('community.seeMessages')} <ArrowUpRight size={13} /></button>
          </section>

          <section className="tc-community-card tc-community-events">
            <div className="tc-community-section-title">
              <div><span>{t('community.upcoming')}</span><strong>{t('community.events')}</strong></div>
              <button type="button" aria-label={t('community.viewCalendar')}><ChevronDown size={15} /></button>
            </div>
            {upcomingEvents.map((event) => (
              <button className="tc-community-event" type="button" key={event.titleKey}>
                <span className="tc-community-event-date"><CalendarDays size={15} /></span>
                <span><small>{t(event.timeKey)}</small><strong>{t(event.titleKey)}</strong><em>{t(event.detailKey)}</em></span>
              </button>
            ))}
            <button type="button" className="tc-community-text-link">{t('community.allEvents')} <ArrowUpRight size={13} /></button>
          </section>

          <section className="tc-community-card tc-community-guidelines">
            <span className="tc-community-guidelines-icon"><ShieldCheck size={17} /></span>
            <strong>{t('community.guidelinesTitle')}</strong>
            <p>{t('community.guidelinesText')}</p>
          </section>
        </aside>
      </div>
    </section>
  );
}
