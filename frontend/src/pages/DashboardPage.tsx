import { motion, useReducedMotion } from 'framer-motion';

export default function DashboardPage() {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div className="legacy-dashboard-page min-h-full bg-[#070b14] text-slate-100 font-sans p-3 space-y-3 overflow-y-auto">

      {/* ================= ROW 1: METRIC CARDS (6 items) ================= */}
      <div className="legacy-dashboard-metrics grid grid-cols-6 gap-3">

        {/* Card 1: Solde actuel */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.000, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Solde actuel</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">$5,230.00</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12.4%</span>
              <span className="text-slate-500">vs période précédente</span>
            </div>
          </div>
        </motion.div>

        {/* Card 2: P&L Total */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.055, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">P&L Total</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-emerald-400">+$1,248.50</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12.4%</span>
              <span className="text-slate-500">vs période précédente</span>
            </div>
          </div>
        </motion.div>

        {/* Card 3: Taux de réussite */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.110, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Taux de réussite</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xl font-bold tracking-tight text-white">62.5%</div>
              <div className="text-[11px] text-slate-400 mt-1">25/40 trades</div>
            </div>
            <div className="relative w-10 h-10 flex items-center justify-center">
              <svg className="w-10 h-10 transform -rotate-90">
                <circle cx="20" cy="20" r="16" stroke="#1e293b" strokeWidth="4" fill="transparent" />
                <circle cx="20" cy="20" r="16" stroke="#06b6d4" strokeWidth="4" fill="transparent" strokeDasharray="100" strokeDashoffset="37.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </motion.div>

        {/* Card 4: Gain moyen */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.165, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Gain moyen</span>
            <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-emerald-400">+$49.94</div>
            <div className="text-[11px] text-slate-400 mt-1">
              vs perte moyenne <span className="text-red-400 font-medium">-$32.17</span>
            </div>
          </div>
        </motion.div>

        {/* Card 5: Ratio Risk/Reward */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.220, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Ratio Risk/Reward</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="text-xl font-bold tracking-tight text-white">1.83</div>
            <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md font-medium">Moyen</span>
          </div>
        </motion.div>

        {/* Card 6: Drawdown max */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.275, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Drawdown max</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">8.7%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12.4%</span>
              <span className="text-slate-500">vs période précédente</span>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ================= ROW 2: CHARTS & STATS (4 columns grid) ================= */}
      <div className="legacy-dashboard-wide-grid grid grid-cols-12 gap-3">

        {/* Évolution du capital (col-span-5) */}
        <motion.div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.330, ease: [0.22, 1, 0.36, 1] }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white tracking-wide">Évolution du capital</h3>
            <span className="text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md font-semibold">▲ +12.4%</span>
          </div>

          <div className="relative h-44 w-full mt-2">
            <div className="absolute inset-0 flex flex-col justify-between text-[10px] text-slate-500 pointer-events-none">
              <div className="border-b border-slate-800/60 pb-0.5">$6,000</div>
              <div className="border-b border-slate-800/60 pb-0.5">$5,500</div>
              <div className="border-b border-slate-800/60 pb-0.5">$5,000</div>
              <div className="border-b border-slate-800/60 pb-0.5">$4,500</div>
              <div className="border-b border-slate-800/60 pb-0.5">$4,000</div>
              <div className="pb-0.5">$3,500</div>
            </div>

            <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 400 150">
              <defs>
                <linearGradient id="capitalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path d="M 0,110 Q 50,90 100,85 T 200,60 T 300,45 T 400,20 L 400,150 L 0,150 Z" fill="url(#capitalGradient)" />
              <path d="M 0,110 Q 50,90 100,85 T 200,60 T 300,45 T 400,20" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>

          <div className="flex justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/60">
            <span>01 sept.</span>
            <span>08 sept.</span>
            <span>15 sept.</span>
            <span>22 sept.</span>
            <span>29 sept.</span>
            <span>06 oct.</span>
            <span>13 oct.</span>
            <span>20 oct.</span>
            <span>27 oct.</span>
            <span>31 oct.</span>
          </div>
        </motion.div>

        {/* Répartition des trades (col-span-3) */}
        <motion.div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.385, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Répartition des trades</h3>
          <div className="flex flex-col items-center justify-center my-auto relative">
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle cx="64" cy="64" r="50" stroke="#f43f5e" strokeWidth="14" fill="transparent" />
                <circle cx="64" cy="64" r="50" stroke="#06b6d4" strokeWidth="14" fill="transparent" strokeDasharray="314" strokeDashoffset="118" strokeLinecap="round" />
              </svg>
              <div className="absolute text-center">
                <div className="text-xl font-bold text-white">40</div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">Trades</div>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800/60 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-cyan-400"></span>
                <span className="text-slate-300">Gagnants</span>
              </div>
              <span className="font-semibold text-white">25 (62.5%)</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                <span className="text-slate-300">Perdants</span>
              </div>
              <span className="font-semibold text-white">15 (37.5%)</span>
            </div>
          </div>
        </motion.div>

        {/* Meilleurs actifs (col-span-2) */}
        <motion.div className="col-span-2 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.440, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Meilleurs actifs</h3>
          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white flex items-center gap-1.5">🪙 XAUUSD</span>
                <span className="text-slate-400">68%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-amber-500 to-amber-400 h-full rounded-full" style={{ width: '68%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white flex items-center gap-1.5">🇪🇺 EURUSD</span>
                <span className="text-slate-400">18%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-blue-500 to-blue-400 h-full rounded-full" style={{ width: '18%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white flex items-center gap-1.5">🇬🇧 GBPUSD</span>
                <span className="text-slate-400">8%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-red-500 to-rose-400 h-full rounded-full" style={{ width: '8%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-white flex items-center gap-1.5">🇯🇵 USDJPY</span>
                <span className="text-slate-400">6%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-slate-400 to-slate-200 h-full rounded-full" style={{ width: '6%' }}></div>
              </div>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* Performance par session (col-span-2) */}
        <motion.div className="col-span-2 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.495, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">Performance par session</h3>
          <div className="flex items-end justify-between h-36 px-2 pt-6 pb-2 border-b border-slate-800/60">
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 bg-blue-500/40 rounded-t-md h-10 flex items-start justify-center pt-1 text-[10px] text-cyan-300 font-bold"></div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 bg-amber-500 rounded-t-md h-24 flex items-start justify-center pt-1 text-[10px] text-white font-bold"></div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 bg-purple-600 rounded-t-md h-32 flex items-start justify-center pt-1 text-[10px] text-white font-bold"></div>
            </div>
          </div>
          <div className="grid grid-cols-3 text-center text-[10px] text-slate-400 pt-3">
            <div>
              <div className="font-semibold text-white">Asie</div>
              <div className="text-cyan-400 font-bold mt-0.5">12%</div>
            </div>
            <div>
              <div className="font-semibold text-white">Londres</div>
              <div className="text-amber-400 font-bold mt-0.5">34%</div>
            </div>
            <div>
              <div className="font-semibold text-white">New York</div>
              <div className="text-purple-400 font-bold mt-0.5">54%</div>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ================= ROW 3: TABLE, STATS & MOTIVATION BANNER ================= */}
      <div className="legacy-dashboard-wide-grid grid grid-cols-12 gap-3">

        {/* Derniers trades ($) (col-span-5) */}
        <motion.div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Derniers trades ($)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800/80 pb-2">
                  <th className="pb-2.5 font-medium">Date / Heure</th>
                  <th className="pb-2.5 font-medium">Paire</th>
                  <th className="pb-2.5 font-medium">Sens</th>
                  <th className="pb-2.5 font-medium">Résultat</th>
                  <th className="pb-2.5 font-medium">R/R</th>
                  <th className="pb-2.5 font-medium text-right">P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-300">
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">26 Sep 2025 14:23</td>
                  <td className="py-2.5 font-semibold text-white">EURUSD</td>
                  <td className="py-2.5"><span className="text-emerald-400 font-bold text-[11px]">BUY</span></td>
                  <td className="py-2.5 text-emerald-400">+48.20$</td>
                  <td className="py-2.5">1:2.1</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+48.20$</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">25 Sep 2025 10:12</td>
                  <td className="py-2.5 font-semibold text-white">XAUUSD</td>
                  <td className="py-2.5"><span className="text-rose-500 font-bold text-[11px]">SELL</span></td>
                  <td className="py-2.5 text-rose-400">-22.50$</td>
                  <td className="py-2.5">1:1.2</td>
                  <td className="py-2.5 text-right font-semibold text-rose-400">-22.50$</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">24 Sep 2025 16:45</td>
                  <td className="py-2.5 font-semibold text-white">GBPUSD</td>
                  <td className="py-2.5"><span className="text-emerald-400 font-bold text-[11px]">BUY</span></td>
                  <td className="py-2.5 text-emerald-400">+64.30$</td>
                  <td className="py-2.5">1:2.8</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+64.30$</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">23 Sep 2025 11:30</td>
                  <td className="py-2.5 font-semibold text-white">XAUUSD</td>
                  <td className="py-2.5"><span className="text-rose-500 font-bold text-[11px]">SELL</span></td>
                  <td className="py-2.5 text-emerald-400">+37.10$</td>
                  <td className="py-2.5">1:1.8</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+37.10$</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">22 Sep 2025 15:20</td>
                  <td className="py-2.5 font-semibold text-white">EURUSD</td>
                  <td className="py-2.5"><span className="text-emerald-400 font-bold text-[11px]">BUY</span></td>
                  <td className="py-2.5 text-rose-400">-18.40$</td>
                  <td className="py-2.5">1:1.3</td>
                  <td className="py-2.5 text-right font-semibold text-rose-400">-18.40$</td>
                </tr>
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Statistiques globales (col-span-4) */}
        <motion.div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Statistiques globales</h3>
          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">Total trades</div>
              <div className="text-lg font-bold text-white">40</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">Gagnants</div>
              <div className="text-lg font-bold text-emerald-400">25</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">Perdants</div>
              <div className="text-lg font-bold text-rose-500">15</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">Winrate</div>
              <div className="text-lg font-bold text-cyan-400">62.5%</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">R/R moyen</div>
              <div className="text-lg font-bold text-white">1.83</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">P&L moyen</div>
              <div className="text-base font-bold text-emerald-400">+$49.94</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">Perte moyenne</div>
              <div className="text-base font-bold text-rose-400">-$32.17</div>
            </div>
            <div className="bg-[#0b101c] border border-slate-800/80 p-3 rounded-xl">
              <div className="text-[11px] text-slate-400 mb-1">Durée moyenne</div>
              <div className="text-sm font-bold text-white">2h 14m</div>
            </div>
          </div>
        </motion.div>

        {/* Banner Motivation / Montagne (col-span-3) */}
        <div className="col-span-3 bg-gradient-to-br from-blue-900/40 via-indigo-950/60 to-[#111827] border border-blue-500/30 p-5 rounded-2xl shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div className="absolute inset-0 opacity-20 bg-cover bg-center pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at top right, rgba(59,130,246,0.4), transparent 50%)' }}></div>
          <div className="relative z-10 space-y-3">
            <span className="text-2xl">❝</span>
            <h4 className="font-bold text-sm text-white leading-snug">
              La discipline transforme un plan en résultats.
            </h4>
            <p className="text-xs text-slate-400">Continue, tu es sur la bonne voie !</p>
          </div>
          <div className="relative z-10 pt-4 flex items-center justify-between">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              ↗
            </div>
            <div className="w-24 h-12 bg-gradient-to-t from-slate-900 to-transparent flex items-end justify-center rounded-lg border border-slate-700/50 opacity-90 overflow-hidden">
              <div className="text-[9px] text-slate-400 tracking-tighter pb-1">⛰️ ALPS PEAK</div>
            </div>
          </div>
        </div>

      </div>

      {/* ================= ROW 4: P&L BREAKDOWN, SETUP & PAIRS ================= */}
      <div className="legacy-dashboard-quad-grid grid grid-cols-4 gap-3">

        {/* Répartition du P&L */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Répartition du P&L</h3>
          <div className="flex flex-col items-center justify-center my-auto relative">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 transform -rotate-90">
                <circle cx="56" cy="56" r="44" stroke="#f43f5e" strokeWidth="12" fill="transparent" />
                <circle cx="56" cy="56" r="44" stroke="#00f59b" strokeWidth="12" fill="transparent" strokeDasharray="276" strokeDashoffset="48" strokeLinecap="round" />
              </svg>
              <div className="absolute text-center">
                <div className="text-sm font-bold text-emerald-400">$1,248.50</div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wider">P&L total</div>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800/60 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                <span className="text-slate-300">Gains</span>
              </div>
              <div className="text-right">
                <span className="font-semibold text-white">82.4%</span>
                <div className="text-[10px] text-emerald-400">+1,027.60$</div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="text-slate-300">Pertes</span>
              </div>
              <div className="text-right">
                <span className="font-semibold text-white">17.6%</span>
                <div className="text-[10px] text-rose-400">-220.10$</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Performance par type de setup */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Performance par type de setup</h3>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Order Block (OB)</span>
                <span className="font-semibold text-white">72.4%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-cyan-400 h-full rounded-full" style={{ width: '72.4%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">FVG</span>
                <span className="font-semibold text-white">64.1%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full rounded-full" style={{ width: '64.1%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Breakout</span>
                <span className="font-semibold text-white">58.7%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full" style={{ width: '58.7%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Rejet de prix</span>
                <span className="font-semibold text-white">51.1%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: '51.1%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Autres</span>
                <span className="font-semibold text-white">43.6%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: '43.6%' }}></div>
              </div>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* Répartition des paires */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Répartition des paires</h3>
          <div className="flex flex-col items-center justify-center my-auto relative">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 transform -rotate-90">
                <circle cx="56" cy="56" r="44" stroke="#3b82f6" strokeWidth="12" fill="transparent" />
                <circle cx="56" cy="56" r="44" stroke="#06b6d4" strokeWidth="12" fill="transparent" strokeDasharray="276" strokeDashoffset="88" strokeLinecap="round" />
              </svg>
              <div className="absolute text-center">
                <div className="text-lg font-bold text-white">40</div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wider">Trades</div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-slate-800/60 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-1.5">🪙 XAUUSD</span>
              <span className="font-semibold text-white">68%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-1.5">🇪🇺 EURUSD</span>
              <span className="font-semibold text-white">18%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-1.5">🇬🇧 GBPUSD</span>
              <span className="font-semibold text-white">8%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-1.5">🇯🇵 USDJPY</span>
              <span className="font-semibold text-white">6%</span>
            </div>
          </div>
        </motion.div>

        {/* Graphique des résultats par type de trade */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">Graphique des résultats par type de trade</h3>
          <div className="flex items-end justify-around h-28 px-4 pt-4 pb-2 border-b border-slate-800/60">
            <div className="flex flex-col items-center gap-1">
              <div className="w-12 bg-emerald-500 rounded-t-md h-20 flex items-start justify-center pt-1 text-[11px] text-slate-950 font-bold">52%</div>
              <span className="text-[11px] text-slate-400">Acheteur</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-12 bg-rose-500 rounded-t-md h-16 flex items-start justify-center pt-1 text-[11px] text-white font-bold">48%</div>
              <span className="text-[11px] text-slate-400">Vendeur</span>
            </div>
          </div>
          <div className="pt-3 space-y-1 text-xs">
            <div className="text-[11px] font-semibold text-slate-400 mb-1">R/R par type</div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1 text-emerald-400">↗ Acheteur</span>
              <span className="font-bold text-white">1.9</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1 text-rose-400">↘ Vendeur</span>
              <span className="font-bold text-white">1.7</span>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ================= ROW 5: BEHAVIORAL ANALYSIS & GENERAL STATUS ================= */}
      <div className="legacy-dashboard-quad-grid legacy-dashboard-behavior-grid grid grid-cols-4 gap-3">

        {/* Analyse du comportement de trading (col-span-1) */}
        <motion.div className="col-span-1 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Analyse du comportement de trading</h3>
          <div className="grid grid-cols-5 gap-3">
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">Taux de respect du plan</div>
              <div>
                <div className="text-xl font-bold text-white">78%</div>
                <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">▲ 12%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-emerald-400 h-full rounded-full" style={{ width: '78%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">Taux de sur-trading</div>
              <div>
                <div className="text-xl font-bold text-white">18%</div>
                <div className="text-[10px] text-rose-400 font-semibold mt-0.5">▼ -6%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: '18%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">Contrôle émotionnel</div>
              <div>
                <div className="text-xl font-bold text-white">71%</div>
                <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">▲ +9%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-emerald-400 h-full rounded-full" style={{ width: '71%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">Taux de FOMO</div>
              <div>
                <div className="text-xl font-bold text-white">22%</div>
                <div className="text-[10px] text-rose-400 font-semibold mt-0.5">▼ -14%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: '22%' }}></div>
              </div>
            </div>
            <div className="bg-[#0b101c] p-3 rounded-xl border border-slate-800/80 flex flex-col justify-between">
              <div className="text-[11px] text-slate-400">Taux de revenge trading</div>
              <div>
                <div className="text-xl font-bold text-white">12%</div>
                <div className="text-[10px] text-rose-400 font-semibold mt-0.5">▼ -8%</div>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: '12%' }}></div>
              </div>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* Principales forces */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Principales forces</h3>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ Discipline</span>
              <span className="font-bold text-emerald-400">82%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ Gestion du risque</span>
              <span className="font-bold text-emerald-400">76%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ Patience</span>
              <span className="font-bold text-emerald-400">71%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✓ Analyse technique</span>
              <span className="font-bold text-emerald-400">68%</span>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* Principales faiblesses */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Principales faiblesses</h3>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ FOMO</span>
              <span className="font-bold text-rose-400">42%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ Impulsivité</span>
              <span className="font-bold text-rose-400">38%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ Stress</span>
              <span className="font-bold text-rose-400">34%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">✕ Sur-trading</span>
              <span className="font-bold text-rose-400">22%</span>
            </div>
          </div>
          <div></div>
        </motion.div>

        {/* État général */}
        <motion.div className="bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between" initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.550, ease: [0.22, 1, 0.36, 1] }}>
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">État général</h3>
          <div className="flex items-center justify-between my-auto">
            <div>
              <div className="text-lg font-bold text-emerald-400">Bon</div>
              <div className="text-xs text-slate-400 font-semibold">71/100</div>
            </div>
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle cx="32" cy="32" r="26" stroke="#1e293b" strokeWidth="6" fill="transparent" />
                <circle cx="32" cy="32" r="26" stroke="#10b981" strokeWidth="6" fill="transparent" strokeDasharray="163" strokeDashoffset="47" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-800/60 text-[11px] text-emerald-400 font-semibold">
            ▲ +8% vs mois précédent
          </div>
        </motion.div>

      </div>

    </div>
  );
}