import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart2,
  Bell,
  ChevronDown,
  Crown,
  Edit3,
  Heart,
  Home,
  LayoutGrid,
  List,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  ThumbsUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import './CommunitiesPage.css';

type CommentReply = {
  id: string;
  author: string;
  initials: string;
  time: string;
  body: string;
  likes: number;
};

type PostComment = {
  id: string;
  author: string;
  initials: string;
  time: string;
  body: string;
  likes: number;
  replies?: CommentReply[];
};

type CommunityPost = {
  id: string;
  category: 'posts' | 'news' | 'highlights';
  author: string;
  initials: string;
  avatar?: string;
  avatarBg: string;
  locationOrPair: string;
  time: string;
  body: string;
  bodyKey?: string;
  hashtags: string[];
  likes: number;
  commentsCount: number;
  photoSrc?: string;
  photoAlt?: string;
  hasGallery?: boolean;
  commentsList: PostComment[];
};

const initialPosts: CommunityPost[] = [
  {
    id: 'eurusd-plan',
    category: 'posts',
    author: 'Lina Moreau',
    initials: 'LM',
    avatar: '/testimonials/220453.jpg',
    avatarBg: '#d97706',
    locationOrPair: 'EURUSD · London Session',
    time: '3 hours ago',
    body: "More effort is wasted doing things that don't matter than is wasted doing things inefficiently. Focus on A+ liquidity sweeps and clean session highs rather than forcing every minor pullback.",
    bodyKey: 'community.samplePlanPost',
    hashtags: ['#SMC', '#EURUSD', '#PriceAction'],
    likes: 4124,
    commentsCount: 31,
    photoSrc: '/testimonials/1181686.jpg',
    photoAlt: 'Portrait d’une trader de la communauté',
    commentsList: [
      {
        id: 'c-1',
        author: 'Noah Benali',
        initials: 'NB',
        time: '2h',
        body: 'Exactly this. Waiting for the 15m MSS after the London sweep changed my entire winrate this quarter.',
        likes: 12,
        replies: [
          {
            id: 'r-1',
            author: 'Vous',
            initials: 'TC',
            time: '2h',
            body: '100% agree! Discipline over frequency.',
            likes: 12,
          },
        ],
      },
    ],
  },
  {
    id: 'gold-review',
    category: 'highlights',
    author: 'Noah Benali',
    initials: 'NB',
    avatar: '/testimonials/2381069.jpg',
    avatarBg: '#2563eb',
    locationOrPair: 'XAUUSD · New York Open',
    time: '5 hours ago',
    body: 'Clean HTF Order Block reaction on Gold right at the NY Killzone. Secured partials at 1:3 RR and trailed the runner below the 1H swing low.',
    bodyKey: 'community.sampleReviewPost',
    hashtags: ['#Gold', '#XAUUSD', '#ICT'],
    likes: 892,
    commentsCount: 19,
    photoSrc: '/testimonials/2379004.jpg',
    photoAlt: 'Portrait d’un trader de la communauté',
    hasGallery: true,
    commentsList: [],
  },
  {
    id: 'market-news-demo',
    category: 'news',
    author: 'TradeConnect Market Desk',
    initials: 'TC',
    avatarBg: '#2563eb',
    locationOrPair: 'EURUSD · Market brief',
    time: '18 min ago',
    body: 'Example market update for the community feed.',
    bodyKey: 'community.sampleMarketNews',
    hashtags: ['#MarketNews', '#EURUSD'],
    likes: 326,
    commentsCount: 8,
    commentsList: [],
  },
];

const favouritesList = [
  { id: 'fav-1', name: 'Lina Moreau', initials: 'LM', color: '#d97706', avatar: '/testimonials/220453.jpg', fav: true },
  { id: 'fav-2', name: 'Noah Benali', initials: 'NB', color: '#059669', avatar: '/testimonials/2381069.jpg', fav: true },
  { id: 'fav-3', name: 'Maya Chen', initials: 'MC', color: '#7c3aed', avatar: '/testimonials/1239291.jpg', fav: true },
  { id: 'fav-4', name: 'XAUUSD Desk', initials: 'AU', color: '#2563eb', fav: true },
];

const communitiesList = [
  { id: 'com-1', name: 'XAUUSD Desk', initials: 'AU', color: '#2563eb', fav: true },
  { id: 'com-2', name: 'SMC & ICT Lab', initials: 'SM', color: '#111827', fav: false },
  { id: 'com-3', name: 'Prop Firm Traders', initials: 'PF', color: '#dc2626', fav: false },
  { id: 'com-4', name: 'Risk & Psychology', initials: 'RP', color: '#0284c7', fav: false },
];

