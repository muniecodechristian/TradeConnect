import { useState } from 'react';
import { motion } from 'framer-motion';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart2,
  DollarSign,
  Wrench,
  FileText,
  Settings,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Activity,
  LogOut
} from 'lucide-react';
import { useClerk } from '@clerk/react';
import { useAuthStore } from '../store/useAuthStore';

const pageDetails: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'Dashboard',
    subtitle: 'Vue d’ensemble de votre performance et de votre progression.',
  },
  '/analysis/technical': { title: 'Technique', subtitle: 'Analyse avancée de vos trades.' },
  '/analysis/psychological': { title: 'Psychologique', subtitle: 'Analyse psychologique de votre trading.' },
  '/trades': { title: 'Liste de Trade', subtitle: 'Consultez vos trades.' },
  '/trades/new': { title: 'Ajouter un Trade', subtitle: 'Ajoutez un trade à votre journal.' },
  '/trades/import': { title: 'Télécharger des Trades', subtitle: 'Importez vos trades.' },
  '/tools/calendar': { title: 'Calendrier', subtitle: 'Calendrier de trading.' },
  '/tools/news': { title: 'News', subtitle: 'Actualités des marchés.' },
  '/tools/calculator': { title: 'Calculateur (Lot x Swap)', subtitle: 'Outils de calcul pour vos trades.' },
  '/tools/prices': { title: 'Prix et Comparaisons', subtitle: 'Prix et comparaisons des marchés.' },
  '/reports/weekly': { title: 'Hebdomadaire', subtitle: 'Consultez votre rapport hebdomadaire.' },
  '/reports/monthly': { title: 'Mensuel (Téléchargeable)', subtitle: 'Consultez et téléchargez votre rapport mensuel.' },
  '/settings': { title: 'Paramètres', subtitle: 'Paramètres de votre compte.' },
};

function BrandMark() {
  return (
    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
      <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // États pour les sous-menus de la maquette
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    analysis: true,
    trades: true,
    tools: true,
    reports: true,
  });

  const page = pageDetails[pathname] ?? pageDetails['/dashboard'];
  const formattedDate = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans flex overflow-hidden w-full">
      
      {/* Backdrop mobile */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ================= SIDEBAR ================= */}
      <motion.aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#0a0f1d] border-r border-[#1e293b]/60 flex flex-col justify-between shrink-0 select-none transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20' : ''}`}
        initial={{ opacity: 0, x: -18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex flex-col h-full overflow-y-auto">
          
          {/* Logo Brand */}
          <div className="p-6 flex items-center justify-between border-b border-[#1e293b]/40">
            <NavLink to="/dashboard" className="flex items-center gap-3 overflow-hidden">
              <BrandMark />
              {!collapsed && (
                <div>
                  <h1 className="font-bold text-lg tracking-wide text-white leading-tight">Trade Connect</h1>
                  <p className="text-xs text-slate-400">Journal de Trading</p>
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

          {/* Navigation Menu (Textuel & Visuel Conforme Maquette) */}
          <nav className="p-4 space-y-1.5 text-sm flex-1">
            
            {/* Dashboard */}
            <NavLink 
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                isActive 
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-600/30' 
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
                <div className="flex items-center gap-3">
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
                <div className="flex items-center gap-3">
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
                <div className="flex items-center gap-3">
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
                <div className="flex items-center gap-3">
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

            {/* Paramètres */}
            <div>
              <NavLink 
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all ${
                  isActive ? 'bg-slate-800/80 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
                }`}
              >
                <Settings className="w-5 h-5 shrink-0" />
                {!collapsed && <span>Paramètres</span>}
              </NavLink>
            </div>

          </nav>

          {/* Sidebar Footer (Citation + Illustration Montagne + Branding exact de la maquette) */}
          {!collapsed && (
            <div className="p-5 border-t border-[#1e293b]/40 space-y-4">
              <div className="bg-[#111827]/80 border border-slate-800/80 p-3.5 rounded-xl relative overflow-hidden">
                <p className="text-[11px] italic text-slate-300 leading-relaxed relative z-10">
                  « Chaque trade est une leçon, chaque erreur est une opportunité d'évolution. »
                </p>
              </div>
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center font-bold text-xs text-white shadow">
                    TC
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">Trade Connect</div>
                    <div className="text-[10px] text-slate-400">Trade Smarter, Grow Faster</div>
                  </div>
                </div>
                {/* Représentation visuelle de la montagne / peak vue sur la maquette */}
                <div className="w-full h-10 bg-gradient-to-t from-blue-900/30 to-transparent rounded-lg border border-blue-500/10 flex items-end justify-center pb-1 text-[9px] text-slate-400 tracking-wider">
                  ⛰️ TRADING PEAK
                </div>
              </div>
            </div>
          )}

        </div>
      </motion.aside>

      {/* ================= MAIN CONTENT CONTAINER ================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Navbar Header */}
        <header className="h-20 bg-[#070b14] border-b border-slate-800/60 px-8 flex items-center justify-between shrink-0">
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
              <h2 className="text-xl font-bold tracking-tight text-white">{page.title}</h2>
              <p className="text-xs text-slate-400">{page.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-[#111827] border border-slate-800 px-3 py-2 rounded-xl text-xs text-slate-300 shadow-sm">
              <Activity className="w-4 h-4 text-blue-500" />
              <span>{formattedDate}</span>
            </div>
            {isAuthenticated && <AccountSignOut />}
          </div>
        </header>

        {/* Outlet pour les sous-pages */}
        <main className="flex-1 overflow-y-auto bg-[#070b14]">
          <Outlet />
        </main>
      </div>

    </div>
  );
}