import { Platform } from 'react-native';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Clipboard } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Link2, Copy, RefreshCw, Shield } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { SectionCard } from '@/components/KpiCard';
import { useAuthStore } from '@/store/useAuthStore';
import { useAuth } from '@clerk/expo';

export default function BrokerScreen() {
  const { colors } = useAppTheme();
  const { user, rotateWebhookSecret } = useAuthStore();
  const { isSignedIn } = useAuth();

  const webhookUrl = `https://api.tradeconnect.app/api/webhook/${user?.id ?? 'your-user-id'}`;
  const hasSecret = user?.hasWebhookSecret ?? false;

  const copy = (val: string, label: string) => {
    Clipboard.setString(val);
    Alert.alert('Copied!', `${label} copied to clipboard`);
  };

  const handleRotate = async () => {
    if (!isSignedIn) { Alert.alert('Sign in required'); return; }
    Alert.alert('Rotate Secret', 'This will invalidate the current webhook secret. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Rotate', style: 'destructive', onPress: async () => {
          try {
            const newSecret = await rotateWebhookSecret();
            Alert.alert('Done', `New secret: ${newSecret.slice(0, 20)}…`);
          } catch (e: any) { Alert.alert('Error', e.message); }
        }
      },
    ]);
  };

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700' },
    scroll: { paddingBottom: 100 },
    banner: { margin: 12, padding: 12, backgroundColor: colors.amberSoft, borderRadius: 12, borderWidth: 1, borderColor: colors.amber },
    bannerTxt: { color: colors.amber, fontSize: 13 },
    desc: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginBottom: 14 },
    fieldLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
    codebox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderRadius: 12, padding: 12, marginBottom: 14, gap: 8, borderWidth: 1, borderColor: colors.border },
    codetext: { flex: 1, color: colors.emerald, fontFamily: 'monospace', fontSize: 13 },
    rotateBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, padding: 12, justifyContent: 'center' },
    step: { flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'flex-start' },
    stepNum: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  });

  return (
    <View style={st.root}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>MT4 / MT5 Broker</Text>
        <Link2 size={22} color={colors.emerald} />
      </View>
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        {!isSignedIn && (
          <View style={st.banner}>
            <Text style={st.bannerTxt}>⚠️ Sign in to get your personal webhook URL</Text>
          </View>
        )}

        <SectionCard title="Webhook Configuration">
          <Text style={st.desc}>Connect your MT4/MT5 Expert Advisor to automatically sync trades with TradeConnect.</Text>
          <Text style={st.fieldLabel}>Webhook URL</Text>
          <TouchableOpacity style={st.codebox} onPress={() => copy(webhookUrl, 'Webhook URL')}>
            <Text style={st.codetext} numberOfLines={2}>{webhookUrl}</Text>
            <Copy size={16} color={colors.textMuted} />
          </TouchableOpacity>
          <Text style={st.fieldLabel}>Webhook Secret Status</Text>
          <View style={[st.codebox, { marginBottom: 14 }]}>
            <Text style={[st.codetext, { color: hasSecret ? colors.emerald : colors.textMuted }]}>
              {hasSecret ? '✅ Secret configured' : '⚠️ No secret configured yet'}
            </Text>
          </View>
          <TouchableOpacity style={[st.rotateBtn, { borderColor: colors.emerald }]} onPress={handleRotate}>
            <RefreshCw size={16} color={colors.emerald} />
            <Text style={{ color: colors.emerald, fontWeight: '600' }}>{hasSecret ? 'Rotate Secret' : 'Generate Secret'}</Text>
          </TouchableOpacity>
        </SectionCard>

        <SectionCard title="Setup Instructions">
          {[
            'Download the TradeConnect EA from our website',
            'Open MT4/MT5 → Tools → Options → Expert Advisors',
            'Enable "Allow WebRequest for listed URLs"',
            'Add your webhook URL to the allowed list',
            'Attach the EA to any chart and enter your webhook secret',
            'All trades will now sync automatically to your journal',
          ].map((text, i) => (
            <View key={i} style={st.step}>
              <View style={[st.stepNum, { backgroundColor: colors.emeraldSoft }]}>
                <Text style={{ color: colors.emerald, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
              </View>
              <Text style={{ color: colors.text, flex: 1, fontSize: 14, lineHeight: 20 }}>{text}</Text>
            </View>
          ))}
        </SectionCard>

        <SectionCard title="Security">
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Shield size={20} color={colors.emerald} />
            <Text style={{ color: colors.textMuted, flex: 1, fontSize: 13, lineHeight: 20 }}>
              Your webhook secret authenticates requests from your MT4/MT5 terminal.
              Never share it publicly. Rotate it immediately if compromised.
            </Text>
          </View>
        </SectionCard>
      </ScrollView>
    </View>
  );
}
