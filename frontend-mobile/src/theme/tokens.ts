import { Platform } from 'react-native';

export type ThemeMode = 'dark' | 'light';

export interface ThemePalette {
  mode: ThemeMode;
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  tabBarBg: string;
  tabBarIndicator: string;
  border: string;
  borderStrong: string;
  text: string;
  textSoft: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primarySoft: string;
  primaryBorder: string;
  cyan: string;
  cyanSoft: string;
  emerald: string;
  emeraldSoft: string;
  rose: string;
  roseSoft: string;
  amber: string;
  amberSoft: string;
  violet: string;
  violetSoft: string;
  chartGrid: string;
  chartAxis: string;
  tooltipBg: string;
  tooltipBorder: string;
}

export const DarkPalette: ThemePalette = {
  mode: 'dark',
  bg: '#070b14',
  bgElevated: '#0a0f1d',
  surface: '#111827',
  surfaceRaised: '#0b101c',
  surfaceMuted: '#161f33',
  tabBarBg: '#090f1c',
  tabBarIndicator: '#172844',
  border: '#1e293b',
  borderStrong: '#334155',
  text: '#f1f5f9',
  textSoft: '#cbd5e1',
  textMuted: '#94a3b8',
  textSubtle: '#64748b',
  primary: '#3b82f6',
  primarySoft: 'rgba(59, 130, 246, 0.14)',
  primaryBorder: 'rgba(59, 130, 246, 0.35)',
  cyan: '#06b6d4',
  cyanSoft: 'rgba(6, 182, 212, 0.14)',
  emerald: '#10b981',
  emeraldSoft: 'rgba(16, 185, 129, 0.14)',
  rose: '#f43f5e',
  roseSoft: 'rgba(244, 63, 94, 0.14)',
  amber: '#f59e0b',
  amberSoft: 'rgba(245, 158, 11, 0.14)',
  violet: '#a855f7',
  violetSoft: 'rgba(168, 85, 247, 0.14)',
  chartGrid: 'rgba(148, 163, 184, 0.10)',
  chartAxis: '#64748b',
  tooltipBg: '#0f172a',
  tooltipBorder: '#334155',
};

export const LightPalette: ThemePalette = {
  mode: 'light',
  bg: '#f4f7fb',
  bgElevated: '#ffffff',
  surface: '#ffffff',
  surfaceRaised: '#f8fafc',
  surfaceMuted: '#eef2f7',
  tabBarBg: '#ffffff',
  tabBarIndicator: '#e2ecfb',
  border: '#e2e8f0',
  borderStrong: '#cbd5e1',
  text: '#0f172a',
  textSoft: '#334155',
  textMuted: '#475569',
  textSubtle: '#64748b',
  primary: '#2563eb',
  primarySoft: 'rgba(37, 99, 235, 0.10)',
  primaryBorder: 'rgba(37, 99, 235, 0.28)',
  cyan: '#0891b2',
  cyanSoft: 'rgba(8, 145, 178, 0.10)',
  emerald: '#059669',
  emeraldSoft: 'rgba(5, 150, 105, 0.10)',
  rose: '#e11d48',
  roseSoft: 'rgba(225, 29, 72, 0.10)',
  amber: '#d97706',
  amberSoft: 'rgba(217, 119, 6, 0.10)',
  violet: '#7c3aed',
  violetSoft: 'rgba(124, 58, 237, 0.10)',
  chartGrid: 'rgba(15, 23, 42, 0.08)',
  chartAxis: '#64748b',
  tooltipBg: '#ffffff',
  tooltipBorder: '#cbd5e1',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    mono: 'ui-monospace',
  },
  android: {
    sans: 'sans-serif',
    mono: 'monospace',
  },
  default: {
    sans: 'System',
    mono: 'monospace',
  },
});
