import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import axios from 'axios';
import { useAppTheme } from '@/theme/ThemeContext';
import { AppHeader } from '@/components/AppHeader';
import { SectionCard } from '@/components/KpiCard';
import { CandlestickChartSvg, type CandlePoint } from '@/components/charts/SvgCharts';
import { api } from '@/lib/api';

const PAIRS = ['BTCUSDT', 'ETHUSDT', 'EURUSD', 'XAUUSD', 'GBPUSD', 'USDJPY'];
const TIMEFRAMES = ['M1', 'M5', 'M15', 'H1', 'H4', 'D1'] as const;
type MobileTimeframe = (typeof TIMEFRAMES)[number];
type SubTab = 'candles' | 'simulator';

const MARKET_TIMEFRAMES: Record<MobileTimeframe, { timeframe: string; seconds: number }> = {
  M1: { timeframe: '1m', seconds: 60 },
  M5: { timeframe: '5m', seconds: 5 * 60 },
  M15: { timeframe: '15m', seconds: 15 * 60 },
  H1: { timeframe: '1h', seconds: 60 * 60 },
  H4: { timeframe: '4h', seconds: 4 * 60 * 60 },
  D1: { timeframe: '1d', seconds: 24 * 60 * 60 },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseMarketCandles(payload: unknown): CandlePoint[] {
  if (!isRecord(payload) || !Array.isArray(payload.candles)) {
    throw new Error('Réponse invalide reçue de l’API marché.');
  }

  const candles = payload.candles.flatMap((item): CandlePoint[] => {
    if (!isRecord(item)) return [];
    const { time, open, high, low, close, volume } = item;
    if (
      typeof time !== 'number'
      || !Number.isSafeInteger(time)
      || typeof open !== 'number'
      || !Number.isFinite(open)
      || typeof high !== 'number'
      || !Number.isFinite(high)
      || typeof low !== 'number'
      || !Number.isFinite(low)
      || typeof close !== 'number'
      || !Number.isFinite(close)
      || typeof volume !== 'number'
      || !Number.isFinite(volume)
    ) {
      return [];
    }

    return [{ time: time * 1000, open, high, low, close, volume }];
  });

  if (payload.candles.length > 0 && candles.length === 0) {
    throw new Error('Aucune bougie valide reçue de l’API marché.');
  }

  return candles.sort((left, right) => left.time - right.time);
}

function getRequestErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const responseMessage = error.response?.data?.message;
    if (typeof responseMessage === 'string') return responseMessage;
  }
  return error instanceof Error ? error.message : 'Impossible de charger les données du marché.';
}

export default function BacktestScreen() {
  const { colors } = useAppTheme();
  const [pair, setPair] = useState('BTCUSDT');
  const [tf, setTf] = useState<MobileTimeframe>('H1');
  const [subTab, setSubTab] = useState<SubTab>('candles');
  const [candles, setCandles] = useState<CandlePoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [simSide, setSimSide] = useState<'BUY' | 'SELL'>('BUY');
  const [simQty, setSimQty] = useState('0.10');
  const [simOrders, setSimOrders] = useState<{ side: string; qty: string; price: number }[]>([]);

  useEffect(() => {
    let active = true;
    let requestController: AbortController | null = null;
    setCandles([]);
    setUpdatedAt(null);
    setLoadError('');
    setIsLoading(true);

    const loadCandles = async (initialLoad: boolean) => {
      requestController?.abort();
      const controller = new AbortController();
      requestController = controller;
      if (initialLoad) setIsLoading(true);

      const to = Math.floor(Date.now() / 1000);
      const from = to - MARKET_TIMEFRAMES[tf].seconds * 120;
      try {
        const { data } = await api.get<unknown>('/market/candles', {
          params: {
            symbol: pair,
            timeframe: MARKET_TIMEFRAMES[tf].timeframe,
            from,
            to,
          },
          signal: controller.signal,
        });
        if (!active) return;

        const nextCandles = parseMarketCandles(data);
        setCandles(nextCandles);
        setUpdatedAt(Date.now());
        setLoadError(nextCandles.length ? '' : 'Aucune bougie clôturée disponible pour ce symbole.');
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        setLoadError(getRequestErrorMessage(error));
        if (initialLoad) setCandles([]);
      } finally {
        if (active && initialLoad) setIsLoading(false);
      }
    };

    void loadCandles(true);
    const refreshTimer = setInterval(() => void loadCandles(false), 30_000);
    return () => {
      active = false;
      clearInterval(refreshTimer);
      requestController?.abort();
    };
  }, [pair, tf]);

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
    dataStatus: { color: colors.textMuted, fontSize: 11, paddingHorizontal: 12, paddingBottom: 8 },
    dataError: { color: colors.rose, fontSize: 12, padding: 12, textAlign: 'center' },
    loadingState: { minHeight: 180, justifyContent: 'center', alignItems: 'center', gap: 8 },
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
          <Text style={st.stat}>O: <Text style={st.statV}>{last?.open.toFixed(2) ?? '—'}</Text></Text>
          <Text style={st.stat}>H: <Text style={[st.statV, { color: colors.emerald }]}>{last?.high.toFixed(2) ?? '—'}</Text></Text>
          <Text style={st.stat}>L: <Text style={[st.statV, { color: colors.rose }]}>{last?.low.toFixed(2) ?? '—'}</Text></Text>
          <Text style={st.stat}>C: <Text style={st.statV}>{last?.close.toFixed(2) ?? '—'}</Text></Text>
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
            <SectionCard title={`${pair} · ${tf}`}>
              {isLoading && candles.length === 0 ? (
                <View style={st.loadingState}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={st.stat}>Chargement des données réelles…</Text>
                </View>
              ) : candles.length > 0 ? (
                <CandlestickChartSvg candles={candles} height={220} />
              ) : (
                <Text style={st.dataError}>{loadError}</Text>
              )}
            </SectionCard>
            <Text style={st.dataStatus}>
              {loadError && candles.length > 0 ? `${loadError} · ` : ''}
              {updatedAt ? `Données du serveur · Actualisé à ${new Date(updatedAt).toLocaleTimeString()}` : ''}
            </Text>
            {candles.length > 0 && (
              <View style={st.statsBar}>
                <Text style={st.stat}>Bougies: <Text style={st.statV}>{candles.length}</Text></Text>
                <Text style={st.stat}>Haussières: <Text style={[st.statV, { color: colors.emerald }]}>{((bullCount / candles.length) * 100).toFixed(0)}%</Text></Text>
              </View>
            )}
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
              style={[st.execBtn, { backgroundColor: simSide === 'BUY' ? colors.emerald : colors.rose, opacity: last ? 1 : 0.5 }]}
              disabled={!last}
              onPress={() => {
                if (!last) return;
                setSimOrders((p) => [...p, { side: simSide, qty: simQty, price: last.close }]);
                Alert.alert('Order Placed', `${simSide} ${simQty} ${pair} @ ${last.close.toFixed(2)}`);
              }}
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
