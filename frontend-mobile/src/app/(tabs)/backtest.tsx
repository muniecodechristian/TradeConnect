import { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert,
} from 'react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { AppHeader } from '@/components/AppHeader';
import { SectionCard } from '@/components/KpiCard';
import { CandlestickChartSvg, type CandlePoint } from '@/components/charts/SvgCharts';

const PAIRS = ['BTCUSDT', 'EURUSD', 'XAUUSD', 'GBPUSD', 'ETHUSD', 'NASDAQ'];
const TIMEFRAMES = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'];
type SubTab = 'candles' | 'simulator';

function genCandles(n = 40, base = 2300): CandlePoint[] {
  let p = base;
  return Array.from({ length: n }, (_, i) => {
    const o = p + (Math.random() - 0.5) * 20;
    const c = o + (Math.random() - 0.5) * 30;
    const h = Math.max(o, c) + Math.random() * 10;
    const l = Math.min(o, c) - Math.random() * 10;
    p = c;
    return { open: o, high: h, low: l, close: c, time: Date.now() - (n - i) * 60_000, volume: Math.random() * 1000 };
  });
}

export default function BacktestScreen() {
  const { colors } = useAppTheme();
  const [pair, setPair] = useState('XAUUSD');
  const [tf, setTf] = useState('H1');
  const [subTab, setSubTab] = useState<SubTab>('candles');
  const [candles, setCandles] = useState<CandlePoint[]>(() => genCandles(40, 2300));
  const [simSide, setSimSide] = useState<'BUY' | 'SELL'>('BUY');
  const [simQty, setSimQty] = useState('0.10');
  const [simOrders, setSimOrders] = useState<{ side: string; qty: string; price: number }[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const baseMap: Record<string, number> = {
      XAUUSD: 2300, EURUSD: 10800, BTCUSDT: 65000, ETHUSD: 3200, NASDAQ: 18000, GBPUSD: 12700,
    };
    setCandles(genCandles(40, baseMap[pair] ?? 1000));

    if (pair !== 'BTCUSDT') return;
    try {
      const ws = new WebSocket('wss://stream.binance.com/ws/btcusdt@kline_1m');
      wsRef.current = ws;
      ws.onmessage = (e) => {
        try {
          const d = JSON.parse(e.data);
          if (!d?.k) return;
          const k = d.k;
          setCandles((prev) => {
            const up = [...prev];
            if (!up.length) return prev;
            up[up.length - 1] = { open: +k.o, high: +k.h, low: +k.l, close: +k.c, time: k.t, volume: +k.v };
            if (k.x) up.push({ open: +k.c, high: +k.c, low: +k.c, close: +k.c, time: k.T, volume: 0 });
            return up.slice(-60);
          });
        } catch (_) {}
      };
      return () => ws.close();
    } catch (_) {}
  }, [pair]);

  const last = candles[candles.length - 1];
  const bullCount = candles.filter((c) => c.close >= c.open).length;

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    scroll: { paddingBottom: 100 },
    pairRow: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
    pairChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    pairActive: { backgroundColor: colors.emeraldSoft, borderColor: colors.emerald },
    pairTxt: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
    pairTxtA: { color: colors.emerald },
    tfRow: { flexDirection: 'row', paddingHorizontal: 12, gap: 6, flexWrap: 'wrap' },
    tfChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.surface },
    tfActive: { backgroundColor: colors.primarySoft },
    tfTxt: { color: colors.textMuted, fontSize: 12 },
    tfTxtA: { color: colors.primary, fontWeight: '700' },
    statsBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 12, paddingVertical: 8 },
    stat: { color: colors.textMuted, fontSize: 12 },
    statV: { fontWeight: '700' },
    tabBar: { flexDirection: 'row', marginHorizontal: 12, marginVertical: 8, backgroundColor: colors.surface, borderRadius: 16, padding: 4, gap: 4, borderWidth: 1, borderColor: colors.border },
    tabItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
    tabActive: { backgroundColor: colors.emeraldSoft, borderWidth: 1, borderColor: colors.emerald },
    tabLabel: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
    tabLabelActive: { color: colors.emerald },
    simRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
    simBtn: { flex: 1, padding: 12, borderRadius: 12, backgroundColor: colors.border, alignItems: 'center' },
    inputLabel: { color: colors.textMuted, fontSize: 12, marginBottom: 4 },
    input: { backgroundColor: colors.border, color: colors.text, borderRadius: 12, padding: 12, fontSize: 15, marginBottom: 10 },
    execBtn: { borderRadius: 12, padding: 14, alignItems: 'center' },
    orderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border },
  });

  return (
    <View style={st.root}>
      <AppHeader title="Markets & Backtest" />
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.pairRow}>
          {PAIRS.map((p) => (
            <TouchableOpacity key={p} style={[st.pairChip, pair === p && st.pairActive]} onPress={() => setPair(p)}>
              <Text style={[st.pairTxt, pair === p && st.pairTxtA]}>{p}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={st.tfRow}>
          {TIMEFRAMES.map((t) => (
            <TouchableOpacity key={t} style={[st.tfChip, tf === t && st.tfActive]} onPress={() => setTf(t)}>
              <Text style={[st.tfTxt, tf === t && st.tfTxtA]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={st.statsBar}>
          <Text style={st.stat}>O: <Text style={st.statV}>{last?.open.toFixed(2)}</Text></Text>
          <Text style={st.stat}>H: <Text style={[st.statV, { color: colors.emerald }]}>{last?.high.toFixed(2)}</Text></Text>
          <Text style={st.stat}>L: <Text style={[st.statV, { color: colors.rose }]}>{last?.low.toFixed(2)}</Text></Text>
          <Text style={st.stat}>C: <Text style={st.statV}>{last?.close.toFixed(2)}</Text></Text>
        </View>
        <View style={st.tabBar}>
          {(['candles', 'simulator'] as SubTab[]).map((s) => (
            <TouchableOpacity key={s} style={[st.tabItem, subTab === s && st.tabActive]} onPress={() => setSubTab(s)}>
              <Text style={[st.tabLabel, subTab === s && st.tabLabelActive]}>
                {s === 'candles' ? '🕯 Candles' : '🎮 Simulator'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {subTab === 'candles' ? (
          <>
            <SectionCard title={`${pair} · ${tf}${pair === 'BTCUSDT' ? ' 🔴 LIVE' : ''}`}>
              <CandlestickChartSvg candles={candles} height={220} />
            </SectionCard>
            <View style={st.statsBar}>
              <Text style={st.stat}>Candles: <Text style={st.statV}>{candles.length}</Text></Text>
              <Text style={st.stat}>Bullish: <Text style={[st.statV, { color: colors.emerald }]}>{((bullCount / Math.max(candles.length, 1)) * 100).toFixed(0)}%</Text></Text>
            </View>
          </>
        ) : (
          <SectionCard title="Order Simulator">
            <View style={st.simRow}>
              <TouchableOpacity style={[st.simBtn, simSide === 'BUY' && { backgroundColor: colors.emerald }]} onPress={() => setSimSide('BUY')}>
                <Text style={{ color: simSide === 'BUY' ? '#000' : colors.text, fontWeight: '700', fontSize: 15 }}>BUY</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[st.simBtn, simSide === 'SELL' && { backgroundColor: colors.rose }]} onPress={() => setSimSide('SELL')}>
                <Text style={{ color: simSide === 'SELL' ? '#fff' : colors.text, fontWeight: '700', fontSize: 15 }}>SELL</Text>
              </TouchableOpacity>
            </View>
            <Text style={st.inputLabel}>Lot Size</Text>
            <TextInput style={st.input} value={simQty} onChangeText={setSimQty} keyboardType="decimal-pad" placeholderTextColor={colors.textMuted} />
            <TouchableOpacity
              style={[st.execBtn, { backgroundColor: simSide === 'BUY' ? colors.emerald : colors.rose }]}
              onPress={() => { setSimOrders((p) => [...p, { side: simSide, qty: simQty, price: last?.close ?? 0 }]); Alert.alert('Order Placed', `${simSide} ${simQty} ${pair} @ ${last?.close.toFixed(2)}`); }}
            >
              <Text style={{ color: simSide === 'BUY' ? '#000' : '#fff', fontWeight: '700', fontSize: 15 }}>Execute {simSide}</Text>
            </TouchableOpacity>
            {simOrders.slice(-5).reverse().map((o, i) => (
              <View key={i} style={st.orderRow}>
                <Text style={{ color: o.side === 'BUY' ? colors.emerald : colors.rose, fontWeight: '700' }}>{o.side}</Text>
                <Text style={{ color: colors.text }}>{o.qty} @ {o.price.toFixed(2)}</Text>
              </View>
            ))}
          </SectionCard>
        )}
      </ScrollView>
    </View>
  );
}
