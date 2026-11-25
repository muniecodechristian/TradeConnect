import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useAuth, useUser } from '@clerk/expo';
import {
  Users, TrendingUp, Calculator, BarChart3, Link2,
  Settings, ChevronRight, LogOut, LogIn, Globe, Moon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '@/theme/ThemeContext';
import { AppHeader } from '@/components/AppHeader';
import { useAuthStore } from '@/store/useAuthStore';

export default function MoreScreen() {
  const { i18n } = useTranslation();
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { signOut, isSignedIn } = useAuth();
  const { user: clerkUser } = useUser();
  const { user } = useAuthStore();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const displayName = user?.displayName ?? clerkUser?.fullName ?? clerkUser?.firstName ?? 'Trader';
  const initial = displayName[0]?.toUpperCase() ?? 'T';
  const email = user?.email ?? clerkUser?.emailAddresses[0]?.emailAddress ?? '';
  const credits = user?.credits ?? 0;

  const languages = [
    { code: 'en', label: 'English' }, { code: 'fr', label: 'Français' },
    { code: 'sw', label: 'Swahili' }, { code: 'ln', label: 'Lingala' },
    { code: 'ar', label: 'العربية' }, { code: 'zh-CN', label: '中文' },
  ];

  const performSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign out failed. Please try again.';
      setSignOutError(message);
      Alert.alert('Sign Out Failed', message);
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleSignOut = () => Alert.alert('Sign Out', 'Sign out of your account?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign Out', style: 'destructive', onPress: () => { void performSignOut(); } },
  ]);

  const handleLang = () => Alert.alert('Language', 'Select language', [
    ...languages.map((l) => ({ text: l.label, onPress: () => i18n.changeLanguage(l.code) })),
    { text: 'Cancel', style: 'cancel' },
  ]);

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    scroll: { paddingBottom: 100 },
    profileCard: { flexDirection: 'row', alignItems: 'center', gap: 12, margin: 12, padding: 14, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
    avatar: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
    avatarTxt: { fontSize: 20, fontWeight: '800' },
    userName: { color: colors.text, fontWeight: '700', fontSize: 16 },
    userEmail: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    creditBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    creditTxt: { fontSize: 12, fontWeight: '700' },
    section: { marginHorizontal: 12, marginBottom: 12, backgroundColor: colors.surface, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
    sectionTitle: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, padding: 14, paddingBottom: 4 },
    menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: 1, borderTopColor: colors.border },
    menuIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    menuLabel: { flex: 1, color: colors.text, fontSize: 15 },
    signOutError: { color: colors.rose, fontSize: 12, paddingHorizontal: 14, paddingBottom: 12 },
    version: { color: colors.textMuted, fontSize: 11, textAlign: 'center', paddingBottom: 20, paddingTop: 8 },
  });

  const menuSections = [
    {
      title: 'Trading Tools',
      items: [
        { icon: Users, label: 'Communities', route: '/communities' },
        { icon: TrendingUp, label: 'Macro Hub', route: '/macro' },
        { icon: Calculator, label: 'Lot & Risk Calculator', route: '/calculator' },
        { icon: BarChart3, label: 'Performance Reports', route: '/reports' },
        { icon: Link2, label: 'MT4 / MT5 Broker', route: '/broker' },
      ],
    },
    {
      title: 'Preferences',
      items: [{ icon: Settings, label: 'Trading Preferences', route: '/onboarding' }],
    },
  ];

  return (
    <View style={st.root}>
      <AppHeader title="More" />
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile */}
        <View style={st.profileCard}>
          <View style={[st.avatar, { backgroundColor: colors.emeraldSoft }]}>
            <Text style={[st.avatarTxt, { color: colors.emerald }]}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.userName}>{displayName}</Text>
            <Text style={st.userEmail}>{email || (isSignedIn ? 'Authenticated' : 'Demo Mode')}</Text>
          </View>
          <View style={[st.creditBadge, { backgroundColor: colors.emeraldSoft }]}>
            <Text style={[st.creditTxt, { color: colors.emerald }]}>{credits} credits</Text>
          </View>
        </View>

        {menuSections.map((section) => (
          <View key={section.title} style={st.section}>
            <Text style={st.sectionTitle}>{section.title}</Text>
            {section.items.map(({ icon: Icon, label, route }) => (
              <TouchableOpacity key={label} style={st.menuRow} onPress={() => router.push(route as any)} activeOpacity={0.7}>
                <View style={[st.menuIcon, { backgroundColor: colors.surface }]}>
                  <Icon size={18} color={colors.emerald} />
                </View>
                <Text style={st.menuLabel}>{label}</Text>
                <ChevronRight size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {/* Appearance */}
        <View style={st.section}>
          <Text style={st.sectionTitle}>Appearance & Language</Text>
          <View style={st.menuRow}>
            <View style={[st.menuIcon, { backgroundColor: colors.primarySoft }]}>
              <Moon size={18} color={colors.primary} />
            </View>
            <Text style={[st.menuLabel, { flex: 1 }]}>Dark Mode</Text>
            <Switch value={isDark} onValueChange={toggleTheme} trackColor={{ false: colors.border, true: colors.emeraldSoft }} thumbColor={isDark ? colors.emerald : colors.textMuted} />
          </View>
          <TouchableOpacity style={st.menuRow} onPress={handleLang} activeOpacity={0.7}>
            <View style={[st.menuIcon, { backgroundColor: colors.primarySoft }]}>
              <Globe size={18} color={colors.primary} />
            </View>
            <Text style={[st.menuLabel, { flex: 1 }]}>Language</Text>
            <Text style={{ color: colors.emerald, fontWeight: '600' }}>
              {languages.find((l) => l.code === i18n.language)?.label ?? i18n.language}
            </Text>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Auth */}
        <View style={st.section}>
          {signOutError && <Text accessibilityRole="alert" style={st.signOutError}>{signOutError}</Text>}
          {isSignedIn ? (
            <TouchableOpacity
              accessibilityState={{ disabled: isSigningOut }}
              disabled={isSigningOut}
              style={[st.menuRow, isSigningOut && { opacity: 0.6 }]}
              onPress={handleSignOut}
              activeOpacity={0.7}
            >
              <View style={[st.menuIcon, { backgroundColor: colors.roseSoft }]}>
                <LogOut size={18} color={colors.rose} />
              </View>
              <Text style={[st.menuLabel, { color: colors.rose }]}>{isSigningOut ? 'Signing out…' : 'Sign Out'}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={st.menuRow} onPress={() => router.push('/sign-in')} activeOpacity={0.7}>
              <View style={[st.menuIcon, { backgroundColor: colors.emeraldSoft }]}>
                <LogIn size={18} color={colors.emerald} />
              </View>
              <Text style={[st.menuLabel, { color: colors.emerald }]}>Sign In</Text>
              <ChevronRight size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={st.version}>TradeConnect v1.0.0 · Expo SDK 58</Text>
      </ScrollView>
    </View>
  );
}
