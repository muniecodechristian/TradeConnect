import { useLayoutEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  House,
  BarChart2,
  DollarSign,
  Wrench,
  FileText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  CalendarDays,
  Moon,
  Sun,
  Bell,
  UserRound,
  LogOut,
  Plus,
} from 'lucide-react';
import { useClerk } from '@clerk/react';
import { useAuthStore } from '../store/useAuthStore';
import { AiAssistantModal } from './AiAssistantModal';

const pageDetails: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'Dashboard',
    subtitle: 'Vue d’ensemble de votre performance et de votre progression.',
  },
  '/analysis/technical': {
    title: 'Analyse Technique Avancée',
    subtitle: 'Analyse détaillée de vos performances basées sur les indicateurs techniques.',
  },
  '/analysis/psychological': { title: 'Analyse psychologique', subtitle: 'Analyse de tes émotions et de ta discipline.' },
  '/trades': { title: 'Liste de Trade', subtitle: 'Consultez vos trades.' },
  '/trades/new': { title: 'Ajouter un Trade', subtitle: 'Ajoutez un trade à votre journal.' },
  '/trades/import': { title: 'Télécharger des Trades', subtitle: 'Importez vos trades.' },
  '/tools/calendar': { title: 'Calendrier', subtitle: 'Calendrier de trading.' },
  '/tools/news': { title: 'News', subtitle: 'Actualités des marchés.' },
  '/tools/calculator': { title: 'Calculateur (Lot x Swap)', subtitle: 'Outils de calcul pour vos trades.' },
  '/tools/prices': { title: 'Prix et Comparaisons', subtitle: 'Prix et comparaisons des marchés.' },
  '/reports/weekly': { title: 'Hebdomadaire', subtitle: 'Consultez votre rapport hebdomadaire.' },
  '/reports/monthly': { title: 'Mensuel (Téléchargeable)', subtitle: 'Consultez et téléchargez votre rapport mensuel.' },
  '/settings': { title: 'Profil', subtitle: 'Votre identité de trader et un aperçu de votre journal.' },
};

function BrandMark() {
  return (
    <div className="tradeconnect-brand-mark w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center shrink-0">
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    </div>
  );
}

function AccountSignOut() {
  const { signOut } = useClerk();
  return (
    <button
      aria-label="Se déconnecter"
      className="p-2 rounded-xl bg-[#111827] border border-slate-800 text-slate-400 hover:text-rose-400 transition"
      onClick={() => void signOut()}
      title="Se déconnecter"
      type="button"
    >
      <LogOut size={16} />
    </button>
  );
}

