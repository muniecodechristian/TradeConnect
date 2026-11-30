import '../lib/i18n';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppThemeProvider, useAppTheme } from '@/theme/ThemeContext';
import { ClerkSessionBridge } from '@/components/ClerkSessionBridge';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 30_000 } },
});

const CLERK_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

function InnerLayout() {
  const { isLoaded } = useAuth();
  const { colors, isDark } = useAppTheme();
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    if (isLoaded) {
      SplashScreen.hideAsync().finally(() => setAppReady(true));
    }
  }, [isLoaded]);

  if (!appReady) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.emerald} size="large" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ClerkSessionBridge>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="sign-in" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="ai-assistant" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="trade-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="strategy-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="trade-detail/[id]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="communities" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="macro" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="calculator" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="reports" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="broker" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="onboarding" options={{ animation: 'slide_from_right' }} />
        </Stack>
      </ClerkSessionBridge>
    </>
  );
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={CLERK_KEY} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider>
          <InnerLayout />
        </AppThemeProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
