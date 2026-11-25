import { useState } from 'react';
import { Platform } from 'react-native';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, Sparkles } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { SectionCard } from '@/components/KpiCard';
import { AssetBadge } from '@/components/AssetBadge';
import { useTradesStore } from '@/store/useTradesStore';
import { useAuthStore } from '@/store/useAuthStore';

const EMOTION_EMOJI: Record<string, string> = {
  calm: '😌', confident: '💪', fomo: '😰', fear: '😨',
  anxious: '😟', revenge: '😡', greed: '🤑',
};

export default function TradeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const { trades, analyzeTrade, isAnalyzing } = useTradesStore();
  const { user } = useAuthStore();
  const credits = user?.credits ?? 0;
  const [localAnalyzing, setLocalAnalyzing] = useState(false);

  const trade = trades.find((t) => t.id === id);

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    notFound: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { color: colors.text, fontSize: 18, fontWeight: '700', flex: 1, marginLeft: 10 },
    pnlBadge: { fontSize: 17, fontWeight: '900' },
    scroll: { paddingBottom: 80 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border },
    infoLabel: { color: colors.textMuted, fontSize: 13 },
    infoValue: { color: colors.text, fontSize: 13 },
    analysisBox: { backgroundColor: colors.bg, borderRadius: 12, padding: 12 },
    analysisText: { color: colors.text, fontSize: 14, lineHeight: 22 },
    analyzePrompt: { alignItems: 'center', paddingVertical: 20 },
    analyzeTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 10 },
    analyzeDesc: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginVertical: 10, lineHeight: 20 },
    analyzeBtn: { borderRadius: 16, paddingHorizontal: 24, paddingVertical: 14 },
    analyzeBtnTxt: { color: '#000', fontWeight: '700', fontSize: 15 },
  });

  if (!trade) {
    return (
      <View style={st.notFound}>
        <Text style={{ color: colors.textMuted, fontSize: 16 }}>Trade not found</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={{ color: colors.emerald }}>← Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const pnl = trade.netPnL ?? 0;
  const isWin = pnl >= 0;
  const tradeId = trade.id;

  async function handleAnalyze() {
    if (credits < 1) { Alert.alert('No Credits', 'You need at least 1 credit.'); return; }
    setLocalAnalyzing(true);
    try { await analyzeTrade(tradeId); } catch (e: any) { Alert.alert('Analysis Failed', e.message); }
    finally { setLocalAnalyzing(false); }
  }

  const infoRows: [string, string][] = [
    ['Symbol', trade.symbol],
    ['Direction', trade.side.toUpperCase()],
    ['Entry Price', trade.entryPrice?.toFixed(5) ?? '—'],
    ['Exit Price', trade.exitPrice?.toFixed(5) ?? '—'],
    ['Lot Size', trade.quantity?.toString() ?? '—'],
    ['Net P&L', `${isWin ? '+' : ''}$${pnl.toFixed(2)}`],
    ['Commission', `$${(trade.commission ?? 0).toFixed(2)}`],
    ['Swap', `$${(trade.swap ?? 0).toFixed(2)}`],
    ['Emotion', `${EMOTION_EMOJI[trade.emotion ?? ''] ?? ''} ${trade.emotion ?? '—'}`],
    ['Followed Plan', trade.followedPlan ? '✅ Yes' : '❌ No'],
    ['Setup', trade.setup ?? '—'],
    ['Timeframe', trade.timeframe ?? '—'],
    ['Opened', new Date(trade.openedAt).toLocaleString()],
    ['Closed', trade.closedAt ? new Date(trade.closedAt).toLocaleString() : '—'],
  ];

  const aiText = trade.aiAnalysis
    ? [trade.aiAnalysis.summary, trade.aiAnalysis.psychologicalInsight, trade.aiAnalysis.recommendation]
        .filter(Boolean).join('\n\n')
    : null;

  return (
    <View style={st.root}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <AssetBadge symbol={trade.symbol} />
        <Text style={st.headerTitle}>{trade.symbol}</Text>
        <Text style={[st.pnlBadge, { color: isWin ? colors.emerald : colors.rose }]}>
          {isWin ? '+' : ''}${pnl.toFixed(2)}
        </Text>
      </View>
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        <SectionCard title="Trade Details">
          {infoRows.map(([label, value]) => (
            <View key={label} style={st.infoRow}>
              <Text style={st.infoLabel}>{label}</Text>
              <Text style={[st.infoValue, label === 'Net P&L' && { color: isWin ? colors.emerald : colors.rose, fontWeight: '800' }]}>
                {value}
              </Text>
            </View>
          ))}
          {trade.notes ? (
            <View style={{ marginTop: 10 }}>
              <Text style={st.infoLabel}>Notes</Text>
              <Text style={{ color: colors.text, marginTop: 4, lineHeight: 20 }}>{trade.notes}</Text>
            </View>
          ) : null}
        </SectionCard>

        <SectionCard title="AI Coach Analysis">
          {aiText ? (
            <View style={st.analysisBox}>
              <Text style={st.analysisText}>{aiText}</Text>
              {trade.aiAnalysis?.confidence != null && (
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 8 }}>
                  Confidence: {(trade.aiAnalysis.confidence * 100).toFixed(0)}%
                  {trade.aiAnalysis.riskRewardRatio != null ? ` · R:R ${trade.aiAnalysis.riskRewardRatio.toFixed(2)}` : ''}
                </Text>
              )}
            </View>
          ) : (
            <View style={st.analyzePrompt}>
              <Sparkles size={32} color={colors.emerald} />
              <Text style={st.analyzeTitle}>Get AI Feedback</Text>
              <Text style={st.analyzeDesc}>
                Analyze with Gemini AI — psychology, risk management & improvement tips.
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginBottom: 12 }}>
                Cost: 1 credit (you have {credits})
              </Text>
              <TouchableOpacity
                style={[st.analyzeBtn, { backgroundColor: colors.emerald, opacity: credits < 1 ? 0.4 : 1 }]}
                onPress={handleAnalyze} disabled={(localAnalyzing || isAnalyzing) || credits < 1}
              >
                {(localAnalyzing || isAnalyzing)
                  ? <ActivityIndicator color="#000" />
                  : <Text style={st.analyzeBtnTxt}>Analyze with Gemini ✨</Text>}
              </TouchableOpacity>
            </View>
          )}
        </SectionCard>
      </ScrollView>
    </View>
  );
}
