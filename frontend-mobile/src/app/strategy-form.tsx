import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { useAuthStore } from '@/store/useAuthStore';
import { useStrategiesStore } from '@/store/useStrategiesStore';

export default function StrategyFormScreen() {
  const { colors } = useAppTheme();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const createStrategy = useStrategiesStore((state) => state.createStrategy);
  const isCreating = useStrategiesStore((state) => state.isCreating);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit() {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    if (!trimmedName) {
      setError('Enter a strategy name.');
      return;
    }
    if (trimmedName.length > 120 || trimmedDescription.length > 2000) {
      setError('Name is limited to 120 characters and description to 2,000.');
      return;
    }
    if (!isAuthenticated) {
      router.push('/sign-in');
      return;
    }

    setError('');
    try {
      await createStrategy({
        name: trimmedName,
        description: trimmedDescription || undefined,
      });
      router.back();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Could not save this strategy.');
    }
  }

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    headerTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
    closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    scroll: { padding: 16, paddingBottom: 48 },
    description: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginBottom: 20 },
    label: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
    input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, padding: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
    multiline: { minHeight: 132, textAlignVertical: 'top' },
    error: { color: colors.rose, fontSize: 13, marginBottom: 12 },
    submitBtn: { borderRadius: 14, padding: 15, alignItems: 'center', marginTop: 6 },
    submitTxt: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
    signInCard: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 16, gap: 12 },
    signInText: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  });

  return (
    <KeyboardAvoidingView style={st.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={st.header}>
        <Text style={st.headerTitle}>Create strategy</Text>
        <TouchableOpacity accessibilityLabel="Close" style={st.closeBtn} onPress={() => router.back()}>
          <X size={22} color={colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled">
        <Text style={st.description}>
          Save a reusable strategy in your account, then select it when logging a trade.
        </Text>
        {!isAuthenticated ? (
          <View style={st.signInCard}>
            <Text style={st.signInText}>Sign in to save strategies privately to your account.</Text>
            <TouchableOpacity
              style={[st.submitBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/sign-in')}
            >
              <Text style={st.submitTxt}>Sign in</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={st.label}>Strategy name</Text>
            <TextInput
              accessibilityLabel="Strategy name"
              autoCapitalize="sentences"
              maxLength={120}
              onChangeText={setName}
              placeholder="e.g. ICT London reversal"
              placeholderTextColor={colors.textMuted}
              style={st.input}
              value={name}
            />
            <Text style={st.label}>Description and rules (optional)</Text>
            <TextInput
              accessibilityLabel="Strategy description and rules"
              maxLength={2000}
              multiline
              onChangeText={setDescription}
              placeholder="Entry, exit and risk-management rules"
              placeholderTextColor={colors.textMuted}
              style={[st.input, st.multiline]}
              value={description}
            />
            {error ? <Text accessibilityRole="alert" style={st.error}>{error}</Text> : null}
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isCreating}
              style={[st.submitBtn, { backgroundColor: colors.primary, opacity: isCreating ? 0.7 : 1 }]}
              onPress={() => void handleSubmit()}
            >
              {isCreating ? <ActivityIndicator color="#ffffff" /> : <Text style={st.submitTxt}>Save strategy</Text>}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
