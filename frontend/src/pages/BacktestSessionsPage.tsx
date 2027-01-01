import { type CSSProperties, useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CalendarRange, Lock, PlayCircle, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';
import { BacktestAssetBadge } from '../components/BacktestAssetBadge';
import { BacktestSessionModal, type BacktestSessionDto } from '../components/BacktestSessionModal';
import {
  BACKTEST_LIST_STALE_TIME,
  backtestQueryKeys,
  fetchBacktestSessions,
  type BacktestSessionDetails,
} from '../lib/backtestQueries';

interface OutletContextValue {
  theme?: 'dark' | 'light';
}

type StatusFilter = 'all' | BacktestSessionDto['status'];

const STATUS_META: Record<
  BacktestSessionDto['status'],
  { label: string; color: string; bgDark: string; bgLight: string }
> = {
  created: { label: 'Créée', color: '#3b82f6', bgDark: 'rgba(59,130,246,0.16)', bgLight: 'rgba(59,130,246,0.12)' },
  running: { label: 'En cours', color: '#10b981', bgDark: 'rgba(16,185,129,0.16)', bgLight: 'rgba(16,185,129,0.12)' },
  paused: { label: 'En pause', color: '#f59e0b', bgDark: 'rgba(245,158,11,0.16)', bgLight: 'rgba(245,158,11,0.12)' },
  completed: { label: 'Terminée', color: '#8b5cf6', bgDark: 'rgba(139,92,246,0.16)', bgLight: 'rgba(139,92,246,0.12)' },
};

function formatDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value);
}

function computeProgress(session: BacktestSessionDto): number {
  const total = Math.max(1, session.to - session.from);
  const done = Math.min(total, Math.max(0, session.replayCursor - session.from));
  return Math.round((done / total) * 100);
}

