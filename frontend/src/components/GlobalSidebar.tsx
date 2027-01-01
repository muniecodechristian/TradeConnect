/**
 * GlobalSidebar — Architecture shadcn/ui Sidebar
 * Composants : SidebarProvider · Sidebar · SidebarHeader · SidebarContent
 *              SidebarGroup · SidebarGroupLabel · SidebarGroupContent
 *              SidebarMenu · SidebarMenuItem · SidebarMenuButton
 *              SidebarMenuSub · SidebarMenuSubItem · SidebarMenuSubButton
 *              SidebarFooter · SidebarRail · SidebarTrigger · useSidebar
 */

import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  lazy,
  Suspense,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  House,
  BarChart2,
  Brain,
  DollarSign,
  Wrench,
  FileText,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  CalendarDays,
  Moon,
  Sun,
  Bell,
  UserRound,
  LogOut,
  Plus,
  Search,
  Settings,
  UsersRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/useAuthStore';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { getIntlLocale } from '../i18n';
import { prefetchRoute } from '../lib/prefetchRoute';
import { AiAssistantModal } from './AiAssistantModal';
import { LanguageSelector } from './LanguageSelector';
import { SignOutButton } from './SignOutButton';
import { PageLoadingSkeleton } from './PageLoadingSkeleton';
import { PwaInstallPrompt } from './PwaInstallPrompt';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { UpgradeOffersModal } from './UpgradeOffersModal';
import './GlobalSidebar.css';

