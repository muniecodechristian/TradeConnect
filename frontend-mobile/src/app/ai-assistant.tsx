import { useState, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  KeyboardAvoidingView, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { X, Send, Bot } from 'lucide-react-native';
import { useAuth } from '@clerk/expo';
import { useAppTheme } from '@/theme/ThemeContext';
import { streamAssistantChat } from '@/lib/assistantApi';

interface Message {
  id: string; role: 'user' | 'assistant'; content: string; streaming?: boolean;
}

const SUGGESTIONS = [
  'Analyze my XAUUSD strategy',
  'How can I improve my win rate?',
  'Best session for gold trading?',
  'Help me build a risk management plan',
];

export default function AiAssistantScreen() {
  const { colors } = useAppTheme();
  const { isSignedIn } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatRef = useRef<FlatList>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    setInput('');
    const userId = Date.now().toString();
    const aiId = (Date.now() + 1).toString();
    const userMsg: Message = { id: userId, role: 'user', content: text };
    const aiMsg: Message = { id: aiId, role: 'assistant', content: '', streaming: true };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setLoading(true);
    setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);

    abortRef.current = new AbortController();

    try {
      // assistantApi expects role:'model' for assistant messages
      const history = [...messages, userMsg].map((m) => ({
        role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
        content: m.content,
      }));

      await streamAssistantChat(
        history,
        (event) => {
          if (event.type === 'delta') {
            setMessages((prev) => prev.map((m) => m.id === aiId ? { ...m, content: m.content + event.text } : m));
            flatRef.current?.scrollToEnd({ animated: false });
          } else if (event.type === 'error') {
            setMessages((prev) => prev.map((m) => m.id === aiId ? { ...m, content: `Error: ${event.message}`, streaming: false } : m));
          }
        },
        abortRef.current.signal,
      );
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        setMessages((prev) => prev.map((m) => m.id === aiId ? { ...m, content: `Error: ${e.message}`, streaming: false } : m));
      }
    } finally {
      setMessages((prev) => prev.map((m) => m.id === aiId ? { ...m, streaming: false } : m));
      setLoading(false);
    }
  }, [messages, loading]);

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    authGate: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center', padding: 32 },
    authTitle: { color: colors.text, fontSize: 24, fontWeight: '900', marginTop: 16 },
    authDesc: { color: colors.textMuted, fontSize: 15, textAlign: 'center', marginVertical: 12, lineHeight: 22 },
    authBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 999, marginTop: 8 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    headerTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
    onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.emerald },
    msgList: { padding: 14, paddingBottom: 20, flexGrow: 1 },
    empty: { alignItems: 'center', paddingTop: 60 },
    emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 12 },
    emptyDesc: { color: colors.textMuted, fontSize: 13, textAlign: 'center', marginVertical: 8 },
    suggestions: { gap: 8, width: '100%', marginTop: 16 },
    suggChip: { backgroundColor: colors.surface, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border },
    suggTxt: { color: colors.text, fontSize: 14 },
    bubble: { maxWidth: '85%', borderRadius: 18, padding: 12, marginBottom: 10 },
    userBubble: { backgroundColor: colors.emerald, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
    aiBubble: { backgroundColor: colors.surface, alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
    bubbleTxt: { fontSize: 15, lineHeight: 22 },
    inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
    input: { flex: 1, backgroundColor: colors.border, color: colors.text, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, maxHeight: 100 },
    sendBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  });

  if (!isSignedIn) {
    return (
      <View style={st.authGate}>
        <Bot size={56} color={colors.emerald} />
        <Text style={st.authTitle}>AI Trading Coach</Text>
        <Text style={st.authDesc}>Sign in to access your personal AI trading coach powered by Google Gemini.</Text>
        <TouchableOpacity style={[st.authBtn, { backgroundColor: colors.emerald }]} onPress={() => { router.back(); router.push('/sign-in'); }}>
          <Text style={{ color: '#000', fontWeight: '700' }}>Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ position: 'absolute', top: Platform.OS === 'ios' ? 60 : 20, right: 20 }} onPress={() => router.back()}>
          <X size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={st.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={st.header}>
        <View style={st.headerLeft}>
          <Bot size={22} color={colors.emerald} />
          <Text style={st.headerTitle}>AI Coach</Text>
          <View style={st.onlineDot} />
        </View>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatRef}
        data={messages} keyExtractor={(i) => i.id}
        contentContainerStyle={st.msgList}
        ListEmptyComponent={
          <View style={st.empty}>
            <Bot size={48} color={colors.emeraldSoft} />
            <Text style={st.emptyTitle}>Ask your AI Coach</Text>
            <Text style={st.emptyDesc}>Powered by Google Gemini · Trading psychology, risk & strategy</Text>
            <View style={st.suggestions}>
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity key={s} style={st.suggChip} onPress={() => sendMessage(s)}>
                  <Text style={st.suggTxt}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[st.bubble, item.role === 'user' ? st.userBubble : st.aiBubble]}>
            <Text style={[st.bubbleTxt, { color: item.role === 'user' ? '#000' : colors.text }]}>
              {item.content || (item.streaming ? '…' : '')}
            </Text>
            {item.streaming && <ActivityIndicator size="small" color={colors.emerald} style={{ marginTop: 4 }} />}
          </View>
        )}
      />

      <View style={st.inputRow}>
        <TextInput
          style={st.input} value={input} onChangeText={setInput}
          placeholder="Ask about your trading…" placeholderTextColor={colors.textMuted}
          multiline maxLength={500} returnKeyType="send"
          onSubmitEditing={() => sendMessage(input)}
        />
        <TouchableOpacity
          style={[st.sendBtn, { backgroundColor: input.trim() ? colors.emerald : colors.border }]}
          onPress={() => sendMessage(input)} disabled={!input.trim() || loading}
        >
          <Send size={18} color={input.trim() ? '#000' : colors.textMuted} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
