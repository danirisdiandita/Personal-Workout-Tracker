import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import type { TextStyle } from 'react-native';

import type { PaletteId } from '@/constants/palette-id';
import type { Level } from '@/lib/contribution-grid';

/** DESIGNS.md: one accent for actions and done sets, gold for PRs. Contrast-checked against WCAG AA. */
export interface PaletteColors {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  gold: string;
  scrim: string;
}

export interface Palette {
  id: PaletteId;
  label: string;
  colors: PaletteColors;
  levels: Record<Level, string>;
  statusBar: 'light' | 'dark';
  navigation: Theme;
}

function makePalette({ base, ...palette }: Omit<Palette, 'navigation'> & { base: Theme }): Palette {
  const { colors } = palette;
  return {
    ...palette,
    navigation: {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.border,
      },
    },
  };
}

export const PALETTES: Record<PaletteId, Palette> = {
  forest: makePalette({
    id: 'forest',
    label: 'Forest',
    colors: {
      background: '#1B3328',
      surface: '#244236',
      surfaceRaised: '#2E5042',
      border: '#3D6252',
      text: '#F0F7F2',
      textSecondary: '#B6CDC0',
      textMuted: '#8EAA9B',
      accent: '#C6FF3D',
      onAccent: '#16291F',
      gold: '#FFC53D',
      scrim: '#0B1711B3',
    },
    levels: {
      0: '#2A473A',
      1: '#3F6B33',
      2: '#6A9B2A',
      3: '#9ECF2F',
      4: '#C6FF3D',
    },
    statusBar: 'light',
    base: DarkTheme,
  }),
  midnight: makePalette({
    id: 'midnight',
    label: 'Midnight',
    colors: {
      background: '#192A4A',
      surface: '#213659',
      surfaceRaised: '#2A4268',
      border: '#3A527C',
      text: '#F0F4FB',
      textSecondary: '#B3C0D8',
      textMuted: '#8C9BB8',
      accent: '#7DD8FF',
      onAccent: '#14223D',
      gold: '#FFC53D',
      scrim: '#0A1224B3',
    },
    levels: {
      0: '#273C61',
      1: '#265A8F',
      2: '#3580C4',
      3: '#56AEEC',
      4: '#7DD8FF',
    },
    statusBar: 'light',
    base: DarkTheme,
  }),
  daylight: makePalette({
    id: 'daylight',
    label: 'Daylight',
    colors: {
      background: '#ECE8DE',
      surface: '#F6F3EC',
      surfaceRaised: '#E2DDD1',
      border: '#D3CDBE',
      text: '#1E2227',
      textSecondary: '#4F555E',
      textMuted: '#6E737B',
      accent: '#33711A',
      onAccent: '#FFFFFF',
      gold: '#8A560C',
      scrim: '#1E222799',
    },
    levels: {
      0: '#DCD7CA',
      1: '#BEDC95',
      2: '#86C05E',
      3: '#4A942B',
      4: '#2B6614',
    },
    statusBar: 'dark',
    base: DefaultTheme,
  }),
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
