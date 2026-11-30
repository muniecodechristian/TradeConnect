import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, TextInput, Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Plus, Trash2, ChevronRight } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { AppHeader } from '@/components/AppHeader';
import { AssetBadge } from '@/components/AssetBadge';
import { useTradesStore, type TradeItem } from '@/store/useTradesStore';

const EMOTION_FILTERS = ['All', 'calm', 'confident', 'fomo', 'fear', 'anxious', 'revenge', 'greed'];
const EMOTION_EMOJI: Record<string, string> = {
  calm: '😌', confident: '💪', fomo: '😰', fear: '😨',
  anxious: '😟', revenge: '😡', greed: '🤑',
};

export default function TradesScreen() {
  const { colors } = useAppTheme();
  const { trades, fetchTrades, deleteTrade, isLoading, isDemoMode } = useTradesStore();
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [createMenuOpen, setCreateMenuOpen] = useState(false);

  useEffect(() => { fetchTrades(); }, []);
  const onRefresh = useCallback(() => fetchTrades(), []);

  const filtered = trades.filter((tr) => {
    const matchEmotion = filter === 'All' || tr.emotion === filter;
    const matchSearch = !search || tr.symbol.toLowerCase().includes(search.toLowerCase());
    return matchEmotion && matchSearch;
  });

  const handleDelete = (id: string) => {
    Alert.alert('Delete Trade', 'Remove this trade from your journal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTrade(id) },
    ]);
  };

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    banner: { margin: 12, padding: 10, backgroundColor: colors.primarySoft, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.primaryBorder },
    bannerTxt: { color: colors.primary, fontSize: 13, fontWeight: '600' },
    searchRow: { paddingHorizontal: 12, marginBottom: 8 },
    search: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: colors.border },
    chips: { paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
    chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    chipActive: { backgroundColor: colors.emeraldSoft, borderColor: colors.emerald },
    chipTxt: { color: colors.textMuted, fontSize: 13 },
    chipTxtActive: { color: colors.emerald, fontWeight: '600' },
    list: { paddingHorizontal: 12, paddingBottom: 100 },
    empty: { alignItems: 'center', paddingTop: 60 },
    emptyTxt: { color: colors.textMuted, fontSize: 15 },
    fab: { position: 'absolute', bottom: 90, right: 20, width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 8 },
    menuBackdrop: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 105, backgroundColor: 'rgba(2, 6, 23, 0.62)' },
    menuCard: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 },
    menuTitle: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 2 },
    menuDescription: { color: colors.textMuted, fontSize: 12, marginBottom: 4 },
    menuOption: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14 },
    menuOptionTitle: { color: colors.text, fontWeight: '700', fontSize: 14 },
    menuOptionDescription: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
    menuCancel: { paddingVertical: 10, alignItems: 'center' },
  });

  return (
    <View style={st.root}>
      <AppHeader title="Trade Journal" />
      {isDemoMode && (
        <View style={st.banner}>
          <Text style={st.bannerTxt}>📊 Demo Mode · Sign in to sync trades</Text>
        </View>
      )}
      <View style={st.searchRow}>
        <TextInput style={st.search} placeholder="Search symbol…" placeholderTextColor={colors.textMuted} value={search} onChangeText={setSearch} />
      </View>
      <FlatList
        horizontal data={EMOTION_FILTERS} keyExtractor={(i) => i}
        showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}
        renderItem={({ item }) => (
          <TouchableOpacity style={[st.chip, filter === item && st.chipActive]} onPress={() => setFilter(item)}>
            <Text style={[st.chipTxt, filter === item && st.chipTxtActive]}>
              {item === 'All' ? 'All' : `${EMOTION_EMOJI[item] ?? ''} ${item}`}
            </Text>
          </TouchableOpacity>
        )}
      />
      <FlatList
        data={filtered} keyExtractor={(i) => i.id}
        contentContainerStyle={st.list}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={colors.emerald} />}
        ListEmptyComponent={
          <View style={st.empty}>
            <Text style={st.emptyTxt}>No trades found</Text>
            <TouchableOpacity onPress={() => router.push('/trade-form')}>
              <Text style={{ color: colors.emerald, marginTop: 8 }}>+ Add your first trade</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => <TradeCard trade={item} onDelete={handleDelete} />}
      />
      <TouchableOpacity
        accessibilityLabel="Create a trade or strategy"
        accessibilityRole="button"
        style={[st.fab, { backgroundColor: colors.primary }]}
        onPress={() => setCreateMenuOpen(true)}
      >
        <Plus color="#ffffff" size={26} />
      </TouchableOpacity>
      <Modal
        animationType="fade"
        onRequestClose={() => setCreateMenuOpen(false)}
        transparent
        visible={createMenuOpen}
      >
        <View style={st.menuBackdrop}>
          <TouchableOpacity
            accessibilityLabel="Close create menu"
            accessibilityRole="button"
            onPress={() => setCreateMenuOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={st.menuCard}>
            <Text style={st.menuTitle}>What would you like to create?</Text>
            <Text style={st.menuDescription}>Choose a trade entry or build a reusable strategy.</Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                setCreateMenuOpen(false);
                router.push('/trade-form');
              }}
              style={st.menuOption}
            >
              <Text style={st.menuOptionTitle}>New trade</Text>
              <Text style={st.menuOptionDescription}>Add an entry to your trading journal.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                setCreateMenuOpen(false);
                router.push('/strategy-form');
              }}
              style={st.menuOption}
            >
              <Text style={st.menuOptionTitle}>Create strategy</Text>
              <Text style={st.menuOptionDescription}>Save your rules to reuse them on future trades.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setCreateMenuOpen(false)}
              style={st.menuCancel}
            >
              <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function TradeCard({ trade: tr, onDelete }: { trade: TradeItem; onDelete: (id: string) => void }) {
  const { colors } = useAppTheme();
  const pnl = tr.netPnL ?? 0;
  const isWin = pnl >= 0;
  return (
    <TouchableOpacity
      style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border }}
      onPress={() => router.push(`/trade-detail/${tr.id}`)} activeOpacity={0.8}
    >
      <AssetBadge symbol={tr.symbol} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{tr.symbol}</Text>
          <View style={{ backgroundColor: tr.side === 'buy' ? colors.emeraldSoft : colors.roseSoft, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
            <Text style={{ color: tr.side === 'buy' ? colors.emerald : colors.rose, fontSize: 11, fontWeight: '700' }}>{tr.side.toUpperCase()}</Text>
          </View>
          {tr.emotion ? <Text style={{ fontSize: 14 }}>{EMOTION_EMOJI[tr.emotion] ?? ''}</Text> : null}
          {tr.followedPlan ? <Text style={{ fontSize: 12 }}>✅</Text> : null}
        </View>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
          {new Date(tr.openedAt).toLocaleDateString()} · {tr.setup ?? '—'}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={{ color: isWin ? colors.emerald : colors.rose, fontWeight: '800', fontSize: 16 }}>
          {isWin ? '+' : ''}${pnl.toFixed(2)}
        </Text>
        <TouchableOpacity onPress={() => onDelete(tr.id)}>
          <Trash2 size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <ChevronRight size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
}