const followingList = [
  { id: 'fol-1', name: 'Lina Moreau', initials: 'LM', color: '#d97706', avatar: '/testimonials/220453.jpg', fav: true },
  { id: 'fol-2', name: 'Noah Benali', initials: 'NB', color: '#059669', avatar: '/testimonials/2381069.jpg', fav: true },
  { id: 'fol-3', name: 'Maya Chen', initials: 'MC', color: '#7c3aed', avatar: '/testimonials/1239291.jpg', fav: true },
  { id: 'fol-4', name: 'Julien R.', initials: 'JR', color: '#475569', avatar: '/testimonials/2379004.jpg', fav: false },
  { id: 'fol-5', name: 'Amine S.', initials: 'AS', color: '#b45309', avatar: '/testimonials/614810.jpg', fav: false },
];

const recommendations = [
  { id: 'rec-1', name: 'Iman Usmani', mutuals: '15 mutuals', initials: 'IU', color: '#334155' },
  { id: 'rec-2', name: 'Maido Mane', mutuals: '24 mutuals', initials: 'MM', color: '#4f46e5' },
  { id: 'rec-3', name: 'Javier Arifin', mutuals: '7 mutuals', initials: 'JA', color: '#0d9488' },
  { id: 'rec-4', name: 'Ismail bin Mail', mutuals: '31 mutuals', initials: 'IB', color: '#1e293b' },
];