const AddTradeModal = lazy(() => import('./AddTradeModal'));
const PortfolioSetupModal = lazy(() =>
  import('../pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })),
);

/* ─────────────────────────────────────────────────────────────
   PAGE METADATA
───────────────────────────────────────────────────────────── */
const pageDetails: Record<string, { titleKey: string; subtitleKey: string }> = {
  '/dashboard':              { titleKey: 'pages.dashboard.title', subtitleKey: 'pages.dashboard.subtitle' },
  '/analysis/technical':     { titleKey: 'pages.technical.title', subtitleKey: 'pages.technical.subtitle' },
  '/analysis/psychological': { titleKey: 'pages.psychological.title', subtitleKey: 'pages.psychological.subtitle' },
  '/trades':                 { titleKey: 'pages.trades.title', subtitleKey: 'pages.trades.subtitle' },
  '/trades/import':          { titleKey: 'pages.importTrades.title', subtitleKey: 'pages.importTrades.subtitle' },
  '/tools/calendar':         { titleKey: 'pages.calendar.title', subtitleKey: 'pages.calendar.subtitle' },
  '/tools/news':             { titleKey: 'pages.news.title', subtitleKey: 'pages.news.subtitle' },
  '/tools/calculator':       { titleKey: 'pages.calculator.title', subtitleKey: 'pages.calculator.subtitle' },
  '/tools/prices':           { titleKey: 'pages.prices.title', subtitleKey: 'pages.prices.subtitle' },
  '/tools/my-strategies':    { titleKey: 'navigation.tools', subtitleKey: 'pages.myStrategies.subtitle' },
  '/tools/backtest':         { titleKey: 'pages.backtest.title', subtitleKey: 'pages.backtest.subtitle' },
  '/backtest':               { titleKey: 'pages.backtest.title', subtitleKey: 'pages.backtest.subtitle' },
  '/communautes':            { titleKey: 'pages.communities.title', subtitleKey: 'pages.communities.subtitle' },
  '/reports/weekly':         { titleKey: 'pages.weekly.title', subtitleKey: 'pages.weekly.subtitle' },
  '/reports/monthly':        { titleKey: 'pages.monthly.title', subtitleKey: 'pages.monthly.subtitle' },
  '/settings':               { titleKey: 'pages.settings.title', subtitleKey: 'pages.settings.subtitle' },
};

/* ─────────────────────────────────────────────────────────────
   useSidebar — HOOK (shadcn/ui pattern)
   state · open · setOpen · openMobile · setOpenMobile
   isMobile · toggleSidebar
───────────────────────────────────────────────────────────── */
interface SidebarContextValue {
  state: 'expanded' | 'collapsed';
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
}

const SidebarCtx = createContext<SidebarContextValue | null>(null);

export function useSidebar(): SidebarContextValue {
  const ctx = useContext(SidebarCtx);
  if (!ctx) throw new Error('useSidebar must be used inside <SidebarProvider>');
  return ctx;
}

/* ─────────────────────────────────────────────────────────────
   SidebarProvider
   Props : defaultOpen · open (controlled) · onOpenChange
───────────────────────────────────────────────────────────── */
interface SidebarProviderProps {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: ReactNode;
  style?: React.CSSProperties;
}

export function SidebarProvider({
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  className = '',
  children,
  style,
}: SidebarProviderProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [openMobile, setOpenMobile] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024);

  useEffect(() => {
    const updateIsMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) setOpenMobile(false);
    };
    window.addEventListener('resize', updateIsMobile);
    return () => window.removeEventListener('resize', updateIsMobile);
  }, []);

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = useCallback(
    (value: boolean) => {
      if (onOpenChange) onOpenChange(value);
      else setInternalOpen(value);
    },
    [onOpenChange],
  );

  const toggleSidebar = useCallback(() => {
    if (isMobile) setOpenMobile((v) => !v);
    else setOpen(!open);
  }, [isMobile, open, setOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar]);

  const state: 'expanded' | 'collapsed' = open ? 'expanded' : 'collapsed';

  return (
    <SidebarCtx.Provider value={{ state, open, setOpen, openMobile, setOpenMobile, isMobile, toggleSidebar }}>
      <div
        data-sidebar-state={state}
        style={style}
        className={`tc-sidebar-provider flex min-h-screen w-full ${className}`}
      >
        {children}
      </div>
    </SidebarCtx.Provider>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarTrigger — bouton toggle (shadcn/ui)
───────────────────────────────────────────────────────────── */
export function SidebarTrigger({ className = '' }: { className?: string }) {
  const { toggleSidebar } = useSidebar();
  return (
    <button
      type="button"
      aria-label="Toggle Sidebar"
      onClick={toggleSidebar}
      className={`tc-sidebar-trigger grid h-8 w-8 place-items-center rounded-lg border border-slate-700/60 bg-[#0a1e37] text-slate-300 hover:text-white transition ${className}`}
    >
      <PanelLeftOpen size={15} />
      <span className="sr-only">Toggle Sidebar</span>
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarRail — bande de redimensionnement
───────────────────────────────────────────────────────────── */
export function SidebarRail() {
  const { toggleSidebar } = useSidebar();
  return (
    <button
      type="button"
      aria-label="Toggle sidebar via rail"
      onClick={toggleSidebar}
      tabIndex={-1}
      className="tc-sidebar-rail absolute inset-y-0 -right-2 z-20 hidden w-4 cursor-col-resize items-center justify-center sm:flex
        after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] after:rounded-full after:bg-slate-700/50
        hover:after:bg-blue-500/60 transition"
    />
  );
}

/* ─────────────────────────────────────────────────────────────
   Sidebar (panel principal)
   Props : side · variant · collapsible
───────────────────────────────────────────────────────────── */
type SidebarProps = {
  side?: 'left' | 'right';
  variant?: 'sidebar' | 'floating' | 'inset';
  collapsible?: 'offcanvas' | 'icon' | 'none';
  className?: string;
  children?: ReactNode;
  dir?: 'ltr' | 'rtl';
};

export function Sidebar({
  side = 'left',
  variant = 'sidebar',
  collapsible = 'offcanvas',
  className = '',
  children,
  dir,
}: SidebarProps) {
  const { state, openMobile, setOpenMobile } = useSidebar();
  const collapsed = state === 'collapsed';

  return (
    <>
      {/* Mobile backdrop */}
      {openMobile && (
        <div
          className="tc-sidebar-backdrop fixed inset-0 z-40 bg-black/60"
          onClick={() => setOpenMobile(false)}
        />
      )}

      <aside
        data-side={side}
        data-variant={variant}
        data-collapsible={collapsible}
        data-state={state}
        dir={dir}
        className={[
          'tc-sidebar group flex flex-col shrink-0 select-none',
          `bg-[#0a0f1d] ${side === 'right' ? 'border-l border-r-0' : 'border-r border-l-0'} border-[#1e293b]/60`,
          collapsible === 'icon'
            ? (collapsed ? 'w-16' : 'w-60')
            : (collapsed ? 'w-0 border-r-0' : 'w-60'),
          openMobile ? 'is-mobile-open' : '',
          variant === 'floating' ? 'rounded-2xl m-2 h-[calc(100svh-1rem)] border border-slate-700/40 shadow-2xl' : '',
          className,
        ].join(' ')}
      >
        {children}
        <SidebarRail />
      </aside>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarHeader / SidebarContent / SidebarFooter
───────────────────────────────────────────────────────────── */
export function SidebarHeader({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`tc-sidebar-header flex flex-col gap-2 px-3 py-3 border-b border-[#1e293b]/40 shrink-0 ${className}`}>
      {children}
    </div>
  );
}

export function SidebarContent({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`tc-sidebar-content flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden py-2 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent ${className}`}>
      {children}
    </div>
  );
}

export function SidebarFooter({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`tc-sidebar-footer shrink-0 border-t border-[#1e293b]/40 px-3 py-3 ${className}`}>
      {children}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarGroup / SidebarGroupLabel / SidebarGroupContent / SidebarGroupAction
───────────────────────────────────────────────────────────── */
export function SidebarGroup({ className = '', children }: { className?: string; children?: ReactNode }) {
  return <div className={`tc-sidebar-group relative flex flex-col gap-0.5 px-2 ${className}`}>{children}</div>;
}

export function SidebarGroupLabel({
  className = '',
  children,
  onClick,
  'aria-expanded': ariaExpanded,
}: {
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
  'aria-expanded'?: boolean;
}) {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={ariaExpanded}
      className={[
        'tc-sidebar-group-label group/label flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2',
        'text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 transition-all cursor-pointer',
        collapsed ? 'justify-center' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}

export function SidebarGroupContent({ className = '', children }: { className?: string; children?: ReactNode }) {
  return <div className={`tc-sidebar-group-content ${className}`}>{children}</div>;
}

export function SidebarGroupAction({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <button type="button" className={`tc-sidebar-group-action absolute right-3 top-2 h-6 w-6 rounded-md text-slate-400 hover:text-white transition ${className}`}>
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarMenu / SidebarMenuItem
───────────────────────────────────────────────────────────── */
export function SidebarMenu({ className = '', children }: { className?: string; children?: ReactNode }) {
  return <ul className={`tc-sidebar-menu flex flex-col gap-0.5 ${className}`}>{children}</ul>;
}

export function SidebarMenuItem({ className = '', children }: { className?: string; children?: ReactNode }) {
  return <li className={`tc-sidebar-menu-item relative group/item ${className}`}>{children}</li>;
}

/* ─────────────────────────────────────────────────────────────
   SidebarMenuButton
   Props : isActive · tooltip · render (pour NavLink/Link)
───────────────────────────────────────────────────────────── */
interface SidebarMenuButtonProps {
  isActive?: boolean;
  tooltip?: string;
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
  asChild?: boolean;
}

export function SidebarMenuButton({
  isActive = false,
  tooltip,
  className = '',
  children,
  onClick,
}: SidebarMenuButtonProps) {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';

  return (
    <button
      type="button"
      title={collapsed && tooltip ? tooltip : undefined}
      onClick={onClick}
      data-active={isActive || undefined}
      className={[
        'tc-sidebar-menu-button peer/menu-button flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-xs font-medium outline-none transition-all',
        isActive
          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50',
        collapsed ? 'justify-center px-0' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarMenuAction
───────────────────────────────────────────────────────────── */
export function SidebarMenuAction({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <button
      type="button"
      className={`tc-sidebar-menu-action absolute right-1.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-md p-0.5 text-slate-400 hover:text-white opacity-0 group-hover/item:opacity-100 transition ${className}`}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarMenuBadge
───────────────────────────────────────────────────────────── */
export function SidebarMenuBadge({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <span className={`tc-sidebar-menu-badge ml-auto text-[10px] font-semibold tabular-nums text-slate-400 ${className}`}>
      {children}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarMenuSub / SidebarMenuSubItem / SidebarMenuSubButton
───────────────────────────────────────────────────────────── */
export function SidebarMenuSub({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <ul className={`tc-sidebar-menu-sub ml-7 mt-0.5 flex flex-col gap-0.5 border-l border-slate-700/50 pl-3 ${className}`}>
      {children}
    </ul>
  );
}

export function SidebarMenuSubItem({ className = '', children }: { className?: string; children?: ReactNode }) {
  return <li className={`tc-sidebar-menu-sub-item ${className}`}>{children}</li>;
}

export function SidebarMenuSubButton({
  isActive = false,
  className = '',
  children,
  onClick,
}: {
  isActive?: boolean;
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-active={isActive || undefined}
      className={[
        'tc-sidebar-menu-sub-button relative flex w-full items-center gap-1.5 py-1.5 pl-1 pr-2 text-xs rounded-md outline-none transition-all',
        'before:absolute before:-left-3 before:top-1/2 before:-translate-y-1/2 before:w-1.5 before:h-1.5 before:rounded-full',
        isActive
          ? 'text-blue-400 font-semibold before:bg-blue-500'
          : 'text-slate-400 hover:text-slate-200 before:bg-slate-600',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarMenuSkeleton
───────────────────────────────────────────────────────────── */
export function SidebarMenuSkeleton({ showIcon = true }: { showIcon?: boolean }) {
  return (
    <div className="flex h-8 items-center gap-2.5 rounded-lg px-2.5">
      {showIcon && <div className="h-4 w-4 rounded-sm bg-slate-700 animate-pulse" />}
      <div className="h-3 flex-1 rounded bg-slate-700 animate-pulse" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarInset — wrapper du contenu principal (variant inset)
───────────────────────────────────────────────────────────── */
export function SidebarInset({ className = '', style, children }: { className?: string; style?: React.CSSProperties; children?: ReactNode }) {
  return <div className={`tc-sidebar-inset relative flex flex-1 flex-col min-w-0 ${className}`} style={style}>{children}</div>;
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANTS INTERNES
───────────────────────────────────────────────────────────── */
function BrandMark() {
  return (
    <div className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center shrink-0 bg-blue-600/10">
      <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    </div>
  );
}

function AccountSignOut() {
  const { t } = useTranslation();
  return (
    <SignOutButton
      ariaLabel={t('navigation.signOut')}
      className="p-2 rounded-xl bg-[#111827] border border-slate-800 text-slate-400 hover:text-rose-400 transition"
    >
      <LogOut size={16} />
    </SignOutButton>
  );
}

/* ─────────────────────────────────────────────────────────────
   NAVIGATION DATA
───────────────────────────────────────────────────────────── */
const NAV_GROUPS = [
  {
    key: 'analysis',
    labelKey: 'navigation.analysis',
    icon: BarChart2,
    items: [
      { labelKey: 'navigation.technical', to: '/analysis/technical' },
      { labelKey: 'navigation.psychological', to: '/analysis/psychological' },
    ],
  },
  {
    key: 'trades',
    labelKey: 'navigation.trades',
    icon: DollarSign,
    items: [
      { labelKey: 'navigation.tradeList', to: '/trades' },
      { labelKey: 'navigation.importTrades', to: '/trades/import' },
    ],
  },
  {
    key: 'tools',
    labelKey: 'navigation.tools',
    icon: Wrench,
    items: [
      { labelKey: 'navigation.calendar', to: '/tools/calendar' },
      { labelKey: 'navigation.news', to: '/tools/news' },
      { labelKey: 'navigation.calculator', to: '/tools/calculator' },
      { labelKey: 'navigation.prices', to: '/tools/prices' },
      { labelKey: 'navigation.backtest', to: '/tools/backtest' },
      { labelKey: 'navigation.myStrategies', to: '/tools/my-strategies' },
    ],
  },
  {
    key: 'reports',
    labelKey: 'navigation.reports',
    icon: FileText,
    items: [
      { labelKey: 'navigation.weekly', to: '/reports/weekly' },
      { labelKey: 'navigation.monthly', to: '/reports/monthly' },
    ],
  },
];

/* ─────────────────────────────────────────────────────────────
   APP SIDEBAR CONTENT (menus)
───────────────────────────────────────────────────────────── */
function AppSidebarContent({ onCreateTrade }: { onCreateTrade: () => void }) {
  const { state, setOpenMobile, toggleSidebar } = useSidebar();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const collapsed = state === 'collapsed';
  const close = () => setOpenMobile(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    analysis: true,
    trades: true,
    tools: true,
    reports: true,
  });
  const toggleGroup = (key: string) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <>
      {/* ── HEADER ── */}
      <SidebarHeader>
        {collapsed ? (
          <div className="flex items-center justify-center w-full py-1">
            <button
              type="button"
              onClick={toggleSidebar}
              className="tc-chatgpt-toggle p-1.5 text-slate-400 hover:text-white"
              title={t('navigation.openSidebarShortcut')}
              aria-label={t('navigation.openSidebar')}
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between w-full px-1 min-h-[38px]">
            <NavLink
              to="/dashboard"
              onMouseEnter={() => prefetchRoute('/dashboard')}
              onFocus={() => prefetchRoute('/dashboard')}
              onClick={close}
              className="flex items-center gap-2.5 overflow-hidden"
            >
              <BrandMark />
              <div className="min-w-0">
                <h1 className="text-sm font-bold tracking-wide text-white leading-tight truncate">Trade Connect</h1>
                <p className="text-[9px] text-slate-400">{t('brand.journal')}</p>
              </div>
            </NavLink>

            <button
              type="button"
              onClick={toggleSidebar}
              className="tc-chatgpt-toggle p-1.5 text-slate-400 hover:text-white ml-auto"
              title={t('navigation.closeSidebarShortcut')}
              aria-label={t('navigation.closeSidebar')}
            >
              <PanelLeftClose size={18} />
            </button>
          </div>
        )}
      </SidebarHeader>

      {/* ── CONTENU SCROLLABLE ── */}
      <SidebarContent>

        <div className="px-2 py-1">
          <button
            type="button"
            onClick={() => { close(); onCreateTrade(); }}
            className={[
              'flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all',
              'tradeconnect-sidebar-create-trade border-0 cursor-pointer bg-blue-600 text-white hover:bg-blue-500 shadow-md shadow-blue-600/20',
              collapsed ? 'justify-center px-0' : '',
            ].join(' ')}
          >
            <Plus size={14} className="shrink-0" />
            {!collapsed && <span>{t('navigation.createTrade')}</span>}
          </button>
        </div>

        {/* Dashboard */}
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <NavLink
                to="/dashboard"
                onMouseEnter={() => prefetchRoute('/dashboard')}
                onFocus={() => prefetchRoute('/dashboard')}
                onClick={close}
                className="block"
              >
                {({ isActive }) => (
                  <SidebarMenuButton isActive={isActive} tooltip={t('navigation.dashboard')}>
                    <LayoutDashboard size={16} className="shrink-0" />
                  {!collapsed && <span>{t('navigation.dashboard')}</span>}
                  </SidebarMenuButton>
                )}
              </NavLink>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {/* Groupes avec sous-menus (Analyse · Trades · Outils · Rapports) */}
        {NAV_GROUPS.map((group) => {
          const Icon = group.icon;
          const isGroupActive = group.items.some((item) => pathname.startsWith(item.to));
          const isOpen = openGroups[group.key];

          return (
            <Fragment key={group.key}>
            <SidebarGroup key={group.key}>
              <SidebarMenu>
                <SidebarMenuItem>
                  {/* Label / toggle */}
                  <SidebarGroupLabel
                    onClick={() => toggleGroup(group.key)}
                    aria-expanded={isOpen}
                  >
                    <Icon
                      size={16}
                      className={`shrink-0 ${isGroupActive ? 'text-blue-400' : 'text-slate-500'}`}
                    />
                    {!collapsed && (
                      <>
                        <span className={`flex-1 text-left ${isGroupActive ? 'text-slate-200' : ''}`}>
                          {t(group.labelKey)}
                        </span>
                        <ChevronDown
                          size={13}
                          className={`ml-auto text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </>
                    )}
                  </SidebarGroupLabel>

                  {/* Sous-menu */}
                  {!collapsed && isOpen && (
                    <SidebarMenuSub>
                      {group.items.map((item) => (
                        <SidebarMenuSubItem key={item.to}>
                          <NavLink
                            to={item.to}
                            onMouseEnter={() => prefetchRoute(item.to)}
                            onFocus={() => prefetchRoute(item.to)}
                            onClick={close}
                            className="block"
                          >
                            {({ isActive }) => (
                              <SidebarMenuSubButton isActive={isActive}>
                                {t(item.labelKey)}
                              </SidebarMenuSubButton>
                            )}
                          </NavLink>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  )}
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
            {group.key === 'analysis' && (
              <SidebarGroup>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <NavLink
                      to="/communautes"
                      onMouseEnter={() => prefetchRoute('/communautes')}
                      onFocus={() => prefetchRoute('/communautes')}
                      onClick={close}
                      className="block"
                    >
                      {({ isActive }) => (
                        <SidebarMenuButton isActive={isActive} tooltip={t('navigation.communities')}>
                          <UsersRound size={16} className="shrink-0" />
                          {!collapsed && <span>{t('navigation.communities')}</span>}
                        </SidebarMenuButton>
                      )}
                    </NavLink>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroup>
            )}
            </Fragment>
          );
        })}

        {/* Paramètres */}
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <NavLink
                to="/settings"
                onMouseEnter={() => prefetchRoute('/settings')}
                onFocus={() => prefetchRoute('/settings')}
                onClick={close}
                className="block"
              >
                {({ isActive }) => (
                  <SidebarMenuButton isActive={isActive} tooltip={t('navigation.settings')}>
                    <Settings size={16} className="shrink-0" />
                  {!collapsed && <span>{t('navigation.settings')}</span>}
                  </SidebarMenuButton>
                )}
              </NavLink>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

      </SidebarContent>

      {/* ── FOOTER ── */}
      {!collapsed && (
        <SidebarFooter>
          {/* Citation */}
          <div className="mb-3 rounded-xl border border-slate-800/80 bg-[#111827]/80 p-3">
            <p className="text-[10px] italic text-slate-300 leading-relaxed">
              {t('sidebar.quote')}
            </p>
          </div>
          {/* Branding footer */}
          <SidebarMenu>
            <SidebarMenuItem>
              <NavLink
                to="/settings"
                onMouseEnter={() => prefetchRoute('/settings')}
                onFocus={() => prefetchRoute('/settings')}
                onClick={close}
                className="block"
              >
                {() => (
                  <SidebarMenuButton isActive={false} className="!py-2 !px-2 hover:bg-slate-800/40">
                    <div className="w-7 h-7 rounded-lg border border-slate-700 bg-blue-600/10 flex items-center justify-center text-[10px] font-bold text-blue-400 shrink-0">
                      TC
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-white leading-tight">Trade Connect</div>
                      <div className="text-[9px] text-slate-400">Trade Smarter, Grow Faster</div>
                    </div>
                  </SidebarMenuButton>
                )}
              </NavLink>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      )}
    </>
  );
}

/* ─────────────────────────────────────────────────────────────
   GLOBAL SIDEBAR — EXPORT PRINCIPAL
   Structure shadcn/ui :
     SidebarProvider
       ├── Sidebar (panel)
       │   ├── SidebarHeader
       │   ├── SidebarContent  (scrollable)
       │   │   ├── SidebarGroup > SidebarMenu > SidebarMenuItem > SidebarMenuButton
       │   │   └── SidebarGroup > SidebarGroupLabel > SidebarMenuSub > SidebarMenuSubButton
       │   ├── SidebarFooter
       │   └── SidebarRail
       └── SidebarInset  (topbar + main content)
           ├── <header> (topbar sticky)
           └── <main> (Outlet)
───────────────────────────────────────────────────────────── */
export function GlobalSidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const direction = i18n.dir(i18n.resolvedLanguage ?? 'fr');
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [createTradeModalOpen, setCreateTradeModalOpen] = useState(false);
  const [portfolioSetupModalOpen, setPortfolioSetupModalOpen] = useState(false);
  const [upgradeOffersOpen, setUpgradeOffersOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const portfolios = usePortfolioStore((state) => state.portfolios);
  const selectedPortfolioId = usePortfolioStore((state) => state.selectedPortfolioId);
  const portfoliosLoading = usePortfolioStore((state) => state.isLoading);
  const portfoliosError = usePortfolioStore((state) => state.error);
  const fetchPortfolios = usePortfolioStore((state) => state.fetchPortfolios);
  const clearPortfolioData = usePortfolioStore((state) => state.clearUserData);
  const setSelectedPortfolioId = usePortfolioStore((state) => state.setSelectedPortfolioId);
  const portfolioLimitReached = user?.plan === 'free'
    && portfolios.filter((portfolio) => !portfolio.isDefault).length >= 1;
  const selectedAsset = 'ALL';
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return localStorage.getItem('tradeconnect-theme') === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  });

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    const pageContent = document.querySelector<HTMLElement>('.tc-page-content');
    pageContent?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    pageContent?.querySelectorAll<HTMLElement>('*').forEach((el) => {
      const { overflowY } = window.getComputedStyle(el);
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollTop > 0) {
        el.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    });
  }, [pathname]);

  const isBacktestHubRoute = pathname === '/backtest' || pathname === '/tools/backtest';
  const isBacktestChartRoute = /^\/(?:tools\/)?backtest\/[^/]+$/.test(pathname);
  const isBacktestRoute = isBacktestHubRoute || isBacktestChartRoute;
  const page = pageDetails[pathname]
    ?? (isBacktestChartRoute ? pageDetails['/backtest'] : undefined)
    ?? pageDetails['/dashboard'];
  const formattedDate = new Intl.DateTimeFormat(getIntlLocale(i18n.resolvedLanguage ?? 'fr'), {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${selectedDate}T12:00:00Z`));

  useEffect(() => {
    if (isAuthenticated) void fetchPortfolios();
    else clearPortfolioData();
  }, [clearPortfolioData, fetchPortfolios, isAuthenticated]);

  function selectPortfolio(value: string) {
    if (value === 'ADD_PORTFOLIO') {
      if (portfolioLimitReached) {
        setUpgradeOffersOpen(true);
      } else {
        setPortfolioSetupModalOpen(true);
      }
      return;
    }
    setSelectedPortfolioId(value === 'ALL' ? null : value);
  }

  const toggleTheme = () => {
    setTheme((cur) => {
      const next = cur === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('tradeconnect-theme', next); } catch { /* noop */ }
      return next;
    });
  };

  const openCreateTradeModal = () => setCreateTradeModalOpen(true);
  const openPortfolioSetupModal = useCallback(() => setPortfolioSetupModalOpen(true), []);
  const closePortfolioSetupModal = useCallback(() => setPortfolioSetupModalOpen(false), []);

  const [sidebarOpen, setSidebarOpen] = useState(!isBacktestChartRoute);
  const sidebarOpenRef = useRef(sidebarOpen);
  sidebarOpenRef.current = sidebarOpen;
  const sidebarOpenBeforeBacktestRef = useRef<boolean | null>(null);
  const prevIsBacktestChartRef = useRef(isBacktestChartRoute);

  useEffect(() => {
    const wasBacktestChart = prevIsBacktestChartRef.current;
    prevIsBacktestChartRef.current = isBacktestChartRoute;

    if (isBacktestChartRoute && !wasBacktestChart) {
      sidebarOpenBeforeBacktestRef.current = sidebarOpenRef.current;
      setSidebarOpen(false);
    } else if (!isBacktestChartRoute && wasBacktestChart) {
      setSidebarOpen(sidebarOpenBeforeBacktestRef.current ?? true);
      sidebarOpenBeforeBacktestRef.current = null;
    }
  }, [isBacktestChartRoute]);

  return (
    <SidebarProvider
      open={sidebarOpen}
      onOpenChange={setSidebarOpen}
      className={isBacktestChartRoute ? 'tc-sidebar-provider--backtest' : ''}
    >
      <div
        className={`tradeconnect-layout min-h-screen bg-[#070b14] text-slate-100 font-sans flex w-full${isBacktestChartRoute ? ' tradeconnect-layout--backtest' : ''}`}
        data-theme={theme}
        dir={direction}
      >

        {/* ── SIDEBAR PANEL ── */}
        {!isBacktestChartRoute && (
          <Sidebar collapsible="icon" dir={direction} side={direction === 'rtl' ? 'right' : 'left'}>
            <AppSidebarContent onCreateTrade={openCreateTradeModal} />
          </Sidebar>
        )}

        {/* ── MAIN ZONE (topbar + content) ── */}
        <SidebarInset
          className={`tradeconnect-main-column flex flex-col transition-[margin] duration-200 ease-linear`}
        >

          {/* ── TOPBAR ── */}
          {!isBacktestChartRoute && (
          <header className="tradeconnect-topbar sticky top-0 z-30 min-h-16 bg-[#070b14]/90 border-b border-slate-800/60 px-5 lg:px-6 flex items-center justify-between shrink-0 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              {/* SidebarTrigger inline — toggle desktop/mobile */}
              <SidebarTriggerInTopbar />
              <div>
                <h2 className="text-base font-bold tracking-tight text-white">{t(page.titleKey)}</h2>
                <p className="text-[10px] text-slate-400">{t(page.subtitleKey)}</p>
              </div>
            </div>

            {/* Actions topbar */}
            <div className="tradeconnect-topbar-actions flex items-center gap-2">
              {/* Filtre date */}
              <div className="tradeconnect-filter-control">
                <CalendarDays className="w-3.5 h-3.5 text-blue-400" />
                <input
                  aria-label={t('navigation.dateFilter')}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => { if (e.target.value) setSelectedDate(e.target.value); }}
                  type="date"
                  value={selectedDate}
                />
                <span className="tradeconnect-filter-date-label">{formattedDate}</span>
              </div>
              {/* Sélecteur de portefeuille */}
              <div className="tradeconnect-filter-control tradeconnect-asset-filter">
                <Select onValueChange={selectPortfolio} value={selectedPortfolioId ?? 'ALL'}>
                  <SelectTrigger aria-label={t('navigation.portfolioFilter')} className="tradeconnect-asset-filter-trigger">
                    <SelectValue placeholder={t('navigation.allPortfolios')} />
                  </SelectTrigger>
                  <SelectContent align="end">
                    <SelectItem value="ALL">{t('navigation.allPortfolios')}</SelectItem>
                    {portfolios.map((portfolio) => (
                      <SelectItem key={portfolio.id} value={portfolio.id}>
                        {portfolio.name} · {portfolio.currency}
                      </SelectItem>
                    ))}
                    {portfolios.length === 0 && (
                      <SelectItem disabled value="NO_PORTFOLIOS">
                        {portfoliosLoading ? t('navigation.loadingPortfolios') : portfoliosError || t('navigation.noPortfolios')}
                      </SelectItem>
                    )}
                    {isAuthenticated && (
                      <SelectItem disabled={portfoliosLoading} value="ADD_PORTFOLIO">
                        + {t('navigation.addPortfolio')}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {isAuthenticated && (
                  <button
                    aria-label={t('navigation.addPortfolio')}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-blue-400/40 bg-blue-600 text-white transition-colors hover:bg-blue-500 disabled:cursor-wait disabled:opacity-50"
                    disabled={portfoliosLoading}
                    onClick={() => selectPortfolio('ADD_PORTFOLIO')}
                    title={t('navigation.addPortfolio')}
                    type="button"
                  >
                    <Plus aria-hidden="true" className="h-4 w-4" />
                  </button>
                )}
              </div>
              <LanguageSelector />
              {/* Thème */}
              <button
                aria-label={theme === 'dark' ? t('navigation.lightTheme') : t('navigation.darkTheme')}
                className="tradeconnect-theme-toggle grid w-8 h-8 place-items-center rounded-lg border border-[#17385f] bg-[#081a31] text-slate-300"
                onClick={toggleTheme}
                title={theme === 'dark' ? t('navigation.lightTheme') : t('navigation.darkTheme')}
                type="button"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                aria-label={t('navigation.createTrade')}
                className="tradeconnect-create-trade-top"
                onClick={openCreateTradeModal}
                type="button"
              >
                <Plus className="w-4 h-4" />
                <span>{t('navigation.createTrade')}</span>
              </button>
              {/* Profil + Notifs */}
              <div className="tradeconnect-glass-actions" aria-label={t('navigation.accountActions')}>
                <div className="tradeconnect-notification-wrap">
                  <button
                    aria-expanded={notificationsOpen}
                    aria-label={t('navigation.notifications')}
                    className="tradeconnect-glass-action"
                    onClick={() => setNotificationsOpen((o) => !o)}
                    type="button"
                  >
                    <Bell className="w-4 h-4" />
                    <span className="tradeconnect-notification-dot" aria-hidden="true" />
                  </button>
                  {notificationsOpen && (
                    <div className="tradeconnect-notification-popover" role="status">
                      <strong>{t('navigation.notifications')}</strong>
                      <p>{t('navigation.notificationsEmpty')}</p>
                    </div>
                  )}
                </div>
                <Link
                  aria-label={t('navigation.profileSettings')}
                  className="tradeconnect-glass-action tradeconnect-profile-action"
                  onClick={() => setNotificationsOpen(false)}
                  to="/settings"
                >
                  <span className="tradeconnect-profile-avatar"><UserRound className="w-4 h-4" /></span>
                  <span className="tradeconnect-profile-copy">
                    <strong>{user?.displayName ?? 'Trade Connect'}</strong>
                    <small>{user?.email ?? t('navigation.trades')}</small>
                  </span>
                </Link>
              </div>
              {isAuthenticated && <AccountSignOut />}
            </div>
          </header>
          )}

          {/* ── MOBILE TABBAR ── */}
          {!isBacktestChartRoute && (
            <MobileTabbar
              pathname={pathname}
              notificationsOpen={notificationsOpen}
              setNotificationsOpen={setNotificationsOpen}
            />
          )}

          {/* ── PAGE CONTENT ── */}
          <main
            className={`tc-page-content tradeconnect-page-content flex-1 min-w-0 bg-[#070b14]${isBacktestChartRoute ? ' tc-page-content--backtest' : ''}`}
          >
            <Suspense fallback={<PageLoadingSkeleton />}>
              <Outlet context={{ selectedDate, selectedAsset, selectedPortfolioId, theme, openCreateTradeModal }} />
            </Suspense>
          </main>

        </SidebarInset>

        <PwaInstallPrompt />

        {/* ── FAB IA COACH ── */}
        {!isBacktestRoute && (
          <button
            aria-label={t('navigation.assistant')}
            className="tradeconnect-ai-fab"
            onClick={() => setAssistantOpen((o) => !o)}
            type="button"
          >
            <img alt="" src="/assistant/tradeconnect-robot.svg" />
            <span className="tradeconnect-ai-tooltip">{t('navigation.assistant')}</span>
          </button>
        )}

        {/* ── FAB CRÉER TRADE ── */}
        {pathname !== '/communautes' && !isBacktestRoute && (
          <button aria-label={t('navigation.createTrade')} className="tradeconnect-create-trade-fab" onClick={openCreateTradeModal} type="button">
            <Plus aria-hidden="true" size={23} />
            <span className="tradeconnect-create-trade-tooltip">{t('navigation.createTrade')}</span>
          </button>
        )}

        {/* ── MODAL ASSISTANT ── */}
        {assistantOpen && (
          <AiAssistantModal
            isAuthenticated={isAuthenticated}
            onClose={() => setAssistantOpen(false)}
            onSignIn={() => { setAssistantOpen(false); navigate('/login'); }}
          />
        )}
        {createTradeModalOpen && (
          <Suspense fallback={<PageLoadingSkeleton fullScreen />}>
            <AddTradeModal
              onClose={() => setCreateTradeModalOpen(false)}
              onCreatePortfolio={openPortfolioSetupModal}
            />
          </Suspense>
        )}
        {portfolioSetupModalOpen && (
          <Suspense fallback={<PageLoadingSkeleton fullScreen />}>
            <PortfolioSetupModal modalMode onClose={closePortfolioSetupModal} />
          </Suspense>
        )}
        {upgradeOffersOpen && <UpgradeOffersModal onClose={() => setUpgradeOffersOpen(false)} />}
      </div>
    </SidebarProvider>
  );
}

/* ─────────────────────────────────────────────────────────────
   SidebarTrigger inline dans le topbar — lit le contexte
───────────────────────────────────────────────────────────── */
function SidebarTriggerInTopbar() {
  const { toggleSidebar, open, openMobile, isMobile } = useSidebar();
  const { t } = useTranslation();
  const label = isMobile
    ? (openMobile ? t('navigation.closeMenu') : t('navigation.openMenu'))
    : (open ? t('navigation.closeSidebar') : t('navigation.openSidebar'));
  return (
    <button
      aria-label={label}
      className="tc-sidebar-trigger grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition"
      onClick={toggleSidebar}
      type="button"
      title={label}
    >
      {isMobile ? (openMobile ? <X size={17} /> : <Menu size={17} />) : (open ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />)}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   MOBILE TABBAR
───────────────────────────────────────────────────────────── */
function MobileTabbar({
  pathname,
  notificationsOpen,
  setNotificationsOpen,
}: {
  pathname: string;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
}) {
  const { t } = useTranslation();
  return (
    <nav
      className={`tradeconnect-mobile-tabbar${pathname === '/communautes' ? ' tradeconnect-mobile-tabbar--community' : ''}`}
      aria-label={t('navigation.mobileNavigation')}
    >
      {pathname === '/communautes' ? (
        <>
          <Link
            aria-label={t('navigation.home')}
            className="tradeconnect-mobile-tab"
            onClick={() => setNotificationsOpen(false)}
            to="/dashboard"
          >
            <House className="w-5 h-5" />
            <span>{t('navigation.home')}</span>
          </Link>
          <Link
            aria-label={t('community.feed')}
            aria-current="page"
            className="tradeconnect-mobile-tab is-active"
            onClick={() => setNotificationsOpen(false)}
            to="/communautes"
          >
            <UsersRound className="w-5 h-5" />
            <span>{t('community.feed')}</span>
          </Link>
          <button
            aria-label={t('community.searchPosts')}
            className="tradeconnect-mobile-tab"
            onClick={() => {
              document.querySelector<HTMLInputElement>('.twk-global-search input')?.focus();
              setNotificationsOpen(false);
            }}
            type="button"
          >
            <Search className="w-5 h-5" />
            <span>{t('community.search')}</span>
          </button>
          <Link
            aria-label={t('navigation.settings')}
            className="tradeconnect-mobile-tab"
            onClick={() => setNotificationsOpen(false)}
            to="/settings"
          >
            <UserRound className="w-5 h-5" />
            <span>{t('navigation.settings')}</span>
          </Link>
        </>
      ) : (
        <>
      <Link
        aria-label={t('navigation.home')}
        title={t('navigation.home')}
        aria-current={pathname === '/dashboard' ? 'page' : undefined}
        className={`tradeconnect-mobile-tab${pathname === '/dashboard' ? ' is-active' : ''}`}
        onMouseEnter={() => prefetchRoute('/dashboard')}
        onFocus={() => prefetchRoute('/dashboard')}
        onClick={() => setNotificationsOpen(false)}
        to="/dashboard"
      >
        <House className="w-5 h-5" />
      </Link>
      <Link
        aria-label={t('pages.technical.title')}
        title={t('pages.technical.title')}
        aria-current={pathname === '/analysis/technical' ? 'page' : undefined}
        className={`tradeconnect-mobile-tab${pathname === '/analysis/technical' ? ' is-active' : ''}`}
        onMouseEnter={() => prefetchRoute('/analysis/technical')}
        onFocus={() => prefetchRoute('/analysis/technical')}
        onClick={() => setNotificationsOpen(false)}
        to="/analysis/technical"
      >
        <BarChart2 className="w-5 h-5" />
      </Link>
      <Link
        aria-label={t('pages.psychological.title')}
        title={t('pages.psychological.title')}
        aria-current={pathname === '/analysis/psychological' ? 'page' : undefined}
        className={`tradeconnect-mobile-tab${pathname === '/analysis/psychological' ? ' is-active' : ''}`}
        onMouseEnter={() => prefetchRoute('/analysis/psychological')}
        onFocus={() => prefetchRoute('/analysis/psychological')}
        onClick={() => setNotificationsOpen(false)}
        to="/analysis/psychological"
      >
        <Brain className="w-5 h-5" />
      </Link>
      <button
        aria-expanded={notificationsOpen}
        aria-label={t('navigation.notifications')}
        title={t('navigation.notifications')}
        className={`tradeconnect-mobile-tab${notificationsOpen ? ' is-active' : ''}`}
        onClick={() => setNotificationsOpen((o) => !o)}
        type="button"
      >
        <Bell className="w-5 h-5" />
        <span className="tradeconnect-notification-dot" aria-hidden="true" />
      </button>
      <Link
        aria-label={t('navigation.settings')}
        title={t('navigation.settings')}
        className={`tradeconnect-mobile-tab${pathname === '/settings' ? ' is-active' : ''}`}
        onMouseEnter={() => prefetchRoute('/settings')}
        onFocus={() => prefetchRoute('/settings')}
        onClick={() => setNotificationsOpen(false)}
        to="/settings"
      >
        <UserRound className="w-5 h-5" />
      </Link>
        </>
      )}
      {notificationsOpen && (
        <div className="tradeconnect-notification-popover tradeconnect-mobile-notification-popover" role="status">
          <strong>{t('navigation.notifications')}</strong>
          <p>{t('navigation.notificationsEmpty')}</p>
        </div>
      )}
    </nav>
  );
}
