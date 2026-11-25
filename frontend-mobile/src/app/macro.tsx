import { Platform } from 'react-native';
import { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, TrendingUp, AlertCircle } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { SectionCard } from '@/components/KpiCard';
import { useMacroStore } from '@/store/useMacroStore';

export default function MacroScreen() {
  const { colors } = useAppTheme();
  const { rates, calendar, isLoading, fetchMacroOverview } = useMacroStore();

  useEffect(() => { fetchMacroOverview(); }, []);

  const rateCards = [
    { label: 'Fed Funds Rate', value: rates?.fedFundsRate, emoji: '🏛️', desc: 'US Federal Reserve' },
    { label: 'US 10Y Treasury', value: rates?.us10yYield, emoji: '📈', desc: 'Risk-free benchmark' },
    { label: 'US 2Y Treasury', value: rates?.us02yYield, emoji: '📉', desc: 'Short-term yield' },
    { label: 'CPI Inflation', value: rates?.cpiInflation, emoji: '💵', desc: 'Consumer price index' },
  ];

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700' },
    scroll: { paddingBottom: 100 },
    rateGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    rateCard: { width: '47%', borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
    rateEmoji: { fontSize: 24, marginBottom: 4 },
    rateLabel: { color: colors.textMuted, fontSize: 11, textAlign: 'center', marginBottom: 4 },
    rateValue: { color: colors.text, fontSize: 20, fontWeight: '900' },
    rateDesc: { color: colors.textMuted, fontSize: 10, textAlign: 'center', marginTop: 2 },
    eventRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    impactDot: { width: 10, height: 10, borderRadius: 5 },
    eventTitle: { color: colors.text, fontSize: 13, fontWeight: '500' },
    eventMeta: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    barRow: { marginBottom: 10 },
    barLabel: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  });

  const IMPACT_COLOR: Record<string, string> = { high: colors.rose, medium: colors.amber, low: colors.textMuted };

  return (
    <View style={st.root}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Macro Hub</Text>
        <TrendingUp size={22} color={colors.emerald} />
      </View>
      <ScrollView
        contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={fetchMacroOverview} tintColor={colors.emerald} />}
      >
        <SectionCard title="Key Market Rates">
          <View style={st.rateGrid}>
            {rateCards.map(({ label, value, emoji, desc }) => (
              <View key={label} style={[st.rateCard, { backgroundColor: colors.bg }]}>
                <Text style={st.rateEmoji}>{emoji}</Text>
                <Text style={st.rateLabel}>{label}</Text>
                <Text style={st.rateValue}>{value != null ? `${value}%` : '—'}</Text>
                <Text style={st.rateDesc}>{desc}</Text>
              </View>
            ))}
          </View>
          {rates?.yieldCurveInversion && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, padding: 10, backgroundColor: colors.amberSoft, borderRadius: 8 }}>
              <AlertCircle size={16} color={colors.amber} />
              <Text style={{ color: colors.amber, fontSize: 13 }}>Yield curve inverted — recession signal</Text>
            </View>
          )}
        </SectionCard>

        <SectionCard title="Economic Calendar">
          {(!calendar || calendar.length === 0) ? (
            <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 20 }}>No upcoming events</Text>
          ) : (
            calendar.slice(0, 20).map((ev, i) => (
              <View key={ev.id ?? i} style={st.eventRow}>
                <View style={[st.impactDot, { backgroundColor: IMPACT_COLOR[ev.impact] ?? colors.textMuted }]} />
                <View style={{ flex: 1 }}>
                  <Text style={st.eventTitle}>{ev.title}</Text>
                  <Text style={st.eventMeta}>{ev.country}{ev.date ? ` · ${new Date(ev.date).toLocaleDateString()}` : ''}</Text>
                </View>
                {ev.impact === 'high' && <AlertCircle size={14} color={colors.rose} />}
              </View>
            ))
          )}
        </SectionCard>

        <SectionCard title="Market Sentiment">
          {[
            { asset: 'XAUUSD', pct: 68, color: colors.emerald, label: 'Bullish' },
            { asset: 'EURUSD', pct: 42, color: colors.rose, label: 'Bearish' },
            { asset: 'BTCUSDT', pct: 55, color: colors.amber, label: 'Neutral' },
            { asset: 'US30', pct: 71, color: colors.emerald, label: 'Bullish' },
          ].map(({ asset, pct, color, label }) => (
            <View key={asset} style={st.barRow}>
              <View style={st.barLabel}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{asset}</Text>
                <Text style={{ color, fontWeight: '700' }}>{label} {pct}%</Text>
              </View>
              <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 3 }}>
                <View style={{ width: `${pct}%` as any, height: 6, backgroundColor: color, borderRadius: 3 }} />
              </View>
            </View>
          ))}
        </SectionCard>
      </ScrollView>
    </View>
  );
}