export default function CommunitiesPage() {
  const { t } = useTranslation();
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [search, setSearch] = useState('');
  const [activeFeed, setActiveFeed] = useState<CommunityPost['category']>('posts');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set(['eurusd-plan']));
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [newPostBody, setNewPostBody] = useState('');
  const [newPostPair, setNewPostPair] = useState('EURUSD');
  const [topics, setTopics] = useState([
    'Price Action',
    'Smart Money',
    'XAUUSD',
    'Risk Management',
    'Prop Firms',
    'Psychology',
    'EURUSD',
    'Backtesting',
  ]);
  const [addedUsers, setAddedUsers] = useState<Set<string>>(new Set());

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (post.category !== activeFeed) return false;
      if (!q) return true;
      const localizedBody = post.bodyKey ? t(post.bodyKey).toLowerCase() : post.body.toLowerCase();
      return (
        post.author.toLowerCase().includes(q) ||
        post.locationOrPair.toLowerCase().includes(q) ||
        localizedBody.includes(q) ||
        post.hashtags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [activeFeed, posts, search, t]);

  function toggleLike(postId: string) {
    setLikedPosts((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  }

  function handleCreatePost(e: FormEvent) {
    e.preventDefault();
    if (!newPostBody.trim()) return;

    const created: CommunityPost = {
      id: `post-${Date.now()}`,
      category: 'posts',
      author: 'TradeConnect Trader',
      initials: 'TC',
      avatarBg: '#2b7fff',
      locationOrPair: `${newPostPair.toUpperCase()} · Live Desk`,
      time: 'Just now',
      body: newPostBody.trim(),
      hashtags: [`#${newPostPair.toUpperCase()}`, '#TradingJournal'],
      likes: 1,
      commentsCount: 0,
      commentsList: [],
    };

    setPosts((prev) => [created, ...prev]);
    setLikedPosts((prev) => new Set(prev).add(created.id));
    setNewPostBody('');
    setIsComposerOpen(false);
  }

  function handleAddComment(e: FormEvent, postId: string) {
    e.preventDefault();
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          commentsCount: post.commentsCount + 1,
          commentsList: [
            ...post.commentsList,
            {
              id: `c-${Date.now()}`,
              author: 'Vous',
              initials: 'TC',
              time: 'À l’instant',
              body: text,
              likes: 0,
            },
          ],
        };
      })
    );
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  }

  function removeTopic(topicToRemove: string) {
    setTopics((prev) => prev.filter((item) => item !== topicToRemove));
  }

  function toggleAddUser(id: string) {
    setAddedUsers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="twk-shell">
      {/* TOP NAVIGATION BAR */}
      <header className="twk-topbar">
        <div className="twk-topbar-inner">
          <div className="twk-brand">
            <span className="twk-brand-logo" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <strong>TradeConnect</strong>
          </div>

          <nav className="twk-top-nav" aria-label="Primary Navigation">
            <button type="button" className="twk-nav-pill is-active">
              <Home size={16} />
              <span>{t('community.feed', 'Home')}</span>
            </button>
            <button type="button" className="twk-nav-icon" aria-label="Spaces">
              <LayoutGrid size={17} />
            </button>
            <button type="button" className="twk-nav-icon" aria-label="Journal Feed">
              <List size={17} />
            </button>
            <button type="button" className="twk-nav-icon" aria-label="Analytics">
              <BarChart2 size={17} />
            </button>
          </nav>

          <label className="twk-global-search">
            <Search size={15} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('community.search', 'Search post and comments')}
            />
          </label>

          <div className="twk-top-actions">
            <button type="button" className="twk-badge-btn" aria-label="Requests">
              <Users size={16} />
              <span className="twk-dot is-blue" />
            </button>
            <button type="button" className="twk-badge-btn" aria-label="Messages">
              <MessageSquare size={16} />
              <span className="twk-dot is-red" />
            </button>
            <button type="button" className="twk-badge-btn" aria-label="Notifications">
              <Bell size={16} />
              <span className="twk-dot is-orange" />
            </button>

            <button type="button" className="twk-user-menu">
              <span className="twk-avatar-sm" style={{ background: '#1e293b' }}>
                TC
              </span>
              <span>Trader</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN 3-COLUMN LAYOUT */}
      <div className="twk-container">
        {/* LEFT SIDEBAR */}
        <aside className="twk-left-col">
          <div className="twk-card twk-sidebar-card">
            <label className="twk-side-search">
              <Search size={14} />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Search people or group"
              />
            </label>

            <div className="twk-side-group">
              <h4>FAVOURITES</h4>
              <ul>
                {favouritesList
                  .filter((i) => i.name.toLowerCase().includes(sidebarSearch.toLowerCase()))
                  .map((item) => (
                    <li key={item.id}>
                      <span className="twk-avatar-xs" style={{ backgroundColor: item.color, backgroundImage: item.avatar ? `url(${item.avatar})` : undefined }}>
                        {!item.avatar && item.initials}
                      </span>
                      <span className="twk-side-name">{item.name}</span>
                      <Heart size={13} className="twk-heart is-active" fill="currentColor" />
                    </li>
                  ))}
              </ul>
            </div>

            <div className="twk-side-group">
              <h4>COMMUNITY</h4>
              <ul>
                {communitiesList
                  .filter((i) => i.name.toLowerCase().includes(sidebarSearch.toLowerCase()))
                  .map((item) => (
                    <li key={item.id}>
                      <span className="twk-avatar-xs" style={{ background: item.color }}>
                        {item.initials}
                      </span>
                      <span className="twk-side-name">{item.name}</span>
                      <Heart
                        size={13}
                        className={`twk-heart${item.fav ? ' is-active' : ''}`}
                        fill={item.fav ? 'currentColor' : 'none'}
                      />
                    </li>
                  ))}
              </ul>
            </div>

            <div className="twk-side-group">
              <h4>FOLLOWING</h4>
              <ul>
                {followingList
                  .filter((i) => i.name.toLowerCase().includes(sidebarSearch.toLowerCase()))
                  .map((item) => (
                    <li key={item.id}>
                      <span className="twk-avatar-xs" style={{ backgroundColor: item.color, backgroundImage: item.avatar ? `url(${item.avatar})` : undefined }}>
                        {!item.avatar && item.initials}
                      </span>
                      <span className="twk-side-name">{item.name}</span>
                      <Heart
                        size={13}
                        className={`twk-heart${item.fav ? ' is-active' : ''}`}
                        fill={item.fav ? 'currentColor' : 'none'}
                      />
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </aside>

        {/* CENTER FEED */}
        <main className="twk-center-col">
          <div className="twk-mobile-feed-head">
            <div className="twk-mobile-feed-tabs" role="tablist" aria-label={t('community.feed')}>
              {([
                { id: 'posts', label: t('community.feedPosts') },
                { id: 'news', label: t('pages.news.title') },
                { id: 'highlights', label: t('community.highlights') },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  aria-selected={activeFeed === tab.id}
                  className={`twk-mobile-feed-tab${activeFeed === tab.id ? ' is-active' : ''}`}
                  onClick={() => setActiveFeed(tab.id)}
                  role="tab"
                  type="button"
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              aria-expanded={isComposerOpen}
              aria-label={t('community.newPost')}
              className="twk-mobile-create-post"
              onClick={() => setIsComposerOpen((prev) => !prev)}
              type="button"
            >
              <Edit3 size={18} />
            </button>
          </div>

          {isComposerOpen && (
            <form className="twk-card twk-composer-card" onSubmit={handleCreatePost}>
              <div className="twk-composer-head">
                <strong>New Market Note</strong>
                <button
                  type="button"
                  className="twk-icon-ghost"
                  onClick={() => setIsComposerOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="twk-composer-row">
                <select
                  value={newPostPair}
                  onChange={(e) => setNewPostPair(e.target.value)}
                  className="twk-pair-select"
                >
                  <option value="EURUSD">EURUSD</option>
                  <option value="XAUUSD">XAUUSD</option>
                  <option value="GBPUSD">GBPUSD</option>
                  <option value="NAS100">NAS100</option>
                </select>
                <textarea
                  rows={3}
                  placeholder="Share your trade setup, liquidity bias, or execution review..."
                  value={newPostBody}
                  onChange={(e) => setNewPostBody(e.target.value)}
                />
              </div>
              <div className="twk-composer-footer">
                <button type="submit" className="twk-btn-primary" disabled={!newPostBody.trim()}>
                  <Send size={14} /> Publish Note
                </button>
              </div>
            </form>
          )}

          {visiblePosts.map((post) => {
            const isLiked = likedPosts.has(post.id);
            const displayLikes = post.likes + (isLiked ? 1 : 0);

            return (
              <article key={post.id} className="twk-card twk-post-card">
                <div className="twk-post-header">
                  <span className="twk-avatar-md" style={{ backgroundColor: post.avatarBg, backgroundImage: post.avatar ? `url(${post.avatar})` : undefined }}>
                    {!post.avatar && post.initials}
                  </span>
                  <div className="twk-post-meta">
                    <strong>{post.author}</strong>
                    <div className="twk-post-sub">
                      <span className="twk-location">
                        <MapPin size={12} /> {post.locationOrPair}
                      </span>
                      <span className="twk-time">{post.time}</span>
                    </div>
                  </div>
                  <button type="button" className="twk-icon-ghost" aria-label="More options">
                    <MoreHorizontal size={18} />
                  </button>
                </div>

                <p className="twk-post-body">{post.bodyKey ? t(post.bodyKey) : post.body}</p>

                {post.photoSrc && (
                  <figure className="twk-post-photo">
                    <img src={post.photoSrc} alt={post.photoAlt ?? ''} loading="lazy" />
                  </figure>
                )}

                <div className="twk-post-tags">
                  {post.hashtags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>

                {post.hasGallery && (
                  <div className="twk-post-gallery">
                    <div className="twk-gallery-tile is-chart-1">
                      <span className="twk-chart-badge">XAUUSD · 1H OB</span>
                      <div className="twk-mini-candles" aria-hidden="true">
                        <i style={{ height: '42%' }} />
                        <i style={{ height: '65%' }} />
                        <i style={{ height: '50%' }} />
                        <i style={{ height: '82%' }} />
                        <i style={{ height: '74%' }} />
                        <i style={{ height: '92%' }} />
                      </div>
                    </div>
                    <div className="twk-gallery-tile is-chart-2">
                      <span className="twk-chart-badge">RR 1:3.4 EXECUTED</span>
                      <div className="twk-mini-candles" aria-hidden="true">
                        <i style={{ height: '30%' }} />
                        <i style={{ height: '48%' }} />
                        <i style={{ height: '62%' }} />
                        <i style={{ height: '58%' }} />
                        <i style={{ height: '79%' }} />
                        <i style={{ height: '88%' }} />
                      </div>
                    </div>
                  </div>
                )}

                <div className="twk-post-stats">
                  <button
                    type="button"
                    className={`twk-stat-action${isLiked ? ' is-liked' : ''}`}
                    onClick={() => toggleLike(post.id)}
                  >
                    <span className="twk-upvote-pill">▲</span>
                    <span>{displayLikes.toLocaleString()}</span>
                  </button>

                  <button type="button" className="twk-stat-action">
                    <MessageSquare size={15} />
                    <span>{post.commentsCount} Comments</span>
                  </button>

                  <button type="button" className="twk-stat-action">
                    <Share2 size={15} />
                    <span>Share</span>
                  </button>
                </div>

                {/* WRITE COMMENT BAR */}
                <form
                  className="twk-comment-box"
                  onSubmit={(e) => handleAddComment(e, post.id)}
                >
                  <span className="twk-avatar-xs" style={{ background: '#1e293b' }}>
                    TC
                  </span>
                  <input
                    type="text"
                    placeholder="Write your comment"
                    value={commentDrafts[post.id] || ''}
                    onChange={(e) =>
                      setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                  />
                </form>

                {/* NESTED COMMENTS */}
                {post.commentsList.length > 0 && (
                  <div className="twk-comments-thread">
                    {post.commentsList.map((comment) => (
                      <div key={comment.id} className="twk-comment-item">
                        <span className="twk-avatar-xs" style={{ background: '#0f172a' }}>
                          {comment.initials}
                        </span>
                        <div className="twk-comment-content">
                          <div className="twk-comment-author">
                            <strong>{comment.author}</strong>
                            <span>{comment.time}</span>
                          </div>
                          <p>{comment.body}</p>
                          <div className="twk-comment-actions">
                            <span>
                              <ThumbsUp size={12} /> {comment.likes}
                            </span>
                            <span>Reply</span>
                            <span>•••</span>
                          </div>

                          {comment.replies?.map((reply) => (
                            <div key={reply.id} className="twk-reply-item">
                              <span className="twk-avatar-xs" style={{ background: '#1e293b' }}>
                                {reply.initials}
                              </span>
                              <div className="twk-comment-content">
                                <div className="twk-comment-author">
                                  <strong>{reply.author}</strong>
                                  <span>{reply.time}</span>
                                </div>
                                <p>{reply.body}</p>
                                <div className="twk-comment-actions">
                                  <span>
                                    <ThumbsUp size={12} /> {reply.likes}
                                  </span>
                                  <span>Reply</span>
                                  <span>•••</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    <button type="button" className="twk-view-all-btn">
                      View All Comments
                    </button>
                  </div>
                )}
              </article>
            );
          })}
          {visiblePosts.length === 0 && (
            <p className="twk-card twk-empty-feed">{t('community.emptySearch')}</p>
          )}
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="twk-right-col">
          {/* VISITORS BANNER */}
          <div className="twk-visitors-banner">
            <Crown size={14} />
            <span>You had 20K visitors this week</span>
          </div>

          {/* PROFILE SUMMARY CARD */}
          <div className="twk-card twk-profile-card">
            <div className="twk-profile-cover" />
            <div className="twk-profile-avatar-wrap">
              <div className="twk-profile-avatar">TC</div>
            </div>
            <div className="twk-profile-info">
              <strong>
                Christian Munie <Edit3 size={12} />
              </strong>
              <span>@munie_trades</span>
            </div>

            <div className="twk-profile-metrics">
              <div>
                <strong>{200 + posts.length}</strong>
                <span>Posts</span>
              </div>
              <div>
                <strong>11,2K</strong>
                <span>Followers</span>
              </div>
              <div>
                <strong>501</strong>
                <span>Following</span>
              </div>
            </div>

            <button
              type="button"
              className="twk-btn-primary twk-full-btn"
              onClick={() => setIsComposerOpen((prev) => !prev)}
            >
              <Edit3 size={14} />
              <span>Create Post</span>
            </button>
          </div>

          {/* RECOMMENDATIONS CARD */}
          <div className="twk-card twk-widget-card">
            <div className="twk-widget-head">
              <h4>RECOMMENDATION</h4>
            </div>
            <ul className="twk-rec-list">
              {recommendations.map((person) => {
                const isAdded = addedUsers.has(person.id);
                return (
                  <li key={person.id}>
                    <span className="twk-avatar-sm" style={{ background: person.color }}>
                      {person.initials}
                    </span>
                    <div className="twk-rec-info">
                      <strong>{person.name}</strong>
                      <span>{person.mutuals}</span>
                    </div>
                    <button
                      type="button"
                      className={`twk-add-user-btn${isAdded ? ' is-added' : ''}`}
                      onClick={() => toggleAddUser(person.id)}
                      aria-label={`Follow ${person.name}`}
                    >
                      <UserPlus size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* TOPICS YOU FOLLOW */}
          <div className="twk-card twk-widget-card">
            <div className="twk-widget-head">
              <h4>TOPICS YOU FOLLOW</h4>
              <SlidersHorizontal size={14} />
            </div>
            <div className="twk-topics-wrap">
              {topics.map((topic) => (
                <span key={topic} className="twk-topic-chip">
                  {topic}
                  <button
                    type="button"
                    onClick={() => removeTopic(topic)}
                    aria-label={`Remove ${topic}`}
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}