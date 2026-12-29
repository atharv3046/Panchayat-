/**
 * Panchayat housing society theme tokens.
 * - Orange #EA580C for primary buttons and active highlights
 * - Dark navy #1E293B for feature cards
 * - Off-white #F8FAFC for page background
 * - Large text & touch targets for comfortable reading by older users
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    backgroundElement: '#EEF2F6',
    backgroundSelected: '#FFF1E8',
    textSecondary: '#475569',
    border: '#CBD5E1',
    primary: '#EA580C',
    primaryPressed: '#C2410C',
    primarySoft: '#FFF1E8',
    primaryText: '#FFFFFF',
    navyCard: '#1E293B',
    navyCardBorder: '#334155',
    navyCardText: '#F8FAFC',
    navyCardMuted: '#CBD5E1',
    navyCardSurface: 'rgba(255, 255, 255, 0.10)',
    danger: '#B91C1C',
    dangerSoft: '#FEE2E2',
    warning: '#B45309',
    warningSoft: '#FEF3C7',
    info: '#1D4ED8',
    infoSoft: '#DBEAFE',
    success: '#15803D',
    successSoft: '#DCFCE7',
  },
  dark: {
    text: '#F8FAFC',
    background: '#0B1120',
    surface: '#162032',
    backgroundElement: '#1E293B',
    backgroundSelected: '#3A2112',
    textSecondary: '#CBD5E1',
    border: '#334155',
    primary: '#F97316',
    primaryPressed: '#EA580C',
    primarySoft: '#3B1E0D',
    primaryText: '#FFFFFF',
    navyCard: '#1E293B',
    navyCardBorder: '#475569',
    navyCardText: '#F8FAFC',
    navyCardMuted: '#CBD5E1',
    navyCardSurface: 'rgba(255, 255, 255, 0.10)',
    danger: '#F87171',
    dangerSoft: '#3F1717',
    warning: '#FBBF24',
    warningSoft: '#3B2808',
    info: '#60A5FA',
    infoSoft: '#162B4D',
    success: '#4ADE80',
    successSoft: '#123320',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

/** Large readable sizes suited for older residents */
export const FontSize = {
  small: 14,
  body: 16,
  bodyLarge: 18,
  heading: 22,
  title: 28,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  full: 999,
} as const;

/** Minimum comfortable touch target height for older users */
export const TouchTarget = 52;

export const BottomTabInset = Platform.select({ ios: 90, android: 92, web: 96 }) ?? 92;
export const MaxContentWidth = 800;