export function GlobalSidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [selectedAsset, setSelectedAsset] = useState('ALL');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('tradeconnect-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  // États pour les sous-menus de la maquette
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    analysis: true,
    trades: true,
    tools: true,
    reports: true,
  });

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

    const pageContent = document.querySelector<HTMLElement>('.tradeconnect-page-content');
    pageContent?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    pageContent?.querySelectorAll<HTMLElement>('*').forEach((element) => {
      const { overflowY } = window.getComputedStyle(element);
      if ((overflowY === 'auto' || overflowY === 'scroll') && element.scrollTop > 0) {
        element.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    });
  }, [pathname]);

  const page = pageDetails[pathname] ?? pageDetails['/dashboard'];
  const formattedDate = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${selectedDate}T12:00:00Z`));

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const toggleTheme = () => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('tradeconnect-theme', next);
      } catch {
        console.error('Impossible de sauvegarder le thème TradeConnect dans le stockage local.');
      }
      return next;
    });
  };

  return (
    <div className="tradeconnect-layout min-h-screen bg-[#070b14] text-slate-100 font-sans flex w-full lg:gap-2" data-theme={theme}>
      
      {/* Backdrop mobile */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ================= SIDEBAR ================= */}
      <aside
        className={`tradeconnect-sidebar fixed inset-y-0 left-0 z-50 w-64 bg-[#0a0f1d] border-r border-[#1e293b]/60 flex flex-col justify-between shrink-0 select-none transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20' : ''}`}
        data-collapsed={collapsed}
      >
        <div className="tradeconnect-sidebar-content flex flex-col h-full overflow-y-auto">
          
          {/* Logo Brand */}
          <div className="px-4 py-4 flex items-center justify-between border-b border-[#1e293b]/40">
            <NavLink to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
              <BrandMark />
              {!collapsed && (
                <div>
                  <h1 className="tradeconnect-brand-title font-bold tracking-wide text-white leading-tight">Trade Connect</h1>
                  <p className="text-[9px] text-slate-400">Journal de Trading</p>
                </div>
              )}
            </NavLink>
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex text-slate-500 hover:text-slate-300 p-1"
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>

          <Link
            aria-label="Créer un trade"
            className="tradeconnect-sidebar-create"
            onClick={() => setMobileOpen(false)}
            to="/trades/new"
          >
            <Plus className="w-4 h-4" />
            {!collapsed && <span>Créer un trade</span>}
          </Link>

          {/* Navigation Menu (Textuel & Visuel Conforme Maquette) */}
          <nav className="px-3 py-3 space-y-1 text-[11px] flex-1">
            
            {/* Dashboard */}
            <NavLink 
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg font-medium transition-all ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <LayoutDashboard className="w-5 h-5 shrink-0" />
              {!collapsed && <span>Dashboard</span>}
            </NavLink>

            {/* Analyse Avancée */}
            <div>
              <button 
                onClick={() => toggleGroup('analysis')}
                className="w-full flex items-center justify-between px-4 py-2.5 text-slate-400 hover:text-slate-200 cursor-pointer rounded-lg hover:bg-slate-800/30 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <BarChart2 className="w-5 h-5 shrink-0" />
                  {!collapsed && <span>Analyse Avancée</span>}
                </div>
                {!collapsed && (
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${openGroups.analysis ? 'rotate-180' : ''}`} />
                )}
              </button>
              {!collapsed && openGroups.analysis && (
                <div className="pl-11 space-y-1 mt-1 text-xs text-slate-400">
                  <NavLink to="/analysis/technical" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Technique</NavLink>
                  <NavLink to="/analysis/psychological" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Psychologique</NavLink>
                </div>
              )}
            </div>

            {/* Trades */}
            <div>
              <button 
                onClick={() => toggleGroup('trades')}
                className="w-full flex items-center justify-between px-4 py-2.5 text-slate-400 hover:text-slate-200 cursor-pointer rounded-lg hover:bg-slate-800/30 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <DollarSign className="w-5 h-5 shrink-0" />
                  {!collapsed && <span>Trades</span>}
                </div>
                {!collapsed && (
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${openGroups.trades ? 'rotate-180' : ''}`} />
                )}
              </button>
              {!collapsed && openGroups.trades && (
                <div className="pl-11 space-y-1 mt-1 text-xs text-slate-400">
                  <NavLink to="/trades" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Liste de Trade</NavLink>
                  <NavLink to="/trades/new" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Ajouter un Trade</NavLink>
                  <NavLink to="/trades/import" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Télécharger des Trades</NavLink>
                </div>
              )}
            </div>

            {/* Outils */}
            <div>
              <button 
                onClick={() => toggleGroup('tools')}
                className="w-full flex items-center justify-between px-4 py-2.5 text-slate-400 hover:text-slate-200 cursor-pointer rounded-lg hover:bg-slate-800/30 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <Wrench className="w-5 h-5 shrink-0" />
                  {!collapsed && <span>Outils</span>}
                </div>
                {!collapsed && (
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${openGroups.tools ? 'rotate-180' : ''}`} />
                )}
              </button>
              {!collapsed && openGroups.tools && (
                <div className="pl-11 space-y-1 mt-1 text-xs text-slate-400">
                  <NavLink to="/tools/calendar" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Calendrier</NavLink>
                  <NavLink to="/tools/news" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>News</NavLink>
                  <NavLink to="/tools/calculator" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Calculateur (Lot x Swap)</NavLink>
                  <NavLink to="/tools/prices" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Prix et Comparaisons</NavLink>
                </div>
              )}
            </div>

            {/* Rapports */}
            <div>
              <button 
                onClick={() => toggleGroup('reports')}
                className="w-full flex items-center justify-between px-4 py-2.5 text-slate-400 hover:text-slate-200 cursor-pointer rounded-lg hover:bg-slate-800/30 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-5 h-5 shrink-0" />
                  {!collapsed && <span>Rapports</span>}
                </div>
                {!collapsed && (
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${openGroups.reports ? 'rotate-180' : ''}`} />
                )}
              </button>
              {!collapsed && openGroups.reports && (
                <div className="pl-11 space-y-1 mt-1 text-xs text-slate-400">
                  <NavLink to="/reports/weekly" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Hebdomadaire</NavLink>
                  <NavLink to="/reports/monthly" onClick={() => setMobileOpen(false)} className={({isActive}) => `block py-1.5 hover:text-slate-200 transition ${isActive ? 'text-blue-400 font-semibold' : ''}`}>Mensuel (Téléchargeable)</NavLink>
                </div>
              )}
            </div>

            {/* Profil */}
            <div>
              <NavLink 
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all ${
                  isActive ? 'bg-slate-800/80 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
                }`}
              >
                <UserRound className="w-5 h-5 shrink-0" />
                {!collapsed && <span>Profil</span>}
              </NavLink>
            </div>

          </nav>

          {/* Sidebar Footer (Citation + Illustration Montagne + Branding exact de la maquette) */}
          {!collapsed && (
            <div className="p-4 border-t border-[#1e293b]/40 space-y-3">
              <div className="bg-[#111827]/80 border border-slate-800/80 p-3.5 rounded-xl relative overflow-hidden">
                <p className="text-[11px] italic text-slate-300 leading-relaxed relative z-10">
                  « Chaque trade est une leçon, chaque erreur est une opportunité d'évolution. »
                </p>
              </div>
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-3">
                  <div className="tradeconnect-footer-mark w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center font-bold text-xs">
                    TC
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-white">Trade Connect</div>
                    <div className="text-[9px] text-slate-400">Trade Smarter, Grow Faster</div>
                  </div>
                </div>
                {/* Représentation visuelle de la montagne / peak vue sur la maquette */}
                <div className="w-full h-10 rounded-lg border border-slate-700/60 flex items-end justify-center pb-1 text-[9px] text-slate-400 tracking-wider">
                  TRADING PEAK
                </div>
              </div>
            </div>
          )}

        </div>
      </aside>

      {/* ================= MAIN CONTENT CONTAINER ================= */}
      <div className="tradeconnect-main-column flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar Header */}
        <header className="tradeconnect-topbar sticky top-0 z-30 min-h-16 bg-[#070b14]/90 border-b border-slate-800/60 px-5 lg:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <button
              aria-label="Ouvrir le menu"
              className="lg:hidden text-slate-300 hover:text-white"
              onClick={() => setMobileOpen(!mobileOpen)}
              type="button"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">{page.title}</h2>
              <p className="text-[10px] text-slate-400">{page.subtitle}</p>
            </div>
          </div>

          <div className="tradeconnect-topbar-actions flex items-center gap-2">
            <div className="tradeconnect-filter-control">
              <CalendarDays className="w-3.5 h-3.5 text-blue-400" />
              <input
                aria-label="Filtrer par date"
                max={new Date().toISOString().slice(0, 10)}
                onChange={(event) => {
                  if (event.target.value) setSelectedDate(event.target.value);
                }}
                type="date"
                value={selectedDate}
              />
              <span className="tradeconnect-filter-date-label">{formattedDate}</span>
            </div>
            <div className="tradeconnect-filter-control tradeconnect-asset-filter">
              <select
                aria-label="Filtrer par actif"
                onChange={(event) => setSelectedAsset(event.target.value)}
                value={selectedAsset}
              >
                <option value="ALL">Tous les actifs</option>
                <option value="XAUUSD">XAUUSD · Or</option>
                <option value="EURUSD">EURUSD</option>
                <option value="GBPUSD">GBPUSD</option>
                <option value="USDJPY">USDJPY</option>
              </select>
            </div>
            <button
              aria-label={theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre'}
              className="tradeconnect-theme-toggle grid w-8 h-8 place-items-center rounded-lg border border-[#17385f] bg-[#081a31] text-slate-300"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
              type="button"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link aria-label="Créer un trade" className="tradeconnect-create-trade-top" to="/trades/new">
              <Plus className="w-4 h-4" />
              <span>Créer un trade</span>
            </Link>
            <div className="tradeconnect-glass-actions" aria-label="Actions du compte">
              <div className="tradeconnect-notification-wrap">
                <button
                  aria-expanded={notificationsOpen}
                  aria-label="Notifications"
                  className="tradeconnect-glass-action"
                  onClick={() => setNotificationsOpen((open) => !open)}
                  type="button"
                >
                  <Bell className="w-4 h-4" />
                  <span className="tradeconnect-notification-dot" aria-hidden="true" />
                </button>
                {notificationsOpen && (
                  <div className="tradeconnect-notification-popover" role="status">
                    <strong>Notifications</strong>
                    <p>Vous êtes à jour. Aucune nouvelle notification.</p>
                  </div>
                )}
              </div>
              <Link
                aria-label="Profil et paramètres"
                className="tradeconnect-glass-action tradeconnect-profile-action"
                onClick={() => setNotificationsOpen(false)}
                to="/settings"
              >
                <span className="tradeconnect-profile-avatar"><UserRound className="w-4 h-4" /></span>
                <span className="tradeconnect-profile-copy">
                  <strong>Trade Connect</strong>
                  <small>Trader</small>
                </span>
              </Link>
            </div>
            {isAuthenticated && <AccountSignOut />}
          </div>
        </header>

        <nav className="tradeconnect-mobile-tabbar" aria-label="Navigation mobile">
          <Link
            aria-label="Accueil"
            aria-current={pathname === '/dashboard' ? 'page' : undefined}
            className={`tradeconnect-mobile-tab${pathname === '/dashboard' ? ' is-active' : ''}`}
            onClick={() => setNotificationsOpen(false)}
            to="/dashboard"
          >
            <House className="w-5 h-5" />
          </Link>
          <button
            aria-expanded={notificationsOpen}
            aria-label="Notifications"
            className={`tradeconnect-mobile-tab${notificationsOpen ? ' is-active' : ''}`}
            onClick={() => setNotificationsOpen((open) => !open)}
            type="button"
          >
            <Bell className="w-5 h-5" />
            <span className="tradeconnect-notification-dot" aria-hidden="true" />
          </button>
          <Link
            aria-label="Profil"
            className={`tradeconnect-mobile-tab${pathname === '/settings' ? ' is-active' : ''}`}
            onClick={() => setNotificationsOpen(false)}
            to="/settings"
          >
            <UserRound className="w-5 h-5" />
          </Link>
          {notificationsOpen && (
            <div className="tradeconnect-notification-popover tradeconnect-mobile-notification-popover" role="status">
              <strong>Notifications</strong>
              <p>Vous êtes à jour. Aucune nouvelle notification.</p>
            </div>
          )}
        </nav>

        {/* Outlet pour les sous-pages */}
        <main className="tradeconnect-page-content flex-1 min-w-0 bg-[#070b14]">
          <Outlet context={{ selectedDate, selectedAsset }} />
        </main>
      </div>

      <button
        aria-label="Ouvrir le coach IA"
        className="tradeconnect-ai-fab"
        onClick={() => setAssistantOpen((open) => !open)}
        type="button"
      >
        <img alt="" src="/assistant/tradeconnect-robot.svg" />
        <span className="tradeconnect-ai-tooltip">Parler au coach IA</span>
      </button>
      <Link aria-label="Créer un trade" className="tradeconnect-create-trade-fab" to="/trades/new">
        <Plus aria-hidden="true" size={23} />
        <span className="tradeconnect-create-trade-tooltip">Créer un trade</span>
      </Link>
      {assistantOpen && (
        <AiAssistantModal
          isAuthenticated={isAuthenticated}
          onClose={() => setAssistantOpen(false)}
          onSignIn={() => {
            setAssistantOpen(false);
            navigate('/login');
          }}
        />
      )}

    </div>
  );
}