import { Platform } from 'react-native';
import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Calculator } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { SectionCard } from '@/components/KpiCard';

const INSTRUMENTS = [
  { label: 'XAUUSD', pipValue: 10, minLot: 0.01 },
  { label: 'EURUSD', pipValue: 10, minLot: 0.01 },
  { label: 'GBPUSD', pipValue: 10, minLot: 0.01 },
  { label: 'BTCUSDT', pipValue: 1, minLot: 0.001 },
  { label: 'NASDAQ', pipValue: 10, minLot: 0.1 },
  { label: 'US30', pipValue: 10, minLot: 0.1 },
];

export default function CalculatorScreen() {
  const { colors } = useAppTheme();
  const [account, setAccount] = useState('10000');
  const [risk, setRisk] = useState('1');
  const [slPips, setSlPips] = useState('20');
  const [instrIdx, setInstrIdx] = useState(0);

  const instr = INSTRUMENTS[instrIdx];

  const result = useMemo(() => {
    const acc = parseFloat(account) || 0;
    const r = parseFloat(risk) / 100;
    const sl = parseFloat(slPips) || 1;
    const riskAmount = acc * r;
    const pipV = instr.pipValue;
    const rawLot = riskAmount / (sl * pipV);
    const lotSize = Math.max(instr.minLot, Math.round(rawLot / instr.minLot) * instr.minLot);
    return {
      riskAmount: riskAmount.toFixed(2),
      lotSize: lotSize.toFixed(3),
      pipValue: pipV.toFixed(2),
      potentialLoss: (lotSize * sl * pipV).toFixed(2),
      rrTarget: (lotSize * sl * pipV * 2).toFixed(2),
    };
  }, [account, risk, slPips, instrIdx]);

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700' },
    scroll: { paddingBottom: 100 },
    label: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
    input: { backgroundColor: colors.bg, color: colors.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
    instrGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    instrChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
    instrActive: { backgroundColor: colors.emeraldSoft, borderColor: colors.emerald },
    instrTxt: { color: colors.textMuted, fontSize: 13 },
    instrTxtA: { color: colors.emerald, fontWeight: '700' },
    resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    tip: { flexDirection: 'row', marginBottom: 10, gap: 6 },
  });

  return (
    <View style={st.root}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Lot & Risk Calculator</Text>
        <Calculator size={22} color={colors.emerald} />
      </View>
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        <SectionCard title="Inputs">
          <Text style={st.label}>Account Balance ($)</Text>
          <TextInput style={st.input} value={account} onChangeText={setAccount} keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
          <Text style={st.label}>Risk per Trade (%)</Text>
          <TextInput style={st.input} value={risk} onChangeText={setRisk} keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
          <Text style={st.label}>Stop Loss (pips)</Text>
          <TextInput style={st.input} value={slPips} onChangeText={setSlPips} keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
          <Text style={st.label}>Instrument</Text>
          <View style={st.instrGrid}>
            {INSTRUMENTS.map((ins, i) => (
              <TouchableOpacity key={ins.label} style={[st.instrChip, instrIdx === i && st.instrActive]} onPress={() => setInstrIdx(i)}>
                <Text style={[st.instrTxt, instrIdx === i && st.instrTxtA]}>{ins.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </SectionCard>

        <SectionCard title="Results">
          {[
            { label: 'Risk Amount', value: `$${result.riskAmount}`, color: colors.emerald },
            { label: 'Recommended Lot Size', value: result.lotSize, color: colors.primary, big: true },
            { label: 'Pip Value per Lot', value: `$${result.pipValue}` },
            { label: 'Potential Loss', value: `-$${result.potentialLoss}`, color: colors.rose },
            { label: '1:2 R:R Profit Target', value: `+$${result.rrTarget}`, color: colors.emerald },
          ].map(({ label, value, color, big }) => (
            <View key={label} style={st.resultRow}>
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>{label}</Text>
              <Text style={{ color: color ?? colors.text, fontWeight: big ? '900' : '700', fontSize: big ? 20 : 15 }}>{value}</Text>
            </View>
          ))}
        </SectionCard>

        <SectionCard title="Risk Management Tips">
          {[
            'Never risk more than 1-2% per trade',
            'Use a fixed R:R ratio of at least 1:2',
            'Reduce lot size after 3 consecutive losses',
            'The best traders lose small and win big',
          ].map((tip, i) => (
            <View key={i} style={st.tip}>
              <Text style={{ color: colors.emerald, fontWeight: '700' }}>💡</Text>
              <Text style={{ color: colors.text, flex: 1, fontSize: 13, lineHeight: 20 }}>{tip}</Text>
            </View>
          ))}
        </SectionCard>
      </ScrollView>
    </View>
  );
}
