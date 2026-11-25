import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { AppHeader } from '@/components/AppHeader';
import { KpiCard, SectionCard } from '@/components/KpiCard';
import { AreaLineChart, AreaSeries, BarChartSvg, DonutChartSvg, RadarChartSvg } from '@/components/charts/SvgCharts';
import { useTradesStore, DEMO_STATS } from '@/store/useTradesStore';
import { TrendingUp, Percent, Activity, Brain, AlertTriangle, Target } from 'lucide-react-native';

type Tab = 'technical' | 'psychological';

export default function AnalysisScreen() {
  const { colors } = useAppTheme();
  const [tab, setTab] = useState<Tab>('technical');
  const { stats } = useTradesStore();
  const s = stats ?? DEMO_STATS;

  const pnlLabels = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'];
  const pnlSeries: AreaSeries[] = [{
    key: 'pnl', label: 'P&L', color: colors.emerald, fill: true,
    values: [0, 320, 180, 650, 490, 820, 1100, 2400],
  }];

  const sessionData = [
    { label: 'Asia', value: 42, color: colors.violet },
    { label: 'London', value: 68, color: colors.emerald },
    { label: 'NY', value: 55, color: colors.primary },
  ];

  const radarAxes = [
    { subject: 'Discipline', score: 78 }, { subject: 'Consistency', score: 72 },
    { subject: 'Risk Mgmt', score: 65 }, { subject: 'Patience', score: 58 },
    { subject: 'Adaptability', score: 70 }, { subject: 'Mindset', score: 65 },
  ];

  const emotionSegments = Object.entries(s.emotionDistribution ?? {}).map(([label, value], i) => ({
    label, value: value as number,
    color: [colors.emerald, colors.rose, colors.amber, colors.primary, colors.violet, colors.cyan][i % 6],
  }));
  const emotionTotal = emotionSegments.reduce((acc, e) => acc + e.value, 0);

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    scroll: { paddingBottom: 100 },
    tabBar: { flexDirection: 'row', marginHorizontal: 12, marginVertical: 8, backgroundColor: colors.surface, borderRadius: 16, padding: 4, gap: 4, borderWidth: 1, borderColor: colors.border },
    tabItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
    tabActive: { backgroundColor: colors.emeraldSoft, borderWidth: 1, borderColor: colors.emerald },
    tabLabel: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
    tabLabelActive: { color: colors.emerald },
    kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8, marginTop: 8 },
    stratRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  });

  return (
    <View style={st.root}>
      <AppHeader title="Analysis" />
      <View style={st.tabBar}>
        {(['technical', 'psychological'] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={[st.tabItem, tab === t && st.tabActive]} onPress={() => setTab(t)}>
            <Text style={[st.tabLabel, tab === t && st.tabLabelActive]}>
              {t === 'technical' ? '📊 Technical' : '🧠 Psychological'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        {tab === 'technical' ? (
          <>
            <View style={st.kpiGrid}>
              <KpiCard label="Win Rate" value={`${s.winRate.toFixed(1)}%`} sub="+2.1%" icon={<Percent size={13} color={colors.emerald} />} iconBg={colors.emeraldSoft} progress={s.winRate} progressColor={colors.emerald} />
              <KpiCard label="Profit Factor" value={s.profitFactor.toFixed(2)} sub="vs 1.5" icon={<Activity size={13} color={colors.amber} />} iconBg={colors.amberSoft} />
              <KpiCard label="Net P&L" value={`$${s.totalNetPnL.toFixed(0)}`} sub="+24%" icon={<TrendingUp size={13} color={colors.emerald} />} iconBg={colors.emeraldSoft} valueColor={colors.emerald} />
              <KpiCard label="Total Trades" value={String(s.totalTrades)} sub={`${s.winningTrades}W/${s.losingTrades}L`} icon={<Target size={13} color={colors.primary} />} iconBg={colors.primarySoft} />
            </View>
            <SectionCard title="P&L Evolution">
              <AreaLineChart labels={pnlLabels} series={pnlSeries} height={160} valuePrefix="$" />
            </SectionCard>
            <SectionCard title="Session Performance">
              <BarChartSvg data={sessionData} height={130} suffix="%" />
            </SectionCard>
            <SectionCard title="Strategy Breakdown">
              {[{ name: 'SMC / ICT', pnl: 1420, wr: 74 }, { name: 'Price Action', pnl: 680, wr: 69 }, { name: 'Scalping', pnl: 300, wr: 61 }].map((s_) => (
                <View key={s_.name} style={st.stratRow}>
                  <Text style={{ color: colors.text, fontSize: 14 }}>{s_.name}</Text>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: colors.emerald, fontWeight: '700' }}>${s_.pnl}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>{s_.wr}% WR</Text>
                  </View>
                </View>
              ))}
            </SectionCard>
          </>
        ) : (
          <>
            <View style={st.kpiGrid}>
              <KpiCard label="Plan Adherence" value="78%" sub="+5%" icon={<Target size={13} color={colors.emerald} />} iconBg={colors.emeraldSoft} progress={78} progressColor={colors.emerald} />
              <KpiCard label="Discipline" value="82/100" sub="+4pts" icon={<Brain size={13} color={colors.primary} />} iconBg={colors.primarySoft} />
              <KpiCard label="Overtrading" value="22%" sub="-3%" icon={<AlertTriangle size={13} color={colors.amber} />} iconBg={colors.amberSoft} valueColor={colors.amber} />
              <KpiCard label="FOMO Rate" value="14%" sub="-3%" icon={<Activity size={13} color={colors.rose} />} iconBg={colors.roseSoft} valueColor={colors.rose} />
            </View>
            <SectionCard title="Trader Profile">
              <RadarChartSvg axes={radarAxes} size={180} color={colors.emerald} />
            </SectionCard>
            {emotionSegments.length > 0 && (
              <SectionCard title="Emotion Distribution">
                <DonutChartSvg
                  segments={emotionSegments}
                  size={130}
                  centerValue={String(emotionTotal)}
                  centerLabel="trades"
                />
              </SectionCard>
            )}
            <SectionCard title="Emotion vs Outcome">
              {emotionSegments.map((e) => (
                <View key={e.label} style={[st.stratRow]}>
                  <Text style={{ color: colors.text, fontSize: 14, textTransform: 'capitalize' }}>{e.label}</Text>
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: e.color }} />
                </View>
              ))}
            </SectionCard>
          </>
        )}
      </ScrollView>
    </View>
  );
}
