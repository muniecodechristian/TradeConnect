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
  const [verificationCode, setVerificationCode] = useState('');
  const [pendingVerification, setPendingVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleAuth() {
    const normalizedEmail = email.trim().toLowerCase();
    if ((!pendingVerification && (!normalizedEmail || !password))
      || (mode === 'signup' && !pendingVerification && !name.trim())
      || (pendingVerification && !verificationCode.trim())) {
      Alert.alert('Missing fields', pendingVerification
        ? 'Enter the verification code sent to your email.'
        : 'Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      if (pendingVerification) {
        const verification = await clerk.client.signUp.attemptEmailAddressVerification({
          code: verificationCode.trim(),
        });
        if (verification.status !== 'complete' || !verification.createdSessionId) {
          throw new Error('Email verification is not complete. Check the code and try again.');
        }
        await clerk.setActive({ session: verification.createdSessionId });
      } else if (mode === 'signin') {
        const signIn = await clerk.client.signIn.create({ identifier: normalizedEmail, password });
        if (signIn.status !== 'complete' || !signIn.createdSessionId) {
          throw new Error('Additional verification is required. Complete sign-in on the web app.');
        }
        await clerk.setActive({ session: signIn.createdSessionId });
      } else {
        const [firstName, ...lastNameParts] = name.trim().split(/\s+/);
        const lastName = lastNameParts.join(' ');
        const signUp = await clerk.client.signUp.create({
          emailAddress: normalizedEmail,
          password,
          firstName,
          ...(lastName ? { lastName } : {}),
        });

        if (signUp.status === 'complete' && signUp.createdSessionId) {
          await clerk.setActive({ session: signUp.createdSessionId });
        } else {
          await clerk.client.signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
          setPendingVerification(true);
          Alert.alert('Verify your email', 'Enter the verification code sent to your email address.');
          return;
        }
      }
      router.replace('/(tabs)');
    } catch (error: unknown) {
      Alert.alert(
        pendingVerification ? 'Verification Failed' : mode === 'signin' ? 'Sign In Failed' : 'Sign Up Failed',
        getAuthErrorMessage(error),
      );
    } finally {
      setLoading(false);
    }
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
        {mode === 'signup' && !pendingVerification && (
          <>
            <Text style={st.label}>Full Name</Text>
            <TextInput
              style={st.input}
              value={name}
              onChangeText={setName}
              placeholder="John Doe"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              maxLength={120}
            />
          </>
        )}
        {pendingVerification ? (
          <>
            <Text style={st.label}>Email verification code</Text>
            <TextInput
              style={st.input}
              value={verificationCode}
              onChangeText={setVerificationCode}
              placeholder="123456"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              autoCapitalize="none"
              maxLength={10}
            />
          </>
        ) : (
          <>
            <Text style={st.label}>Email</Text>
            <TextInput
              style={st.input}
              value={email}
              onChangeText={setEmail}
              placeholder="trader@example.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              maxLength={254}
            />
            <Text style={st.label}>Password</Text>
            <TextInput
              style={st.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            />
          </>
        )}
        <TouchableOpacity style={st.btn} onPress={handleAuth} disabled={loading}>
          {loading
            ? <ActivityIndicator color="#000" />
            : <Text style={st.btnTxt}>{pendingVerification ? 'Verify Email' : mode === 'signin' ? 'Sign In' : 'Create Account'}</Text>}
        </TouchableOpacity>
        {!pendingVerification && (
          <TouchableOpacity style={st.switchBtn} onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
            <Text style={st.switchTxt}>{mode === 'signin' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}</Text>
          </TouchableOpacity>
        )}
        {!pendingVerification && (
          <TouchableOpacity style={st.demoBtn} onPress={() => router.replace('/(tabs)')}>
            <Text style={st.demoTxt}>Continue in Demo Mode →</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function getAuthErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'errors' in error && Array.isArray(error.errors)) {
    const firstError = error.errors[0];
    if (typeof firstError === 'object' && firstError !== null) {
      if ('longMessage' in firstError && typeof firstError.longMessage === 'string') {
        return firstError.longMessage;
      }
      if ('message' in firstError && typeof firstError.message === 'string') {
        return firstError.message;
      }
    }
  }
  return error instanceof Error ? error.message : 'Authentication failed.';
}
