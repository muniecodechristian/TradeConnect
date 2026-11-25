import { useEffect, useCallback } from 'react';
import {
  ScrollView, View, Text, StyleSheet, TouchableOpacity, RefreshControl,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Bot, Clock, TrendingUp, DollarSign, Percent, Activity } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { AppHeader } from '@/components/AppHeader';
import { KpiCard, SectionCard } from '@/components/KpiCard';
import { AssetBadge } from '@/components/AssetBadge';
import { AreaLineChart, AreaSeries, DonutChartSvg, BarChartSvg } from '@/components/charts/SvgCharts';
import { useTradesStore, DEMO_STATS } from '@/store/useTradesStore';

export default function DashboardScreen() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { trades, stats, fetchTrades, isDemoMode, isLoading } = useTradesStore();

  useEffect(() => { fetchTrades(); }, []);
  const onRefresh = useCallback(() => fetchTrades(), []);

  const s = stats ?? DEMO_STATS;
  const recentTrades = trades.slice(0, 5);

  // AreaLineChart data
  const growthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
  const growthSeries: AreaSeries[] = [{
    key: 'balance',
    label: 'Balance',
    color: colors.emerald,
    values: [10000, 10420, 10280, 10850, 11100, 11650, 11900, 12400],
    fill: true,
  }];

  const donutSegments = [
    { label: 'Wins', value: s.winningTrades, color: colors.emerald },
    { label: 'Losses', value: s.losingTrades, color: colors.rose },
  ];
  const donutTotal = s.winningTrades + s.losingTrades;

  const sessionData = [
    { label: 'Asia', value: 42, color: colors.violet },
    { label: 'London', value: 68, color: colors.emerald },
    { label: 'NY', value: 55, color: colors.primary },
  ];

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    scroll: { paddingBottom: 100 },
    banner: { margin: 12, padding: 10, backgroundColor: colors.primarySoft, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.primaryBorder },
    bannerTxt: { color: colors.primary, fontSize: 13, fontWeight: '600' },
    kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8, marginTop: 8 },
    row: { flexDirection: 'row', paddingHorizontal: 12, gap: 8 },
    half: { flex: 1 },
    tradeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    tradeLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    tradeInfo: { gap: 2 },
    tradeSymbol: { color: colors.text, fontWeight: '700', fontSize: 14 },
    tradeMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    tradeDate: { color: colors.textMuted, fontSize: 11 },
    tradeRight: { alignItems: 'flex-end', gap: 2 },
    tradePnl: { fontWeight: '800', fontSize: 15 },
    tradeSide: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
    emptyTxt: { color: colors.textMuted, textAlign: 'center', paddingVertical: 20 },
    fab: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, padding: 16, borderRadius: 999, justifyContent: 'center' },
    fabTxt: { color: '#000', fontWeight: '800', fontSize: 15 },
    barRow: { marginBottom: 10 },
    barLabel: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
    barTrack: { height: 6, borderRadius: 999 },
    barFill: { height: 6, borderRadius: 999 },
  });

  return (
    <View style={st.root}>
      <AppHeader title={t('nav.dashboard')} />
      <ScrollView
        contentContainerStyle={st.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={colors.emerald} />}
      >
        {isDemoMode && (
          <View style={st.banner}>
            <Text style={st.bannerTxt}>📊 Demo Mode · Sign in to see live data</Text>
          </View>
        )}

        {/* KPI Grid */}
        <View style={st.kpiGrid}>
          <KpiCard
            label="Balance" value="$12,400" sub="+$2,400"
            icon={<DollarSign size={14} color={colors.emerald} />} iconBg={colors.emeraldSoft}
          />
          <KpiCard
            label="Net P&L" value={`$${s.totalNetPnL.toFixed(0)}`}
            sub={`${((s.totalNetPnL / 10000) * 100).toFixed(1)}%`}
            icon={<TrendingUp size={14} color={s.totalNetPnL >= 0 ? colors.emerald : colors.rose} />}
            iconBg={s.totalNetPnL >= 0 ? colors.emeraldSoft : colors.roseSoft}
            valueColor={s.totalNetPnL >= 0 ? colors.emerald : colors.rose}
          />
          <KpiCard
            label="Win Rate" value={`${s.winRate.toFixed(1)}%`}
            sub={`${s.winningTrades}W/${s.losingTrades}L`}
            icon={<Percent size={14} color={colors.cyan} />} iconBg={colors.cyanSoft}
            progress={s.winRate} progressColor={colors.emerald}
          />
          <KpiCard
            label="Profit Factor" value={s.profitFactor.toFixed(2)} sub="vs 1.5 avg"
            icon={<Activity size={14} color={colors.amber} />} iconBg={colors.amberSoft}
          />
        </View>

        {/* Capital Growth */}
        <SectionCard title="Capital Growth">
          <AreaLineChart labels={growthLabels} series={growthSeries} height={160} valuePrefix="$" />
        </SectionCard>

        {/* Win/Loss + Sessions */}
        <View style={st.row}>
          <SectionCard title="Win / Loss" style={st.half}>
            <DonutChartSvg
              segments={donutSegments}
              size={110}
              centerValue={`${donutTotal}`}
              centerLabel="trades"
            />
          </SectionCard>
          <SectionCard title="Sessions" style={st.half}>
            <BarChartSvg data={sessionData} height={110} suffix="%" />
          </SectionCard>
        </View>

        {/* Behavior */}
        <SectionCard title="Behavior Metrics">
          {[
            { label: 'Plan Adherence', value: 78, color: colors.emerald },
            { label: 'Emotional Control', value: 65, color: colors.primary },
            { label: 'Overtrading ↓', value: 22, color: colors.amber },
            { label: 'Revenge Trading ↓', value: 10, color: colors.rose },
          ].map(({ label, value, color }) => (
            <View key={label} style={st.barRow}>
              <View style={st.barLabel}>
                <Text style={{ color: colors.text, fontSize: 13 }}>{label}</Text>
                <Text style={{ color, fontSize: 13, fontWeight: '700' }}>{value}%</Text>
              </View>
              <View style={[st.barTrack, { backgroundColor: colors.border }]}>
                <View style={[st.barFill, { width: `${value}%` as any, backgroundColor: color }]} />
              </View>
            </View>
          ))}
        </SectionCard>

        {/* Recent Trades */}
        <SectionCard title="Recent Trades">
          {recentTrades.length === 0 ? (
            <Text style={st.emptyTxt}>No trades yet</Text>
          ) : (
            recentTrades.map((tr) => {
              const pnl = tr.netPnL ?? 0;
              const isWin = pnl >= 0;
              return (
                <TouchableOpacity key={tr.id} style={st.tradeRow} onPress={() => router.push(`/trade-detail/${tr.id}`)} activeOpacity={0.7}>
                  <View style={st.tradeLeft}>
                    <AssetBadge symbol={tr.symbol} />
                    <View style={st.tradeInfo}>
                      <Text style={st.tradeSymbol}>{tr.symbol}</Text>
                      <View style={st.tradeMeta}>
                        <Clock size={11} color={colors.textMuted} />
                        <Text style={st.tradeDate}>{new Date(tr.openedAt).toLocaleDateString()}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={st.tradeRight}>
                    <Text style={[st.tradePnl, { color: isWin ? colors.emerald : colors.rose }]}>
                      {isWin ? '+' : ''}${pnl.toFixed(2)}
                    </Text>
                    <Text style={[st.tradeSide, { color: tr.side === 'buy' ? colors.emerald : colors.rose }]}>
                      {tr.side}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </SectionCard>

        <TouchableOpacity style={[st.fab, { backgroundColor: colors.emerald }]} onPress={() => router.push('/ai-assistant')}>
          <Bot color="#000" size={22} />
          <Text style={st.fabTxt}>AI Coach</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
