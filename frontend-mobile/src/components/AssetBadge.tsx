import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const ASSET_STYLES: Record<string, { bg: string; border: string; text: string; short: string }> = {
  XAUUSD: { bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.36)', text: '#fbbf24', short: 'Au' },
  XAGUSD: { bg: 'rgba(148, 163, 184, 0.16)', border: 'rgba(148, 163, 184, 0.36)', text: '#cbd5e1', short: 'Ag' },
  EURUSD: { bg: 'rgba(59, 130, 246, 0.14)', border: 'rgba(59, 130, 246, 0.36)', text: '#60a5fa', short: '€$' },
  GBPUSD: { bg: 'rgba(244, 63, 94, 0.14)', border: 'rgba(244, 63, 94, 0.36)', text: '#fb7185', short: '£$' },
  USDJPY: { bg: 'rgba(6, 182, 212, 0.14)', border: 'rgba(6, 182, 212, 0.36)', text: '#22d3ee', short: '$¥' },
  BTCUSDT: { bg: 'rgba(245, 158, 11, 0.16)', border: 'rgba(245, 158, 11, 0.36)', text: '#f59e0b', short: '₿' },
  ETHUSDT: { bg: 'rgba(139, 92, 246, 0.16)', border: 'rgba(139, 92, 246, 0.36)', text: '#a78bfa', short: 'Ξ' },
};

export function AssetBadge({ symbol, size = 24 }: { symbol: string; size?: number }) {
  const upper = symbol.toUpperCase();
  const cfg = ASSET_STYLES[upper] ?? {
    bg: 'rgba(59, 130, 246, 0.14)',
    border: 'rgba(59, 130, 246, 0.3)',
    text: '#60a5fa',
    short: upper.slice(0, 2),
  };

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.32),
          backgroundColor: cfg.bg,
          borderColor: cfg.border,
        },
      ]}
    >
      <Text style={[styles.text, { color: cfg.text, fontSize: Math.max(9, Math.round(size * 0.38)) }]}>
        {cfg.short}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '800',
  },
});
