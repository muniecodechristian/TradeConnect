import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Brain,
  CandlestickChart,
  Layers3,
  MoreVertical,
  Plus,
  Scale,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { StrategyCreateModal } from '../components/StrategyCreateModal';
import { useAuthStore } from '../store/useAuthStore';
import { useStrategiesStore } from '../store/useStrategiesStore';
import './MyStrategiesPage.css';

const strategyIcons = [CandlestickChart, Brain, Target, TrendingUp, Scale, Layers3];
const strategyTones = ['is-cyan', 'is-violet', 'is-blue', 'is-purple', 'is-amber', 'is-green'];

export default function MyStrategiesPage() {
  const { t, i18n } = useTranslation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const strategies = useStrategiesStore((state) => state.strategies);
  const isLoading = useStrategiesStore((state) => state.isLoading);
  const error = useStrategiesStore((state) => state.error);
  const fetchStrategies = useStrategiesStore((state) => state.fetchStrategies);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    void fetchStrategies();
  }, [fetchStrategies, isAuthenticated]);

  const dateFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? 'fr', { dateStyle: 'medium' });
  const formatDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
  };
  const now = Date.now();
  const demoStrategies = [
    {
      id: 'demo-trend-pullback',
      name: t('pages.myStrategies.demoTrendName'),
      description: t('pages.myStrategies.demoTrendDescription'),
      createdAt: new Date(now - 21 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'demo-breakout-retest',
      name: t('pages.myStrategies.demoBreakoutName'),
      description: t('pages.myStrategies.demoBreakoutDescription'),
      createdAt: new Date(now - 16 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'demo-session-momentum',
      name: t('pages.myStrategies.demoSessionName'),
      description: t('pages.myStrategies.demoSessionDescription'),
      createdAt: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
  const showingDemoData = strategies.length === 0;
  const visibleStrategies = showingDemoData ? demoStrategies : strategies;

  return (
    <div className="my-strategies-page">
      <header className="my-strategies-hero">
        <div className="my-strategies-hero-content">
          <div>
            <span className="my-strategies-eyebrow">{t('navigation.tools')}</span>
            <h1>{t('pages.myStrategies.title')}</h1>
            <p>
              {showingDemoData
                ? t('pages.myStrategies.demoTotal', { count: demoStrategies.length })
                : t('pages.myStrategies.total', { count: strategies.length })}
            </p>
          </div>
          <button className="my-strategies-create" onClick={() => setIsCreateOpen(true)} type="button">
            <Plus aria-hidden="true" size={16} />
            {t('pages.myStrategies.add')}
          </button>
        </div>
      </header>

      <main className="my-strategies-content">
        {showingDemoData && !isLoading && (
          <div className="my-strategies-demo-notice" role="note">
            <Sparkles aria-hidden="true" size={15} />
            <span>{t('pages.myStrategies.demoNotice')}</span>
          </div>
        )}

        {error && (
          <div className="my-strategies-error" role="alert">
            <span>{error}</span>
            <button onClick={() => void fetchStrategies()} type="button">
              {t('pages.myStrategies.retry')}
            </button>
          </div>
        )}

        {isLoading ? (
          <section aria-busy="true" aria-label={t('pages.myStrategies.loading')} className="my-strategies-grid">
            {Array.from({ length: 3 }, (_, index) => (
              <div aria-hidden="true" className="my-strategy-card my-strategy-skeleton" key={index} />
            ))}
          </section>
        ) : (
          <section aria-label={t('navigation.myStrategies')} className="my-strategies-grid">
            {visibleStrategies.map((strategy, index) => {
              const Icon = strategyIcons[index % strategyIcons.length];
              const tone = strategyTones[index % strategyTones.length];

              return (
                <article className="my-strategy-card" key={strategy.id}>
                  <div className="my-strategy-card-top">
                    <span className={`my-strategy-icon ${tone}`}>
                      <Icon aria-hidden="true" size={19} />
                    </span>
                    <MoreVertical aria-hidden="true" className="my-strategy-more" size={17} />
                  </div>
                  <h2>{strategy.name}</h2>
                  <p>{strategy.description || t('pages.myStrategies.noDescription')}</p>
                  <div className="my-strategy-tags">
                    <span>{t('pages.myStrategies.createdAt', { date: formatDate(strategy.createdAt) })}</span>
                    <span>{t('pages.myStrategies.updatedAt', { date: formatDate(strategy.updatedAt) })}</span>
                  </div>
                  <Link className="my-strategy-action" to="/tools/backtest">
                    {t('navigation.backtest')}
                    <ArrowUpRight aria-hidden="true" size={14} />
                  </Link>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {isCreateOpen && <StrategyCreateModal onClose={() => setIsCreateOpen(false)} />}
    </div>
  );
}