export default function BacktestSessionsPage() {
  const navigate = useNavigate();
  const outlet = useOutletContext<OutletContextValue | null>();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const theme: 'dark' | 'light' = outlet?.theme === 'light' ? 'light' : 'dark';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const sessionsKey = useMemo(
    () => backtestQueryKeys.sessions(userId ?? 'anonymous'),
    [userId],
  );
  const sessionsQuery = useQuery({
    queryKey: sessionsKey,
    queryFn: fetchBacktestSessions,
    enabled: isAuthenticated && Boolean(userId),
    staleTime: BACKTEST_LIST_STALE_TIME,
  });
  const sessions = sessionsQuery.data ?? [];
  const loadError = sessionsQuery.data ? null : sessionsQuery.error;
  const deleteSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      await api.delete(`/backtest/sessions/${sessionId}`);
      return sessionId;
    },
    onMutate: async (sessionId) => {
      await queryClient.cancelQueries({ queryKey: sessionsKey });
      const previousSessions = queryClient.getQueryData<BacktestSessionDto[]>(sessionsKey);
      if (previousSessions) {
        queryClient.setQueryData(
          sessionsKey,
          previousSessions.filter((session) => session._id !== sessionId),
        );
      }
      return { previousSessions };
    },
    onError: (_error, _sessionId, context) => {
      if (context?.previousSessions) {
        queryClient.setQueryData(sessionsKey, context.previousSessions);
      }
    },
    onSuccess: (sessionId) => {
      if (userId) {
        queryClient.removeQueries({
          queryKey: backtestQueryKeys.session(userId, sessionId),
          exact: true,
        });
      }
    },
  });
  const deletingId = deleteSessionMutation.isPending ? deleteSessionMutation.variables : null;

  const isDark = theme === 'dark';
  const cardBg = isDark ? '#0f172a' : '#ffffff';
  const subtleBg = isDark ? '#1e293b' : '#f1f5f9';
  const border = isDark ? '#1e293b' : '#e2e8f0';
  const text = isDark ? '#f1f5f9' : '#0f172a';
  const muted = isDark ? '#94a3b8' : '#64748b';

  const filteredSessions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sessions.filter((session) => {
      if (statusFilter !== 'all' && session.status !== statusFilter) return false;
      if (!query) return true;
      const haystack = `${session.name ?? ''} ${session.symbol} ${session.description ?? ''}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [search, sessions, statusFilter]);

  const stats = useMemo(() => ({
    total: sessions.length,
    active: sessions.filter((s) => s.status === 'running' || s.status === 'paused').length,
    completed: sessions.filter((s) => s.status === 'completed').length,
  }), [sessions]);

  const handleCreated = useCallback((session: BacktestSessionDto) => {
    setModalOpen(false);
    queryClient.setQueryData<BacktestSessionDto[]>(sessionsKey, (previous) =>
      previous ? [session, ...previous.filter((item) => item._id !== session._id)] : [session],
    );
    if (userId) {
      queryClient.setQueryData<BacktestSessionDetails>(
        backtestQueryKeys.session(userId, session._id),
        { session, orders: [] },
        { updatedAt: Date.now() },
      );
    }
    navigate(`/backtest/${session._id}`);
  }, [navigate, queryClient, sessionsKey, userId]);

  function handleDeleteSession(event: React.MouseEvent, sessionId: string) {
    event.stopPropagation();
    if (deleteSessionMutation.isPending) return;
    deleteSessionMutation.mutate(sessionId);
  }

  const error = loadError
    ? axios.isAxiosError<{ message?: string }>(loadError)
      ? loadError.response?.data?.message || 'Impossible de charger vos sessions.'
      : 'Erreur réseau lors du chargement des sessions.'
    : deleteSessionMutation.error
      ? axios.isAxiosError<{ message?: string }>(deleteSessionMutation.error)
        ? deleteSessionMutation.error.response?.data?.message || 'Impossible de supprimer la session.'
        : 'Erreur réseau lors de la suppression.'
      : '';
  const loading = sessionsQuery.isLoading;

  return (
    <section style={{ ...styles.page, color: text }} aria-label="Sessions de backtest">
      {/* Summary Header */}
      <div style={styles.heroRow}>
        <div>
          <h1 style={styles.heading}>Mes sessions de backtest</h1>
          <p style={{ ...styles.subheading, color: muted }}>
            Sélectionne une session pour ouvrir son terminal de replay ou crée-en une nouvelle.
          </p>
        </div>

        <div style={styles.statsRow}>
          <div style={{ ...styles.statCard, backgroundColor: cardBg, borderColor: border }}>
            <span style={{ ...styles.statLabel, color: muted }}>Total</span>
            <strong style={styles.statValue}>{stats.total}</strong>
          </div>
          <div style={{ ...styles.statCard, backgroundColor: cardBg, borderColor: border }}>
            <span style={{ ...styles.statLabel, color: muted }}>En cours</span>
            <strong style={{ ...styles.statValue, color: '#10b981' }}>{stats.active}</strong>
          </div>
          <div style={{ ...styles.statCard, backgroundColor: cardBg, borderColor: border }}>
            <span style={{ ...styles.statLabel, color: muted }}>Terminées</span>
            <strong style={{ ...styles.statValue, color: '#8b5cf6' }}>{stats.completed}</strong>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div style={styles.toolbar}>
        <div style={{ ...styles.searchWrap, backgroundColor: cardBg, borderColor: border }}>
          <Search size={15} color={muted} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher par nom, actif ou description..."
            style={{ ...styles.searchInput, color: text }}
            aria-label="Rechercher une session"
          />
        </div>

        <div style={styles.filterPills}>
          {(['all', 'created', 'running', 'paused', 'completed'] as const).map((status) => {
            const active = statusFilter === status;
            const label = status === 'all' ? 'Toutes' : STATUS_META[status].label;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={active}
                style={{
                  ...styles.filterBtn,
                  backgroundColor: active ? '#2563eb' : cardBg,
                  borderColor: active ? '#2563eb' : border,
                  color: active ? '#ffffff' : muted,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content states */}
      {!isAuthenticated ? (
        <div style={{ ...styles.emptyCard, backgroundColor: cardBg, borderColor: border }}>
          <PlayCircle size={40} color="#3b82f6" />
          <h2 style={styles.emptyTitle}>Connecte-toi pour accéder à tes sessions</h2>
          <p style={{ ...styles.emptyText, color: muted }}>
            Tes sessions de backtest, soldes simulés et historiques d’ordres sont enregistrés en toute sécurité sur ton compte.
          </p>
          <Link to="/login" style={styles.primaryLink}>
            Se connecter
          </Link>
        </div>
      ) : loading ? (
        <div style={styles.grid}>
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              style={{ ...styles.skeletonCard, backgroundColor: cardBg, borderColor: border }}
            />
          ))}
        </div>
      ) : error ? (
        <div style={{ ...styles.emptyCard, backgroundColor: cardBg, borderColor: border }} role="alert">
          <p style={{ color: '#f87171', margin: 0 }}>{error}</p>
          <button
            type="button"
            onClick={() => void sessionsQuery.refetch()}
            style={{ ...styles.filterBtn, borderColor: border, color: text, backgroundColor: subtleBg }}
          >
            Réessayer
          </button>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div style={{ ...styles.emptyCard, backgroundColor: cardBg, borderColor: border }}>
          <PlayCircle size={40} color={muted} />
          <h2 style={styles.emptyTitle}>
            {sessions.length === 0
              ? 'Aucune session de backtest pour le moment'
              : 'Aucune session ne correspond à ce filtre'}
          </h2>
          <p style={{ ...styles.emptyText, color: muted }}>
            {sessions.length === 0
              ? 'Clique sur « Créer une nouvelle session » en bas à droite pour configurer ton premier replay.'
              : 'Essaie de modifier ta recherche ou le filtre de statut.'}
          </p>
        </div>
      ) : (
        <div style={styles.grid}>
          {filteredSessions.map((session) => {
            const meta = STATUS_META[session.status] ?? STATUS_META.created;
            const progress = computeProgress(session);
            const pnl = session.equity - session.initialBalance;
            const displayName = session.name?.trim() || `${session.symbol} · ${session.timeframe.toUpperCase()}`;

            return (
              <button
                key={session._id}
                type="button"
                onClick={() => navigate(`/backtest/${session._id}`)}
                style={{ ...styles.card, backgroundColor: cardBg, borderColor: border, color: text }}
              >
                <div style={styles.cardTop}>
                  <div style={styles.cardIdentity}>
                    <BacktestAssetBadge symbol={session.symbol} size={28} />
                    <div style={{ minWidth: 0, textAlign: 'left' }}>
                      <div style={styles.cardTitle}>{displayName}</div>
                      <div style={{ ...styles.cardMeta, color: muted }}>
                        {session.symbol} · {session.timeframe.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      ...styles.statusBadge,
                      color: meta.color,
                      backgroundColor: isDark ? meta.bgDark : meta.bgLight,
                    }}
                  >
                    {meta.label}
                  </span>
                </div>

                {session.description && (
                  <p style={{ ...styles.cardDescription, color: muted }}>{session.description}</p>
                )}

                <div style={styles.cardStats}>
                  <span style={{ ...styles.infoPill, backgroundColor: subtleBg, color: text }}>
                    <Wallet size={12} color={muted} />
                    {formatMoney(session.initialBalance)}
                  </span>
                  <span
                    style={{
                      ...styles.infoPill,
                      backgroundColor: subtleBg,
                      color: pnl >= 0 ? '#10b981' : '#f23645',
                    }}
                  >
                    {pnl >= 0 ? '+' : ''}
                    {formatMoney(pnl)}
                  </span>
                  <span style={{ ...styles.infoPill, backgroundColor: subtleBg, color: muted }}>
                    <Lock size={11} />
                    1:{session.leverage ?? 1}
                  </span>
                </div>

                <div style={{ ...styles.dateRow, color: muted }}>
                  <CalendarRange size={12} />
                  <span>
                    {formatDate(session.from)} → {formatDate(session.to)}
                  </span>
                </div>

                <div style={styles.progressWrap}>
                  <div style={{ ...styles.progressTrack, backgroundColor: subtleBg }}>
                    <div style={{ ...styles.progressFill, width: `${progress}%` }} />
                  </div>
                  <span style={{ fontSize: 11, color: muted, fontVariantNumeric: 'tabular-nums' }}>
                    {progress}%
                  </span>
                </div>

                <div style={{ ...styles.cardFooter, borderTopColor: border, color: '#3b82f6' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span>Ouvrir le terminal</span>
                    <ArrowRight size={14} />
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`Supprimer ${displayName}`}
                    title="Supprimer la session"
                    onClick={(event) => void handleDeleteSession(event, session._id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        void handleDeleteSession(event as unknown as React.MouseEvent, session._id);
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 5,
                      borderRadius: 6,
                      color: '#f23645',
                      opacity: deletingId === session._id ? 0.5 : 0.85,
                      cursor: deletingId === session._id ? 'wait' : 'pointer',
                    }}
                  >
                    <Trash2 size={14} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Floating CTA button */}
      {isAuthenticated && (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          style={styles.fab}
          aria-label="Créer une nouvelle session"
        >
          <Plus size={18} />
          <span>Créer une nouvelle session</span>
        </button>
      )}

      {modalOpen && (
        <BacktestSessionModal
          theme={theme}
          onClose={() => setModalOpen(false)}
          onCreated={handleCreated}
        />
      )}
    </section>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: 18,
    padding: '8px 14px 96px',
    maxWidth: 1360,
    width: '100%',
    margin: '0 auto',
  },
  heroRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
  },
  heading: {
    margin: 0,
    fontSize: 22,
    fontWeight: 700,
    letterSpacing: '-0.02em',
  },
  subheading: {
    margin: '4px 0 0',
    fontSize: 13,
  },
  statsRow: {
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap',
  },
  statCard: {
    minWidth: 96,
    padding: '10px 14px',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'solid',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: 500,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 700,
    fontVariantNumeric: 'tabular-nums',
  },
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    height: 38,
    padding: '0 12px',
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'solid',
    flex: '1 1 260px',
    maxWidth: 380,
  },
  searchInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: 13,
    width: '100%',
  },
  filterPills: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterBtn: {
    height: 34,
    padding: '0 12px',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: 14,
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'solid',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'transform 140ms ease, border-color 140ms ease',
  },
  skeletonCard: {
    height: 210,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'solid',
    opacity: 0.5,
  },
  cardTop: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardIdentity: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: 700,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  cardMeta: {
    fontSize: 11.5,
    fontWeight: 500,
  },
  statusBadge: {
    fontSize: 10.5,
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: 999,
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  cardDescription: {
    margin: 0,
    fontSize: 12,
    lineHeight: 1.4,
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  cardStats: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  infoPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '4px 8px',
    borderRadius: 6,
    fontSize: 11.5,
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
  },
  dateRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 11.5,
  },
  progressWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    background: 'linear-gradient(90deg, #2563eb, #10b981)',
  },
  cardFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    fontSize: 12,
    fontWeight: 600,
  },
  emptyCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: '48px 24px',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    textAlign: 'center',
  },
  emptyTitle: {
    margin: 0,
    fontSize: 16,
    fontWeight: 700,
  },
  emptyText: {
    margin: 0,
    fontSize: 13,
    maxWidth: 420,
  },
  primaryLink: {
    marginTop: 6,
    padding: '9px 18px',
    borderRadius: 8,
    backgroundColor: '#2563eb',
    color: '#ffffff',
    textDecoration: 'none',
    fontSize: 13,
    fontWeight: 600,
  },
  fab: {
    position: 'fixed',
    right: 22,
    bottom: 76,
    zIndex: 55,
    height: 46,
    padding: '0 18px',
    borderRadius: 999,
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 700,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    boxShadow: '0 10px 28px rgba(37, 99, 235, 0.45)',
    cursor: 'pointer',
  },
};
