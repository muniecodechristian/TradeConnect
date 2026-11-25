import { Platform } from 'react-native';
import { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Heart, MessageCircle, Share2, TrendingUp } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';

interface Post {
  id: string; author: string; avatar: string; timeAgo: string;
  content: string; likes: number; comments: number; asset?: string; liked: boolean;
}

const DEMO_POSTS: Post[] = [
  { id: '1', author: 'AlphaTrader', avatar: 'A', timeAgo: '2h', asset: 'XAUUSD', content: 'Closed +$340 on gold today. The London session breakout was textbook SMC — displacement, CISD, then target. Patience pays! 🏆', likes: 48, comments: 12, liked: false },
  { id: '2', author: 'SniperFX', avatar: 'S', timeAgo: '4h', asset: 'EURUSD', content: 'EURUSD Weekly bias is still bearish. Watching for a retracement to 1.0820 before shorting. DXY strength + COT data confirms. 📊', likes: 31, comments: 8, liked: true },
  { id: '3', author: 'PsychTrader', avatar: 'P', timeAgo: '6h', content: "Your biggest enemy is not the market — it's your emotions. Journaling saved me from a $600 FOMO loss last week 🧠", likes: 97, comments: 34, liked: false },
  { id: '4', author: 'GoldHunter', avatar: 'G', timeAgo: '1d', asset: 'XAUUSD', content: 'Gold approaching a key HTF Order Block at $2340. Bullish reaction expected → TP1: $2365, TP2: $2385 🎯', likes: 62, comments: 19, liked: false },
  { id: '5', author: 'BTCWhale', avatar: 'B', timeAgo: '1d', asset: 'BTCUSDT', content: 'Bitcoin Weekly closed above $65k — accumulation phase over. Distribution starts above $72k imo 🚀', likes: 155, comments: 47, liked: true },
];

export default function CommunitiesScreen() {
  const { colors } = useAppTheme();
  const [posts, setPosts] = useState(DEMO_POSTS);
  const [search, setSearch] = useState('');

  const toggleLike = (id: string) => setPosts((prev) =>
    prev.map((p) => p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p)
  );

  const filtered = posts.filter((p) => !search || p.content.toLowerCase().includes(search.toLowerCase()) || p.author.toLowerCase().includes(search.toLowerCase()));

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700' },
    search: { margin: 12, backgroundColor: colors.surface, color: colors.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: colors.border },
    list: { paddingHorizontal: 12, paddingBottom: 100 },
    card: { backgroundColor: colors.surface, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    avatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    avatarTxt: { fontSize: 16, fontWeight: '700' },
    author: { color: colors.text, fontWeight: '600', fontSize: 14 },
    meta: { color: colors.textMuted, fontSize: 12 },
    assetBadge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    content: { color: colors.text, fontSize: 14, lineHeight: 22, marginBottom: 12 },
    actions: { flexDirection: 'row', gap: 20 },
    action: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    actionTxt: { color: colors.textMuted, fontSize: 13 },
  });

  return (
    <View style={st.root}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Communities</Text>
        <TrendingUp size={22} color={colors.emerald} />
      </View>
      <TextInput style={st.search} value={search} onChangeText={setSearch} placeholder="Search posts…" placeholderTextColor={colors.textMuted} />
      <FlatList
        data={filtered} keyExtractor={(i) => i.id}
        contentContainerStyle={st.list}
        renderItem={({ item }) => (
          <View style={st.card}>
            <View style={st.cardHeader}>
              <View style={[st.avatar, { backgroundColor: colors.emeraldSoft }]}>
                <Text style={[st.avatarTxt, { color: colors.emerald }]}>{item.avatar}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.author}>{item.author}</Text>
                <Text style={st.meta}>{item.timeAgo}{item.asset ? ` · ${item.asset}` : ''}</Text>
              </View>
              {item.asset && (
                <View style={[st.assetBadge, { borderColor: colors.emerald }]}>
                  <Text style={{ color: colors.emerald, fontSize: 11, fontWeight: '700' }}>{item.asset}</Text>
                </View>
              )}
            </View>
            <Text style={st.content}>{item.content}</Text>
            <View style={st.actions}>
              <TouchableOpacity style={st.action} onPress={() => toggleLike(item.id)}>
                <Heart size={16} color={item.liked ? colors.rose : colors.textMuted} fill={item.liked ? colors.rose : 'transparent'} />
                <Text style={[st.actionTxt, item.liked && { color: colors.rose }]}>{item.likes}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={st.action}>
                <MessageCircle size={16} color={colors.textMuted} />
                <Text style={st.actionTxt}>{item.comments}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={st.action}>
                <Share2 size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}
