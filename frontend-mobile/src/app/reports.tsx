import { Platform } from 'react-native';
import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, BarChart3 } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { SectionCard, KpiCard } from '@/components/KpiCard';
import { AreaLineChart, AreaSeries, BarChartSvg } from '@/components/charts/SvgCharts';
import { useTradesStore, DEMO_STATS } from '@/store/useTradesStore';
import { TrendingUp, Percent, Activity, Target } from 'lucide-react-native';

type Period = 'week' | 'month' | 'quarter';

export default function ReportsScreen() {
  const { colors } = useAppTheme();
  const [period, setPeriod] = useState<Period>('month');
  const { stats } = useTradesStore();
  const s = stats ?? DEMO_STATS;

  const pnlLabels = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'];
  const pnlSeries: AreaSeries[] = [{
    key: 'pnl', label: 'P&L', color: colors.emerald, fill: true,
    values: [0, 420, 280, 760, 540, 980, 1340, 2400],
  }];

  const dailyData = [
    { label: 'Mon', value: 240, color: colors.emerald },
    { label: 'Tue', value: 80, color: colors.rose },
    { label: 'Wed', value: 560, color: colors.emerald },
    { label: 'Thu', value: 120, color: colors.emerald },
    { label: 'Fri', value: 310, color: colors.emerald },
  ];

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700' },
    periodBar: { flexDirection: 'row', margin: 12, backgroundColor: colors.surface, borderRadius: 16, padding: 4, gap: 4, borderWidth: 1, borderColor: colors.border },
    periodChip: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
    periodActive: { backgroundColor: colors.emeraldSoft, borderWidth: 1, borderColor: colors.emerald },
    periodTxt: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
    periodTxtA: { color: colors.emerald },
    scroll: { paddingBottom: 100 },
    kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8 },
    tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  });

  return (
    <View style={st.root}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Performance Reports</Text>
        <BarChart3 size={22} color={colors.emerald} />
      </View>

      <View style={st.periodBar}>
        {(['week', 'month', 'quarter'] as Period[]).map((p) => (
          <TouchableOpacity key={p} style={[st.periodChip, period === p && st.periodActive]} onPress={() => setPeriod(p)}>
            <Text style={[st.periodTxt, period === p && st.periodTxtA]}>{p.charAt(0).toUpperCase() + p.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        <View style={st.kpiGrid}>
          <KpiCard label="Net P&L" value={`$${s.totalNetPnL.toFixed(0)}`} sub="+24%" icon={<TrendingUp size={13} color={colors.emerald} />} iconBg={colors.emeraldSoft} valueColor={colors.emerald} />
          <KpiCard label="Win Rate" value={`${s.winRate.toFixed(1)}%`} sub="+2.1%" icon={<Percent size={13} color={colors.cyan} />} iconBg={colors.cyanSoft} progress={s.winRate} progressColor={colors.emerald} />
          <KpiCard label="Total Trades" value={String(s.totalTrades)} sub={`${s.winningTrades}W/${s.losingTrades}L`} icon={<Target size={13} color={colors.primary} />} iconBg={colors.primarySoft} />
          <KpiCard label="Profit Factor" value={s.profitFactor.toFixed(2)} sub="Excellent" icon={<Activity size={13} color={colors.amber} />} iconBg={colors.amberSoft} />
        </View>

        <SectionCard title="Cumulative P&L">
          <AreaLineChart labels={pnlLabels} series={pnlSeries} height={160} valuePrefix="$" />
        </SectionCard>

        <SectionCard title="Daily P&L">
          <BarChartSvg data={dailyData} height={130} suffix="$" />
        </SectionCard>

        <SectionCard title="Performance Summary">
          {[
            ['Best Trade', '+$480'],
            ['Worst Trade', '-$220'],
            ['Avg Win', '+$185'],
            ['Avg Loss', '-$92'],
            ['Max Drawdown', '8.3%'],
            ['Sharpe Ratio', '1.90'],
            ['Plan Adherence', '78%'],
            ['Total Trades', String(s.totalTrades)],
          ].map(([label, value]) => (
            <View key={label as string} style={st.tableRow}>
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>{label}</Text>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{value}</Text>
            </View>
          ))}
        </SectionCard>
      </ScrollView>
    </View>
  );
}
