import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SignOutButton } from './SignOutButton';
import './PageLoadingSkeleton.css';

function SkeletonBlock({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`tc-skeleton-block ${className}`} />;
}

function SkeletonPageContent() {
  return (
    <div className="tc-skeleton-page-content" aria-hidden="true">
      <div className="tc-skeleton-page-heading">
        <SkeletonBlock className="tc-skeleton-heading-kicker" />
        <SkeletonBlock className="tc-skeleton-heading-title" />
        <SkeletonBlock className="tc-skeleton-heading-subtitle" />
      </div>
      <div className="tc-skeleton-metrics">
        {[1, 2, 3, 4].map((item) => (
          <div className="tc-skeleton-card tc-skeleton-metric" key={item}>
            <SkeletonBlock className="tc-skeleton-label" />
            <SkeletonBlock className="tc-skeleton-value" />
            <SkeletonBlock className="tc-skeleton-caption" />
          </div>
        ))}
      </div>
      <div className="tc-skeleton-panels">
        <div className="tc-skeleton-card tc-skeleton-chart">
          <div className="tc-skeleton-panel-heading">
            <SkeletonBlock className="tc-skeleton-label" />
            <SkeletonBlock className="tc-skeleton-caption" />
          </div>
          <div className="tc-skeleton-chart-lines"><i /><i /><i /><i /></div>
          <div className="tc-skeleton-chart-path" />
        </div>
        <div className="tc-skeleton-card tc-skeleton-side-panel">
          <SkeletonBlock className="tc-skeleton-label" />
          <SkeletonBlock className="tc-skeleton-side-value" />
          <SkeletonBlock className="tc-skeleton-side-value short" />
          <SkeletonBlock className="tc-skeleton-side-value" />
          <SkeletonBlock className="tc-skeleton-side-value short" />
        </div>
      </div>
      <div className="tc-skeleton-card tc-skeleton-table">
        <SkeletonBlock className="tc-skeleton-label" />
        {[1, 2, 3, 4].map((item) => <SkeletonBlock className="tc-skeleton-table-row" key={item} />)}
      </div>
    </div>
  );
}

export function PageLoadingSkeleton({
  fullScreen = false,
  showSignOut = false,
}: {
  fullScreen?: boolean;
  showSignOut?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div
      aria-busy="true"
      aria-label={t('common.loading')}
      className={`tc-page-skeleton${fullScreen ? ' is-fullscreen' : ''}`}
      role="status"
    >
      {fullScreen && (
        <aside className="tc-skeleton-sidebar" aria-hidden="true">
          <div className="tc-skeleton-brand"><SkeletonBlock className="tc-skeleton-brand-mark" /><SkeletonBlock className="tc-skeleton-brand-name" /></div>
          <div className="tc-skeleton-nav-list">
            {[1, 2, 3, 4, 5, 6, 7].map((item) => (
              <div className={`tc-skeleton-nav-item${item === 1 ? ' active' : ''}`} key={item}>
                <SkeletonBlock className="tc-skeleton-nav-icon" /><SkeletonBlock className="tc-skeleton-nav-label" />
              </div>
            ))}
          </div>
          <SkeletonBlock className="tc-skeleton-sidebar-footer" />
        </aside>
      )}
      <div className="tc-skeleton-main">
        {fullScreen && (
          <header className="tc-skeleton-topbar" aria-hidden="true">
            <div><SkeletonBlock className="tc-skeleton-topbar-title" /><SkeletonBlock className="tc-skeleton-topbar-subtitle" /></div>
            <div className="tc-skeleton-topbar-actions">
              <SkeletonBlock />
              <SkeletonBlock />
              <SkeletonBlock />
              {showSignOut && (
                <SignOutButton
                  ariaLabel={t('navigation.signOut')}
                  className="tc-skeleton-signout-button"
                >
                  <LogOut aria-hidden="true" size={14} />
                  <span>{t('navigation.signOut')}</span>
                </SignOutButton>
              )}
            </div>
          </header>
        )}
        <SkeletonPageContent />
        {fullScreen && (
          <div className="tc-skeleton-mobile-tabs" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((item) => <SkeletonBlock className="tc-skeleton-nav-icon" key={item} />)}
          </div>
        )}
      </div>
    </div>
  );
}
