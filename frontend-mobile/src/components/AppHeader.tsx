import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Bell, Bot, Globe, Moon, Plus, Sun } from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { languageOptions, setAppLanguage, SupportedLanguage } from '../lib/i18n';
import { AssetFilter, useWorkspaceStore } from '../store/useWorkspaceStore';
import { useAppTheme } from '../theme/ThemeContext';
import { Radii, Spacing } from '../theme/tokens';

const ASSET_FILTERS: AssetFilter[] = ['ALL', 'XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY'];

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showAssetFilter?: boolean;
  showAddTrade?: boolean;
}

export function AppHeader({
  title,
  subtitle,
  showAssetFilter = true,
  showAddTrade = false,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { t, i18n } = useTranslation();
  const { selectedAsset, setSelectedAsset } = useWorkspaceStore();
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const currentLang = languageOptions.find((l) => l.code === i18n.language) ?? languageOptions[0];

  const handleToggleTheme = () => {
    void Haptics.selectionAsync();
    toggleTheme();
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: Math.max(insets.top, 10),
          backgroundColor: colors.bgElevated,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <View style={[styles.brandBadge, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
            <Text style={[styles.brandText, { color: colors.primary }]}>TC</Text>
          </View>
          <View style={styles.titleCopy}>
            <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} style={[styles.subtitle, { color: colors.textMuted }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityLabel="TradeConnect AI Coach"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/ai-assistant');
            }}
            style={[styles.aiBtn, { backgroundColor: colors.primary }]}
          >
            <Bot color="#ffffff" size={16} />
          </Pressable>

          {showAddTrade && (
            <Pressable
              accessibilityLabel={t('trades.addTrade')}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/trade-form');
              }}
              style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Plus color={colors.emerald} size={17} />
            </Pressable>
          )}

          <Pressable
            accessibilityLabel="Changer la langue"
            onPress={() => setLangModalOpen(true)}
            style={[styles.langBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Globe color={colors.textMuted} size={13} />
            <Text style={[styles.langLabel, { color: colors.text }]}>{currentLang.short}</Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Changer le thème"
            onPress={handleToggleTheme}
            style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            {isDark ? <Sun color={colors.amber} size={16} /> : <Moon color={colors.primary} size={16} />}
          </Pressable>

          <Pressable
            accessibilityLabel="Notifications"
            onPress={() => setNotifOpen((prev) => !prev)}
            style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Bell color={colors.textMuted} size={16} />
            <View style={[styles.notifDot, { backgroundColor: colors.emerald, borderColor: colors.surface }]} />
          </Pressable>
        </View>
      </View>

      {notifOpen && (
        <View style={[styles.notifBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.notifTitle, { color: colors.text }]}>Notifications</Text>
          <Text style={[styles.notifBody, { color: colors.textMuted }]}>
            Vous êtes à jour. Aucune alerte critique sur vos sessions actives.
          </Text>
        </View>
      )}

      {showAssetFilter && (
        <ScrollView
          contentContainerStyle={styles.filterRow}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {ASSET_FILTERS.map((asset) => {
            const active = selectedAsset === asset;
            return (
              <Pressable
                key={asset}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setSelectedAsset(asset);
                }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surface,
                    borderColor: active ? colors.primaryBorder : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: active ? colors.primary : colors.textMuted },
                  ]}
                >
                  {asset === 'ALL' ? t('common.allAssets') : asset}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Modal animationType="fade" transparent visible={langModalOpen} onRequestClose={() => setLangModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setLangModalOpen(false)}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Langue / Language</Text>
            {languageOptions.map((opt) => {
              const selected = opt.code === i18n.language;
              return (
                <Pressable
                  key={opt.code}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    void setAppLanguage(opt.code as SupportedLanguage);
                    setLangModalOpen(false);
                  }}
                  style={[
                    styles.langOption,
                    {
                      backgroundColor: selected ? colors.primarySoft : colors.surfaceRaised,
                      borderColor: selected ? colors.primaryBorder : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.langOptionText, { color: colors.text }]}>{opt.label}</Text>
                  <Text style={[styles.langOptionCode, { color: selected ? colors.primary : colors.textSubtle }]}>
                    {opt.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  brandBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  titleCopy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  langBtn: {
    height: 32,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  langLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  notifDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
  },
  notifBanner: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  notifTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  notifBody: {
    fontSize: 11,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  langOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  langOptionCode: {
    fontSize: 12,
    fontWeight: '700',
  },
});
