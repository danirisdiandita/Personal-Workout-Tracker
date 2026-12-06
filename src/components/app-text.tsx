import { StyleSheet, Text, type TextProps } from 'react-native';

import { Colors, tabularNumbers } from '@/constants/theme';

const tones = {
  primary: Colors.text,
  secondary: Colors.textSecondary,
  muted: Colors.textMuted,
  accent: Colors.accent,
  gold: Colors.gold,
  onAccent: Colors.onAccent,
} as const;

export type AppTextProps = TextProps & {
  variant?: keyof typeof styles;
  tone?: keyof typeof tones;
};

export function AppText({ variant = 'body', tone = 'primary', style, ...rest }: AppTextProps) {
  return <Text style={[{ color: tones[tone] }, styles[variant], style]} {...rest} />;
}

const styles = StyleSheet.create({
  title: { fontSize: 30, lineHeight: 36, fontWeight: 800 },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: 700 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: 500 },
  small: { fontSize: 14, lineHeight: 20, fontWeight: 500 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase' },
  number: { fontSize: 28, lineHeight: 34, fontWeight: 800, ...tabularNumbers },
  bigNumber: { fontSize: 40, lineHeight: 46, fontWeight: 800, ...tabularNumbers },
});
