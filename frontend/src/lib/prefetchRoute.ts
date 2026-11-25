const routePreloaders: Record<string, () => Promise<unknown>> = {
  '/dashboard': () => import('../pages/DashboardPage'),
  '/communautes': () => import('../pages/CommunitiesPage'),
  '/analysis/technical': () => import('../pages/TechnicalAnalysisPage'),
  '/analysis/psychological': () => import('../pages/PsychologicalAnalysisPage'),
  '/trades': () => import('../pages/TradesPage'),
  '/trades/new': () => import('../pages/AddTradePage'),
  '/trades/import': () => import('../pages/ImportTradesPage'),
  '/tools/calendar': () => import('../pages/CalendarPage'),
  '/tools/news': () => import('../pages/NewsPage'),
  '/tools/calculator': () => import('../pages/CalculatorPage'),
  '/tools/prices': () => import('../pages/PricesPage'),
  '/tools/backtest': () => import('../pages/BacktestPage'),
  '/backtest': () => import('../pages/BacktestPage'),
  '/reports/weekly': () => import('../pages/WeeklyReportPage'),
  '/reports/monthly': () => import('../pages/MonthlyReportPage'),
  '/settings': () => import('../pages/ProfilePage'),
  '/onboarding': () => import('../pages/OnboardingPage'),
  '/connect-broker': () => import('../pages/BrokerConnectionPage'),
  '/login-broker': () => import('../pages/BrokerConnectionPage'),
};

const prefetchedRoutes = new Set<string>();

export function prefetchRoute(path: string) {
  const preload = routePreloaders[path];
  if (!preload || prefetchedRoutes.has(path)) return;

  prefetchedRoutes.add(path);
  void preload().catch((error: unknown) => {
    prefetchedRoutes.delete(path);
    console.error(`Failed to prefetch route "${path}".`, error);
  });
}
