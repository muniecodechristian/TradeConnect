import {
  Brain,
  Smile,
  Activity,
  Flame,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AssetIllustration } from '../components/AssetIllustration';
import type { TradeItem } from '../store/useTradesStore';

type TrackedEmotion = NonNullable<TradeItem['emotion']>;

interface EmotionPerformance {
  emotion: TrackedEmotion;
  tradeCount: number;
  winRate: number;
  profitFactor: number | null;
  netPnL: number;
}

const emotionLabels: Record<TrackedEmotion, string> = {
  calm: 'Calme',
  fomo: 'FOMO',
  revenge: 'Revenge',
  greed: 'Avidité',
  fear: 'Peur',
  anxious: 'Anxiété',
  confident: 'Confiance',
};

const emotionBadgeClasses: Record<TrackedEmotion, string> = {
  calm: 'bg-cyan-500/10 text-cyan-300',
  fomo: 'bg-amber-500/10 text-amber-300',
  revenge: 'bg-rose-500/10 text-rose-300',
  greed: 'bg-orange-500/10 text-orange-300',
  fear: 'bg-purple-500/10 text-purple-300',
  anxious: 'bg-slate-500/15 text-slate-300',
  confident: 'bg-emerald-500/10 text-emerald-300',
};

const emotionPerformance: EmotionPerformance[] = [
  { emotion: 'calm', tradeCount: 12, winRate: 67, profitFactor: 1.6, netPnL: 180 },
  { emotion: 'confident', tradeCount: 8, winRate: 63, profitFactor: 1.35, netPnL: 70 },
  { emotion: 'fomo', tradeCount: 8, winRate: 25, profitFactor: 0.6, netPnL: -80 },
  { emotion: 'greed', tradeCount: 5, winRate: 20, profitFactor: 0.4, netPnL: -90 },
  { emotion: 'anxious', tradeCount: 4, winRate: 25, profitFactor: 0.8, netPnL: -10 },
];

const emotionCategories = [
  'Peur, stress, doute',
  'Frustration',
  'Surconfiance',
  'FOMO',
  'Impatience / ennui',
  'Cupidité',
  'Confiance normale',
  'Patience, calme',
];

