import { useAuth, useClerk } from '@clerk/expo';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { setAuthTokenProvider } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';
import { useTradesStore } from '../store/useTradesStore';
import { useStrategiesStore } from '../store/useStrategiesStore';
import { useAppTheme } from '@/theme/ThemeContext';

export function ClerkSessionBridge({ children }: { children: React.ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const { signOut } = useClerk();
  const { colors } = useAppTheme();
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const fetchTrades = useTradesStore((state) => state.fetchTrades);
  const fetchStats = useTradesStore((state) => state.fetchStats);
  const clearUserData = useTradesStore((state) => state.clearUserData);
  const loadDemoTrades = useTradesStore((state) => state.loadDemoTrades);
  const clearStrategies = useStrategiesStore((state) => state.clearUserData);
  const [isReady, setIsReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setSyncError(null);
    if (!isLoaded) return () => { active = false; };

    if (!isSignedIn) {
      setAuthTokenProvider(null);
      setAuthenticated(false);
      loadDemoTrades();
      clearStrategies();
      setIsReady(true);
      return () => { active = false; };
    }

    setIsReady(false);
    setAuthTokenProvider(() => getToken());
    setAuthenticated(false);
    clearUserData();
    clearStrategies();
    void fetchMe()
      .then(async () => {
        if (!active) return;
        setAuthenticated(true);
        await Promise.all([fetchTrades(), fetchStats()]);
        if (active) setIsReady(true);
      }).catch((error: unknown) => {
        if (!active) return;
        setAuthenticated(false);
        setSyncError(error instanceof Error ? error.message : 'Impossible de synchroniser votre compte.');
        setIsReady(true);
      });

    return () => {
      active = false;
    };
  }, [
    fetchMe,
    fetchStats,
    fetchTrades,
    clearUserData,
    clearStrategies,
    getToken,
    isLoaded,
    isSignedIn,
    loadDemoTrades,
    retryCount,
    setAuthenticated,
    userId,
  ]);

  if (isSignedIn && syncError && isReady) {
    return (
      <View style={[styles.gate, { backgroundColor: colors.bg }]}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Account sync failed</Text>
          <Text style={[styles.description, { color: colors.textMuted }]}>
            Your Clerk session is valid, but TradeConnect could not load your profile. Retry or sign out.
          </Text>
          <Text accessibilityRole="alert" style={[styles.error, { color: colors.rose }]}>{syncError}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.button, { backgroundColor: colors.emerald }]}
            onPress={() => setRetryCount((count) => count + 1)}
          >
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.secondaryButton, { borderColor: colors.border }]}
            onPress={() => {
              void signOut().catch((error: unknown) => {
                setSyncError(error instanceof Error ? error.message : 'Clerk sign-out failed.');
              });
            }}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isSignedIn && (!isReady || !isAuthenticated)) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.emerald} size="large" />
        <Text style={[styles.description, { color: colors.textMuted }]}>Syncing your secure account…</Text>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  gate: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 480, alignSelf: 'center', borderWidth: 1, borderRadius: 20, padding: 22 },
  title: { fontSize: 20, fontWeight: '700' },
  description: { marginTop: 10, fontSize: 14, lineHeight: 21 },
  error: { marginTop: 12, fontSize: 12, lineHeight: 18 },
  button: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 12, marginTop: 20 },
  buttonText: { color: '#06110d', fontSize: 15, fontWeight: '700' },
  secondaryButton: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderRadius: 12, marginTop: 10 },
  secondaryButtonText: { fontSize: 15, fontWeight: '600' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14, padding: 24 },
});
