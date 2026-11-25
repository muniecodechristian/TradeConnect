import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../theme/ThemeContext';
import { Radii } from '../theme/tokens';

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  subColor?: string;
  valueColor?: string;
  icon: React.ReactNode;
  iconBg?: string;
  rightSlot?: React.ReactNode;
  progress?: number;
  progressColor?: string;
  width?: 'half' | 'full';
}

export function KpiCard({
  label,
  value,
  sub,
  subColor,
  valueColor,
  icon,
  iconBg,
  rightSlot,
  progress,
  progressColor,
  width = 'half',
}: KpiCardProps) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        width === 'full' ? styles.fullWidth : styles.halfWidth,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Text numberOfLines={1} style={[styles.label, { color: colors.textMuted }]}>
          {label}
        </Text>
        <View style={[styles.iconWrap, { backgroundColor: iconBg ?? colors.primarySoft }]}>
          {icon}
        </View>
      </View>

      <View style={styles.bodyRow}>
        <View style={styles.valueBlock}>
          <Text numberOfLines={1} style={[styles.value, { color: valueColor ?? colors.text }]}>
            {value}
          </Text>
          {sub ? (
            <Text numberOfLines={1} style={[styles.sub, { color: subColor ?? colors.emerald }]}>
              {sub}
            </Text>
          ) : null}
        </View>
        {rightSlot}
      </View>

      {typeof progress === 'number' && (
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, Math.max(0, progress))}%`,
                backgroundColor: progressColor ?? colors.primary,
              },
            ]}
          />
        </View>
      )}
    </View>
  );
}

export function SectionCard({
  title,
  subtitle,
  right,
  style,
  children,
}: {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
      {(title || right) && (
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            {title ? <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text> : null}
            {subtitle ? <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: 13,
    justifyContent: 'space-between',
    minHeight: 96,
  },
  halfWidth: {
    flexBasis: '48%',
    flexGrow: 1,
  },
  fullWidth: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  valueBlock: {
    flex: 1,
    minWidth: 0,
  },
  value: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  sub: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: 15,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionHeaderLeft: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
});