function formatNetPnL(value: number): string {
  const sign = value >= 0 ? '+' : '−';
  return `${sign}$${Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const emotionTrend = [
  { date: '01 sept.', confidence: 68, stress: 42, calm: 58, excitement: 52 },
  { date: '08 sept.', confidence: 74, stress: 34, calm: 64, excitement: 45 },
  { date: '15 sept.', confidence: 70, stress: 40, calm: 67, excitement: 51 },
  { date: '22 sept.', confidence: 79, stress: 31, calm: 72, excitement: 57 },
  { date: '29 sept.', confidence: 72, stress: 38, calm: 69, excitement: 48 },
  { date: '06 oct.', confidence: 84, stress: 29, calm: 77, excitement: 61 },
  { date: '13 oct.', confidence: 78, stress: 36, calm: 73, excitement: 54 },
  { date: '20 oct.', confidence: 88, stress: 27, calm: 81, excitement: 63 },
  { date: '27 oct.', confidence: 82, stress: 33, calm: 78, excitement: 56 },
];

const emotionBreakdown = [
  { name: 'Confiance', value: 28, color: '#34d399' },
  { name: 'Calme', value: 22, color: '#22d3ee' },
  { name: 'Excitation', value: 18, color: '#fbbf24' },
  { name: 'Stress', value: 17, color: '#f43f5e' },
  { name: 'Autres', value: 15, color: '#818cf8' },
];

const disciplineHistory = [
  { month: 'Sept.', discipline: 65 },
  { month: 'Oct.', discipline: 78 },
  { month: 'Nov.', discipline: 71 },
];

const traderProfile = [
  { subject: 'Discipline', score: 78 },
  { subject: 'Risque', score: 65 },
  { subject: 'Contrôle', score: 68 },
  { subject: 'Confiance', score: 70 },
  { subject: 'Résilience', score: 62 },
];

const confidenceHistory = [
  { day: 'Lun', confidence: 58 },
  { day: 'Mar', confidence: 64 },
  { day: 'Mer', confidence: 72 },
  { day: 'Jeu', confidence: 68 },
  { day: 'Ven', confidence: 75 },
  { day: 'Sam', confidence: 70 },
  { day: 'Dim', confidence: 73 },
];

const chartTooltipStyle = {
  backgroundColor: '#08172b',
  border: '1px solid #24466b',
  borderRadius: '8px',
  color: '#eaf2ff',
  fontSize: '11px',
};

export default function PsychologicalAnalysisPage() {
  return (
    <div className="psychological-analysis-page text-slate-100 font-sans pb-12">

      {/* ================= TOP METRICS GRID (6 Cards Émotionnelles) ================= */}
      <div className="psychological-analysis-metrics grid grid-cols-6 gap-4">

        {/* Card 1: Indice de discipline */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Indice de discipline</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Brain size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">78%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +12%</span>
              <span className="text-slate-500">vs période préc.</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-blue-500 h-full rounded-full" style={{ width: '78%' }}></div>
          </div>
        </div>

        {/* Card 2: Taux de FOMO */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Taux de FOMO</span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Flame size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">32%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▼ -18%</span>
              <span className="text-slate-500">vs période préc.</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-amber-500 h-full rounded-full" style={{ width: '32%' }}></div>
          </div>
        </div>

        {/* Card 3: Niveau de stress */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Niveau de stress</span>
            <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <Activity size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">41%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▼ -14%</span>
              <span className="text-slate-500">vs période préc.</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-rose-500 h-full rounded-full" style={{ width: '41%' }}></div>
          </div>
        </div>

        {/* Card 4: Taux de revenge trading */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Revenge trading</span>
            <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center">
              <ShieldCheck size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">12%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▼ -9%</span>
              <span className="text-slate-500">vs période préc.</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-rose-600 h-full rounded-full" style={{ width: '12%' }}></div>
          </div>
        </div>

        {/* Card 5: Respect du plan */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Respect du plan</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">71%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +16%</span>
              <span className="text-slate-500">vs période préc.</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: '71%' }}></div>
          </div>
        </div>

        {/* Card 6: Contrôle émotionnel */}
        <div className="bg-[#111827] border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Contrôle émotionnel</span>
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <Smile size={16} />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">68%</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium mt-1">
              <span>▲ +13%</span>
              <span className="text-slate-500">vs période préc.</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-cyan-500 h-full rounded-full" style={{ width: '68%' }}></div>
          </div>
        </div>

      </div>

      <section aria-label="Statistiques de discipline et de risque" className="psychological-analysis-execution">
        <div className="psychological-analysis-execution-cards">
          <div className="psychological-analysis-execution-card bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg">
            <div className="psychological-execution-label">
              <span>Meilleur contexte émotionnel</span>
              <Brain aria-hidden="true" size={16} />
            </div>
            <strong className="psychological-execution-context">Calme + plan respecté</strong>
          </div>

          <div className="psychological-analysis-execution-card bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg">
            <div className="psychological-execution-label">
              <span>Win rate · plan respecté</span>
              <CheckCircle2 aria-hidden="true" size={16} />
            </div>
            <strong className="psychological-execution-value">72%</strong>
            <div aria-label="Win rate avec plan respecté : 72%" aria-valuemax={100} aria-valuemin={0} aria-valuenow={72} className="psychological-execution-meter" role="progressbar">
              <span className="psychological-execution-meter-positive" style={{ width: '72%' }} />
            </div>
          </div>

          <div className="psychological-analysis-execution-card bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg">
            <div className="psychological-execution-label">
              <span>Win rate · plan non respecté</span>
              <Activity aria-hidden="true" size={16} />
            </div>
            <strong className="psychological-execution-value">33%</strong>
            <p>Conservez un risque fixe sur chaque trade.</p>
            <div aria-label="Win rate sans respect du plan : 33%" aria-valuemax={100} aria-valuemin={0} aria-valuenow={33} className="psychological-execution-meter" role="progressbar">
              <span className="psychological-execution-meter-caution" style={{ width: '33%' }} />
            </div>
          </div>

          <div className="psychological-analysis-execution-card bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg">
            <div className="psychological-execution-label">
              <span>Risque de perte du compte</span>
              <ShieldCheck aria-hidden="true" size={16} />
            </div>
            <strong className="psychological-execution-value">20%</strong>
            <div aria-label="Risque de perte du compte : 20%" aria-valuemax={100} aria-valuemin={0} aria-valuenow={20} className="psychological-execution-meter" role="progressbar">
              <span className="psychological-execution-meter-risk" style={{ width: '20%' }} />
            </div>
          </div>

          <div className="psychological-analysis-execution-card bg-[#111827] border border-slate-800/80 p-4 rounded-2xl shadow-lg">
            <div className="psychological-execution-label">
              <span>Atteindre l’objectif</span>
              <Target aria-hidden="true" size={16} />
            </div>
            <strong className="psychological-execution-value">62%</strong>
            <div aria-label="Probabilité d’atteindre l’objectif : 62%" aria-valuemax={100} aria-valuemin={0} aria-valuenow={62} className="psychological-execution-meter" role="progressbar">
              <span className="psychological-execution-meter-target" style={{ width: '62%' }} />
            </div>
          </div>
        </div>
      </section>

      {/* ================= ROW 2: EMOTIONAL STATE EVOLUTION & DONUT BREAKDOWN & TOP TRIGGERS ================= */}
      <div className="psychological-analysis-trends grid grid-cols-12 gap-4">

        {/* Évolution de l'état émotionnel (col-span-5) */}
        <div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white tracking-wide">Évolution de l'état émotionnel</h3>
            <div className="flex items-center gap-3 text-[10px] text-slate-400">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400"></span> Confiance</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span> Stress</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-400"></span> Calme</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400"></span> Excitation</span>
            </div>
          </div>

          <div className="psychological-chart psychological-emotion-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={emotionTrend} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#18314f" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#8194b2', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#8194b2', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${value}%`} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Line type="monotone" dataKey="confidence" name="Confiance" stroke="#34d399" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="stress" name="Stress" stroke="#f43f5e" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="calm" name="Calme" stroke="#22d3ee" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="excitement" name="Excitation" stroke="#fbbf24" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Répartition des émotions (col-span-3) */}
        <div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Répartition des émotions</h3>

          <div className="flex flex-col items-center justify-center my-auto relative">
            <div className="relative w-full h-36">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={emotionBreakdown} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="82%" paddingAngle={3} stroke="none">
                    {emotionBreakdown.map((emotion) => <Cell key={emotion.name} fill={emotion.color} />)}
                  </Pie>
                  <Tooltip contentStyle={chartTooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-xs font-semibold text-slate-400">État global</div>
                <div className="text-sm font-bold text-emerald-400">Bon</div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-slate-800/65 text-xs">
            <div className="flex justify-between"><span className="text-slate-300 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400"></span> Confiance</span><span className="font-semibold text-white">28%</span></div>
            <div className="flex justify-between"><span className="text-slate-300 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400"></span> Calme</span><span className="font-semibold text-white">22%</span></div>
            <div className="flex justify-between"><span className="text-slate-300 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400"></span> Excitation</span><span className="font-semibold text-white">18%</span></div>
            <div className="flex justify-between"><span className="text-slate-300 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500"></span> Stress</span><span className="font-semibold text-white">17%</span></div>
          </div>
        </div>

        {/* Résultats par émotion (col-span-4) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-white tracking-wide">Résultats par émotion</h3>
          </div>

          <div className="overflow-x-auto">
            <table aria-label="Résultats des trades par émotion" className="psychological-emotion-outcomes-table w-full table-fixed text-left text-[9px] sm:text-[10px]">
              <colgroup>
                <col style={{ width: '29%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '18%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '31%' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800/80 text-slate-400">
                  <th className="py-2 pr-1 font-medium">Émotion</th>
                  <th className="px-1 py-2 text-right font-medium">Trades</th>
                  <th className="px-1 py-2 text-right font-medium">Win rate</th>
                  <th className="px-1 py-2 text-right font-medium">PF</th>
                  <th className="py-2 pl-1 text-right font-medium">P&amp;L net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {emotionPerformance.map((row) => (
                  <tr key={row.emotion} className="text-slate-300">
                    <th className="py-2.5 pr-1 text-left font-medium">
                      <span className={`inline-flex max-w-full whitespace-nowrap rounded-lg px-1.5 py-1 ${emotionBadgeClasses[row.emotion]}`}>
                        {emotionLabels[row.emotion]}
                      </span>
                    </th>
                    <td className="px-1 py-2.5 text-right tabular-nums">{row.tradeCount}</td>
                    <td className="px-1 py-2.5 text-right tabular-nums">{row.winRate}%</td>
                    <td className="px-1 py-2.5 text-right tabular-nums">
                      {row.profitFactor === null ? '—' : row.profitFactor === Infinity ? '∞' : row.profitFactor.toFixed(2)}
                    </td>
                    <td className={`py-2.5 pl-1 text-right font-semibold tabular-nums ${
                      row.netPnL > 0 ? 'text-emerald-400' : row.netPnL < 0 ? 'text-rose-400' : 'text-slate-400'
                    }`}>
                      {formatNetPnL(row.netPnL)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 border-t border-slate-800/65 pt-3 text-[10px] leading-relaxed text-slate-500">
            Le P&amp;L est monétaire ; un multiple R fiable nécessite le risque initial du trade.
          </p>
        </div>

      </div>

      {/* ================= ROW 3: JOURNAL ÉMOTIONNEL & DISCIPLINE & PROFIL RADAR ================= */}
      <div className="psychological-analysis-journal grid grid-cols-12 gap-4">

        {/* Journal émotionnel par trade (col-span-5) */}
        <div className="col-span-5 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg">
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Journal émotionnel (par trade)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800/80 pb-2">
                  <th className="pb-2.5 font-medium">Date</th>
                  <th className="pb-2.5 font-medium">Actif</th>
                  <th className="pb-2.5 font-medium">Émotion</th>
                  <th className="pb-2.5 font-medium">Intensité</th>
                  <th className="pb-2.5 font-medium text-right">Résultat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-300">
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">01 sept.</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="XAUUSD" />XAUUSD</span></td>
                  <td className="py-2.5 text-emerald-400 font-medium">Confiance</td>
                  <td className="py-2.5">6/10</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$48.20</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">03 sept.</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="EURUSD" />EURUSD</span></td>
                  <td className="py-2.5 text-rose-400 font-medium">Stress</td>
                  <td className="py-2.5">8/10</td>
                  <td className="py-2.5 text-right font-semibold text-rose-400">-$32.10</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">05 sept.</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="GBPUSD" />GBPUSD</span></td>
                  <td className="py-2.5 text-amber-400 font-medium">Excitation</td>
                  <td className="py-2.5">7/10</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$72.40</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">08 sept.</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="XAUUSD" />XAUUSD</span></td>
                  <td className="py-2.5 text-purple-400 font-medium">Peur</td>
                  <td className="py-2.5">6/10</td>
                  <td className="py-2.5 text-right font-semibold text-rose-400">-$25.70</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[11px] text-slate-400">12 sept.</td>
                  <td className="py-2.5 font-semibold text-white"><span className="inline-flex items-center gap-1.5"><AssetIllustration symbol="EURUSD" />EURUSD</span></td>
                  <td className="py-2.5 text-cyan-400 font-medium">Calme</td>
                  <td className="py-2.5">4/10</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-400">+$41.30</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Graphique de la discipline (col-span-3) */}
        <div className="col-span-3 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">Graphique de la discipline</h3>
          <div className="psychological-chart psychological-discipline-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={disciplineHistory} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#18314f" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#a5b6d0', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#8194b2', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${value}%`} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${value}%`, 'Discipline']} />
                <Bar dataKey="discipline" name="Discipline" fill="#38bdf8" radius={[5, 5, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="pt-3 text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
            <span>▲ Votre discipline s'améliore de +6% ce mois-ci</span>
          </div>
        </div>

        {/* Profil psychologique du trader (Radar simulé) (col-span-4) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide mb-2">Profil psychologique du trader</h3>
          <div className="psychological-chart psychological-radar-chart">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={traderProfile} outerRadius="72%">
                <PolarGrid stroke="#24415f" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#a5b6d0', fontSize: 9 }} />
                <Radar dataKey="score" name="Profil" stroke="#38bdf8" fill="#0ea5e9" fillOpacity={0.3} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${value}%`, 'Profil']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="pt-2 text-[10px] text-slate-400 text-center border-t border-slate-800/65">
            Évaluation basée sur les 40 derniers trades enregistrés.
          </div>
        </div>

      </div>

      {/* ================= ROW 4: FORCES / FAIBLESSES, CONFIANCE & IA COACHING ================= */}
      <div className="psychological-analysis-insights grid grid-cols-12 gap-4">

        {/* Forces et faiblesses psychologiques (col-span-4) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Forces et faiblesses psychologiques</h3>
          <div className="space-y-3 text-xs">
            <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Forces principales</div>
            <div className="flex justify-between items-center text-slate-300"><span>✓ Patience</span><span className="font-bold text-emerald-400">82%</span></div>
            <div className="flex justify-between items-center text-slate-300"><span>✓ Analyse rationnelle</span><span className="font-bold text-emerald-400">76%</span></div>
            <div className="flex justify-between items-center text-slate-300"><span>✓ Gestion du risque</span><span className="font-bold text-emerald-400">71%</span></div>

            <div className="text-[11px] font-bold text-rose-400 uppercase tracking-wider pt-2 border-t border-slate-800/65">Faiblesses à corriger</div>
            <div className="flex justify-between items-center text-slate-300"><span>✕ FOMO</span><span className="font-bold text-rose-400">42%</span></div>
            <div className="flex justify-between items-center text-slate-300"><span>✕ Revenge trading</span><span className="font-bold text-rose-400">42%</span></div>
            <div className="flex justify-between items-center text-slate-300"><span>✕ Impulsivité</span><span className="font-bold text-rose-400">38%</span></div>
          </div>
          <div></div>
        </div>

        {/* Évolution de la confiance (par session) (col-span-4) */}
        <div className="col-span-4 bg-[#111827] border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide mb-3">Évolution de la confiance (par session)</h3>

            <div className="psychological-chart psychological-confidence-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={confidenceHistory} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="confidence-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#18314f" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#a5b6d0', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#8194b2', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${value}%`} />
                  <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [`${value}%`, 'Confiance']} />
                  <Area type="monotone" dataKey="confidence" name="Confiance" stroke="#34d399" strokeWidth={2.5} fill="url(#confidence-fill)" activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

          <div className="pt-3 text-xs text-slate-400 border-t border-slate-800/65 flex justify-between">
            <span>Pic de confiance : <strong className="text-white">Vendredi (75%)</strong></span>
          </div>
        </div>

        {/* Analyse IA de votre profil psychologique (col-span-4) */}
        <div className="col-span-4 bg-gradient-to-br from-blue-950/40 via-[#111827] to-indigo-950/50 border border-blue-500/30 p-5 rounded-2xl shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider mb-2">
              <Sparkles size={14} /> Analyse IA de profil psychologique
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Votre profil montre une bonne maîtrise émotionnelle avec une progression constante. Vous avez une forte capacité d'analyse, mais vous devez encore travailler sur la gestion du FOMO et du revenge trading, surtout pendant les news.
            </p>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-slate-800/65 text-xs">
            <div className="text-[11px] font-bold text-slate-200">Recommandations de l'IA :</div>
            <div className="text-slate-300 text-[11px]">• Pratiquez la méditation ou la respiration (5 min/jour).</div>
            <div className="text-slate-300 text-[11px]">• Ne tradez pas les 30 premières minutes après une perte.</div>
          </div>
        </div>

      </div>

      <div className="psychological-analysis-emotion-categories grid grid-cols-12 gap-4">
        <section
          aria-labelledby="psychological-emotion-categories-title"
          className="col-span-12 md:col-span-6 xl:col-span-4 bg-[#111827] border border-slate-800/80 rounded-2xl shadow-lg flex flex-col justify-between"
        >
          <div className="mb-3">
            <h3 id="psychological-emotion-categories-title" className="text-sm font-bold text-white tracking-wide">
              Émotions
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table aria-label="Liste des émotions" className="psychological-emotion-outcomes-table w-full table-fixed text-left text-[9px] sm:text-[10px]">
              <thead>
                <tr className="border-b border-slate-800/80 text-slate-400">
                  <th scope="col" className="py-2 pr-1 font-medium">Émotion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {emotionCategories.map((emotion) => (
                  <tr key={emotion} className="text-slate-300">
                    <th scope="row" className="py-2.5 pr-1 text-left font-medium">{emotion}</th>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

    </div>
  );
}