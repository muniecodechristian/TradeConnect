import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { useClerk } from '@clerk/expo';
import { router } from 'expo-router';
import { useAppTheme } from '@/theme/ThemeContext';

type Mode = 'signin' | 'signup';

export default function SignInScreen() {
  const { colors } = useAppTheme();
  const clerk = useClerk();

  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleAuth() {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'signin') {
        await clerk.client.signIn.create({ identifier: email, password });
      } else {
        await clerk.client.signUp.create({ emailAddress: email, password, firstName: name });
      }
      router.replace('/(tabs)');
    } catch (e: any) {
      const msg = e.errors?.[0]?.longMessage ?? e.errors?.[0]?.message ?? e.message ?? 'Authentication failed';
      Alert.alert(mode === 'signin' ? 'Sign In Failed' : 'Sign Up Failed', msg);
    } finally { setLoading(false); }
  }

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    scroll: { flexGrow: 1, padding: 24, justifyContent: 'center' },
    header: { alignItems: 'center', marginBottom: 40 },
    logo: { fontSize: 30, fontWeight: '900', color: colors.text, marginBottom: 8 },
    subtitle: { color: colors.textMuted, fontSize: 15, textAlign: 'center' },
    label: { color: colors.textMuted, fontSize: 11, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
    input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, padding: 14, fontSize: 15, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
    btn: { backgroundColor: colors.emerald, borderRadius: 16, padding: 16, alignItems: 'center', marginTop: 4 },
    btnTxt: { color: '#000', fontWeight: '900', fontSize: 16 },
    switchBtn: { alignItems: 'center', marginTop: 20 },
    switchTxt: { color: colors.emerald, fontSize: 14 },
    demoBtn: { alignItems: 'center', marginTop: 30 },
    demoTxt: { color: colors.textMuted, fontSize: 13 },
  });

  return (
    <KeyboardAvoidingView style={st.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled">
        <View style={st.header}>
          <Text style={st.logo}>📈 TradeConnect</Text>
          <Text style={st.subtitle}>
            {mode === 'signin' ? 'Welcome back, trader' : 'Create your trading account'}
          </Text>
        </View>
        {mode === 'signup' && (
          <>
            <Text style={st.label}>Full Name</Text>
            <TextInput style={st.input} value={name} onChangeText={setName} placeholder="John Doe" placeholderTextColor={colors.textMuted} autoCapitalize="words" />
          </>
        )}
        <Text style={st.label}>Email</Text>
        <TextInput style={st.input} value={email} onChangeText={setEmail} placeholder="trader@example.com" placeholderTextColor={colors.textMuted} keyboardType="email-address" autoCapitalize="none" />
        <Text style={st.label}>Password</Text>
        <TextInput style={st.input} value={password} onChangeText={setPassword} placeholder="••••••••" placeholderTextColor={colors.textMuted} secureTextEntry />
        <TouchableOpacity style={st.btn} onPress={handleAuth} disabled={loading}>
          {loading ? <ActivityIndicator color="#000" /> : <Text style={st.btnTxt}>{mode === 'signin' ? 'Sign In' : 'Create Account'}</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={st.switchBtn} onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
          <Text style={st.switchTxt}>{mode === 'signin' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={st.demoBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={st.demoTxt}>Continue in Demo Mode →</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
