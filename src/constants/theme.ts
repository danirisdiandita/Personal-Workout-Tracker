import { DarkTheme, type Theme } from 'expo-router';
import type { TextStyle } from 'react-native';

import type { Level } from '@/lib/contribution-grid';

/** Dark-first brand palette (DESIGNS.md): one accent for actions and done sets, gold for PRs. */
export const Colors = {
  background: '#0F1115',
  surface: '#171A21',
  surfaceRaised: '#20242D',
  border: '#2A2F3A',
  text: '#F2F4F7',
  textSecondary: '#A1A9B8',
  textMuted: '#646C7B',
  accent: '#C6FF3D',
  onAccent: '#0F1115',
  gold: '#FFC53D',
} as const;

export const LevelColors: Record<Level, string> = {
  0: '#1C1F26',
  1: '#2E4A12',
  2: '#5A8C17',
  3: '#8FCB24',
  4: '#C6FF3D',
};

export const NavigationTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.accent,
    background: Colors.background,
    card: Colors.background,
    text: Colors.text,
    border: Colors.border,
  },
};

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = { small: 8, medium: 14, large: 20 } as const;

/** DESIGNS.md: never smaller than 48pt, larger for the set ✓ and steppers. */
export const TouchTarget = { min: 48, large: 56 } as const;

export const tabularNumbers: TextStyle = { fontVariant: ['tabular-nums'] };
