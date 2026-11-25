import { Platform } from 'react-native';
import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Settings, Check } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { SectionCard } from '@/components/KpiCard';

const MARKETS = ['Forex', 'Gold (XAUUSD)', 'Crypto', 'Indices', 'Stocks', 'Commodities'];
const STRATEGIES = ['SMC / ICT', 'Price Action', 'Breakout', 'Scalping', 'Swing Trading', 'News Trading'];
const SESSIONS = ['Asian Session', 'London Session', 'New York Session', 'Overlap'];
const EXPERIENCE = ['Beginner (< 1 year)', 'Intermediate (1-3 years)', 'Advanced (3-5 years)', 'Expert (5+ years)'];
const RISK_LEVELS = ['Conservative (0.5%)', 'Balanced (1%)', 'Aggressive (2%)', 'High Risk (3%+)'];

export default function OnboardingScreen() {
  const { colors } = useAppTheme();
  const [markets, setMarkets] = useState(['Forex', 'Gold (XAUUSD)']);
  const [strategies, setStrategies] = useState(['SMC / ICT']);
  const [sessions, setSessions] = useState(['London Session']);
  const [experience, setExperience] = useState('Intermediate (1-3 years)');
  const [riskLevel, setRiskLevel] = useState('Balanced (1%)');
  const [journalReminder, setJournalReminder] = useState(true);
  const [weeklyReport, setWeeklyReport] = useState(true);

  const toggle = (arr: string[], setArr: (v: string[]) => void, val: string) =>
    setArr(arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);

  const handleSave = () =>
    Alert.alert('Saved', 'Trading preferences saved!', [{ text: 'OK', onPress: () => router.back() }]);

  const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingTop: Platform.OS === 'ios' ? 60 : 20, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700' },
    scroll: { paddingBottom: 100 },
    radioRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
    radioDot: { width: 10, height: 10, borderRadius: 5 },
    switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
    saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, margin: 14, padding: 16, borderRadius: 16 },
    saveBtnTxt: { color: '#000', fontWeight: '900', fontSize: 16 },
  });

  return (
    <View style={st.root}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Trading Preferences</Text>
        <Settings size={22} color={colors.emerald} />
      </View>
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        <MultiSelectCard title="Markets Traded" items={MARKETS} selected={markets} onToggle={(v) => toggle(markets, setMarkets, v)} />
        <MultiSelectCard title="Strategies Used" items={STRATEGIES} selected={strategies} onToggle={(v) => toggle(strategies, setStrategies, v)} />
        <MultiSelectCard title="Trading Sessions" items={SESSIONS} selected={sessions} onToggle={(v) => toggle(sessions, setSessions, v)} />

        <SectionCard title="Experience Level">
          {EXPERIENCE.map((e) => (
            <TouchableOpacity key={e} style={st.radioRow} onPress={() => setExperience(e)}>
              <View style={[st.radio, { borderColor: experience === e ? colors.emerald : colors.border }]}>
                {experience === e && <View style={[st.radioDot, { backgroundColor: colors.emerald }]} />}
              </View>
              <Text style={{ color: experience === e ? colors.emerald : colors.text, fontSize: 14 }}>{e}</Text>
            </TouchableOpacity>
          ))}
        </SectionCard>

        <SectionCard title="Risk Appetite">
          {RISK_LEVELS.map((r) => (
            <TouchableOpacity key={r} style={st.radioRow} onPress={() => setRiskLevel(r)}>
              <View style={[st.radio, { borderColor: riskLevel === r ? colors.emerald : colors.border }]}>
                {riskLevel === r && <View style={[st.radioDot, { backgroundColor: colors.emerald }]} />}
              </View>
              <Text style={{ color: riskLevel === r ? colors.emerald : colors.text, fontSize: 14 }}>{r}</Text>
            </TouchableOpacity>
          ))}
        </SectionCard>

        <SectionCard title="Notifications">
          <View style={st.switchRow}>
            <Text style={{ color: colors.text, fontSize: 15 }}>Daily Journal Reminder</Text>
            <Switch value={journalReminder} onValueChange={setJournalReminder} trackColor={{ false: colors.border, true: colors.emeraldSoft }} thumbColor={journalReminder ? colors.emerald : colors.textMuted} />
          </View>
          <View style={st.switchRow}>
            <Text style={{ color: colors.text, fontSize: 15 }}>Weekly Performance Report</Text>
            <Switch value={weeklyReport} onValueChange={setWeeklyReport} trackColor={{ false: colors.border, true: colors.emeraldSoft }} thumbColor={weeklyReport ? colors.emerald : colors.textMuted} />
          </View>
        </SectionCard>

        <TouchableOpacity style={[st.saveBtn, { backgroundColor: colors.emerald }]} onPress={handleSave}>
          <Check size={20} color="#000" />
          <Text style={st.saveBtnTxt}>Save Preferences</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function MultiSelectCard({ title, items, selected, onToggle }: { title: string; items: string[]; selected: string[]; onToggle: (v: string) => void }) {
  const { colors } = useAppTheme();
  return (
    <SectionCard title={title}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {items.map((item) => {
          const active = selected.includes(item);
          return (
            <TouchableOpacity
              key={item}
              style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: active ? colors.emeraldSoft : colors.bg, borderWidth: 1, borderColor: active ? colors.emerald : colors.border }}
              onPress={() => onToggle(item)}
            >
              <Text style={{ color: active ? colors.emerald : colors.textMuted, fontWeight: active ? '700' : '400', fontSize: 13 }}>{item}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SectionCard>
  );
}
