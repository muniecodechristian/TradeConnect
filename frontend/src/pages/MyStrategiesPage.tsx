import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Brain,
  CandlestickChart,
  Layers3,
  MoreVertical,
  Plus,
  Scale,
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

  return (
    <div className="my-strategies-page">
      <header className="my-strategies-hero">
        <div className="my-strategies-hero-content">
          <div>
            <span className="my-strategies-eyebrow">{t('navigation.tools')}</span>
            <h1>{t('pages.myStrategies.title')}</h1>
            <p>{t('pages.myStrategies.total', { count: strategies.length })}</p>
          </div>
          <button className="my-strategies-create" onClick={() => setIsCreateOpen(true)} type="button">
            <Plus aria-hidden="true" size={16} />
            {t('pages.myStrategies.add')}
          </button>
        </div>
      </header>

      <main className="my-strategies-content">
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
        ) : !isAuthenticated ? (
          <section className="my-strategies-empty">
            <h2>{t('pages.myStrategies.signInTitle')}</h2>
            <p>{t('pages.myStrategies.signInDescription')}</p>
            <Link to="/login">{t('auth.signIn')}</Link>
          </section>
        ) : strategies.length === 0 ? (
          <section className="my-strategies-empty">
            <h2>{t('pages.myStrategies.emptyTitle')}</h2>
            <p>{t('pages.myStrategies.emptyDescription')}</p>
            <button onClick={() => setIsCreateOpen(true)} type="button">
              <Plus aria-hidden="true" size={15} />
              {t('pages.myStrategies.add')}
            </button>
          </section>
        ) : (
          <section aria-label={t('navigation.myStrategies')} className="my-strategies-grid">
            {strategies.map((strategy, index) => {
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
