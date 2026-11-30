import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { useTradesStore } from '@/store/useTradesStore';
import { useStrategiesStore } from '@/store/useStrategiesStore';

const SYMBOLS = ['XAUUSD', 'EURUSD', 'GBPUSD', 'BTCUSDT', 'ETHUSD', 'NASDAQ', 'US30', 'USDJPY'];
const EMOTIONS = ['calm', 'confident', 'fomo', 'fear', 'anxious', 'revenge', 'greed'] as const;
const EMOTION_EMOJI: Record<string, string> = {
  calm: '😌', confident: '💪', fomo: '😰', fear: '😨', anxious: '😟', revenge: '😡', greed: '🤑',
};
const TIMEFRAMES = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'];
const SETUPS = ['SMC / ICT', 'Price Action', 'Breakout', 'Reversal', 'Scalp', 'News', 'Other'];

export default function TradeFormScreen() {
  const { colors } = useAppTheme();
  const { createTrade, isLoading } = useTradesStore();
  const strategies = useStrategiesStore((state) => state.strategies);
  const strategiesLoading = useStrategiesStore((state) => state.isLoading);
  const strategiesError = useStrategiesStore((state) => state.error);
  const fetchStrategies = useStrategiesStore((state) => state.fetchStrategies);

  const [symbol, setSymbol] = useState('XAUUSD');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [quantity, setQuantity] = useState('0.10');
  const [emotion, setEmotion] = useState<typeof EMOTIONS[number]>('calm');
  const [followedPlan, setFollowedPlan] = useState(true);
  const [setup, setSetup] = useState('SMC / ICT');
  const [strategy, setStrategy] = useState('');
  const [timeframe, setTimeframe] = useState('H1');
  const [notes, setNotes] = useState('');
  const [commission, setCommission] = useState('0');
  const [swap, setSwap] = useState('0');

  useEffect(() => { void fetchStrategies(); }, [fetchStrategies]);

  async function handleSubmit() {
    if (!entryPrice || !exitPrice) {
      Alert.alert('Missing fields', 'Please enter entry and exit prices');
      return;
    }
    const ep = parseFloat(entryPrice);
    const xp = parseFloat(exitPrice);
    const qty = parseFloat(quantity);
    const com = parseFloat(commission);
    const sw = parseFloat(swap);
    const rawProfit = side === 'buy' ? (xp - ep) * qty * 100 : (ep - xp) * qty * 100;
    const netPnL = rawProfit - com - sw;

    await createTrade({
      symbol, side, entryPrice: ep, exitPrice: xp, quantity: qty,
      openedAt: new Date().toISOString(), closedAt: new Date().toISOString(),
      emotion, followedPlan, setup, strategy: strategy || undefined, timeframe, notes,
      commission: com, swap: sw,
      profit: rawProfit, netPnL,
    });
    router.back();
  }

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    headerTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
    closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    scroll: { padding: 14, paddingBottom: 60 },
    label: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
    input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, padding: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
    row: { flexDirection: 'row', gap: 10 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    chipActive: { backgroundColor: colors.emeraldSoft, borderColor: colors.emerald },
    chipTxt: { color: colors.textMuted, fontSize: 13 },
    chipTxtActive: { color: colors.emerald, fontWeight: '600' },
    sideBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
    submitBtn: { borderRadius: 16, padding: 16, alignItems: 'center', marginTop: 10 },
    submitTxt: { color: '#000', fontWeight: '900', fontSize: 16 },
    helper: { color: colors.textMuted, fontSize: 12, marginBottom: 10 },
    error: { color: colors.rose, fontSize: 12, marginBottom: 10 },
  });

  return (
    <KeyboardAvoidingView style={st.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={st.header}>
        <Text style={st.headerTitle}>Add Trade</Text>
        <TouchableOpacity style={st.closeBtn} onPress={() => router.back()}>
          <X size={22} color={colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Symbol */}
        <Text style={st.label}>Symbol</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {SYMBOLS.map((s) => (
            <TouchableOpacity key={s} style={[st.chip, symbol === s && st.chipActive, { marginRight: 8 }]} onPress={() => setSymbol(s)}>
              <Text style={[st.chipTxt, symbol === s && st.chipTxtActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Side */}
        <Text style={st.label}>Direction</Text>
        <View style={[st.row, { marginBottom: 14 }]}>
          <TouchableOpacity style={[st.sideBtn, side === 'buy' && { backgroundColor: colors.emerald, borderColor: colors.emerald }]} onPress={() => setSide('buy')}>
            <Text style={{ color: side === 'buy' ? '#000' : colors.text, fontWeight: '800', fontSize: 15 }}>BUY / LONG</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[st.sideBtn, side === 'sell' && { backgroundColor: colors.rose, borderColor: colors.rose }]} onPress={() => setSide('sell')}>
            <Text style={{ color: side === 'sell' ? '#fff' : colors.text, fontWeight: '800', fontSize: 15 }}>SELL / SHORT</Text>
          </TouchableOpacity>
        </View>

        {/* Prices */}
        <View style={st.row}>
          <View style={{ flex: 1 }}>
            <Text style={st.label}>Entry Price</Text>
            <TextInput style={st.input} value={entryPrice} onChangeText={setEntryPrice} keyboardType="decimal-pad" placeholder="2320.50" placeholderTextColor={colors.textMuted} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.label}>Exit Price</Text>
            <TextInput style={st.input} value={exitPrice} onChangeText={setExitPrice} keyboardType="decimal-pad" placeholder="2345.00" placeholderTextColor={colors.textMuted} />
          </View>
        </View>

        {/* Qty + Commission */}
        <View style={st.row}>
          <View style={{ flex: 1 }}>
            <Text style={st.label}>Lot Size</Text>
            <TextInput style={st.input} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="0.10" placeholderTextColor={colors.textMuted} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.label}>Commission ($)</Text>
            <TextInput style={st.input} value={commission} onChangeText={setCommission} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={colors.textMuted} />
          </View>
        </View>

        {/* Emotion */}
        <Text style={st.label}>Emotion</Text>
        <View style={[st.row, { flexWrap: 'wrap', marginBottom: 14 }]}>
          {EMOTIONS.map((e) => (
            <TouchableOpacity key={e} style={[st.chip, emotion === e && st.chipActive, { margin: 4 }]} onPress={() => setEmotion(e)}>
              <Text style={[st.chipTxt, emotion === e && st.chipTxtActive]}>{EMOTION_EMOJI[e]} {e}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Plan */}
        <Text style={st.label}>Followed Trading Plan?</Text>
        <View style={[st.row, { marginBottom: 14 }]}>
          <TouchableOpacity style={[st.chip, followedPlan && st.chipActive, { marginRight: 8 }]} onPress={() => setFollowedPlan(true)}>
            <Text style={[st.chipTxt, followedPlan && st.chipTxtActive]}>✅ Yes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[st.chip, !followedPlan && { backgroundColor: colors.roseSoft, borderColor: colors.rose }]} onPress={() => setFollowedPlan(false)}>
            <Text style={[st.chipTxt, !followedPlan && { color: colors.rose }]}>❌ No</Text>
          </TouchableOpacity>
        </View>

        {/* Setup */}
        <Text style={st.label}>Setup</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {SETUPS.map((s) => (
            <TouchableOpacity key={s} style={[st.chip, setup === s && st.chipActive, { marginRight: 8 }]} onPress={() => setSetup(s)}>
              <Text style={[st.chipTxt, setup === s && st.chipTxtActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={st.label}>Strategy (optional)</Text>
        {strategiesLoading ? (
          <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start', marginBottom: 12 }} />
        ) : strategies.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            <TouchableOpacity
              style={[st.chip, !strategy && st.chipActive, { marginRight: 8 }]}
              onPress={() => setStrategy('')}
            >
              <Text style={[st.chipTxt, !strategy && st.chipTxtActive]}>None</Text>
            </TouchableOpacity>
            {strategies.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[st.chip, strategy === item.name && st.chipActive, { marginRight: 8 }]}
                onPress={() => setStrategy(item.name)}
              >
                <Text style={[st.chipTxt, strategy === item.name && st.chipTxtActive]}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View style={[st.row, { alignItems: 'center', marginBottom: 14 }]}>
            <Text style={[st.helper, { flex: 1 }]}>No saved strategies yet.</Text>
            <TouchableOpacity onPress={() => router.push('/strategy-form')}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Create one</Text>
            </TouchableOpacity>
          </View>
        )}
        {strategiesError ? <Text style={st.error}>{strategiesError}</Text> : null}

        {/* Timeframe */}
        <Text style={st.label}>Timeframe</Text>
        <View style={[st.row, { flexWrap: 'wrap', marginBottom: 14 }]}>
          {TIMEFRAMES.map((tf) => (
            <TouchableOpacity key={tf} style={[st.chip, timeframe === tf && st.chipActive, { margin: 4 }]} onPress={() => setTimeframe(tf)}>
              <Text style={[st.chipTxt, timeframe === tf && st.chipTxtActive]}>{tf}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Notes */}
        <Text style={st.label}>Notes (optional)</Text>
        <TextInput style={[st.input, { height: 80, textAlignVertical: 'top' }]} value={notes} onChangeText={setNotes} placeholder="Confluences, lessons, context…" placeholderTextColor={colors.textMuted} multiline />

        <TouchableOpacity style={[st.submitBtn, { backgroundColor: colors.emerald }]} onPress={handleSubmit} disabled={isLoading}>
          {isLoading ? <ActivityIndicator color="#000" /> : <Text style={st.submitTxt}>Save Trade</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
