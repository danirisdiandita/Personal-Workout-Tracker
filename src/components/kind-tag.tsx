import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import type { PlanExerciseKind } from '@/types/models';

const LABEL: Record<PlanExerciseKind, string | null> = {
  warmup: 'Warm-up',
  main: null,
  extra: 'Extra',
};

export function KindTag({ kind }: { kind: PlanExerciseKind }) {
  const styles = useThemedStyles(makeStyles);
  const label = LABEL[kind];
  if (!label) return null;
  return (
    <View style={styles.tag}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    tag: {
      alignSelf: 'flex-start',
      paddingHorizontal: Spacing.two,
      paddingVertical: Spacing.half,
      borderRadius: Radius.small,
      borderWidth: 1,
      borderColor: colors.border,
    },
  });
