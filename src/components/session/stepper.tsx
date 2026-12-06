import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { IconButton } from '@/components/icon-button';
import { Spacing, TouchTarget } from '@/constants/theme';

export function Stepper({
  value,
  step,
  min = 0,
  unit,
  label,
  onChange,
}: {
  value: number | null;
  step: number;
  min?: number;
  unit: string;
  label: string;
  onChange: (next: number) => void;
}) {
  const base = value ?? min;
  return (
    <View style={styles.row}>
      <IconButton
        android="remove"
        ios="minus"
        label={`Decrease ${label}`}
        size={TouchTarget.large}
        disabled={value === null || base - step < min}
        onPress={() => onChange(base - step)}
      />
      <View style={styles.value}>
        <AppText variant="number" tone={value === null ? 'muted' : 'primary'}>
          {value ?? '–'}
        </AppText>
        <AppText variant="small" tone="muted">
          {unit}
        </AppText>
      </View>
      <IconButton
        android="add"
        ios="plus"
        label={`Increase ${label}`}
        size={TouchTarget.large}
        onPress={() => onChange(value === null ? Math.max(min, step) : base + step)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  value: { minWidth: 64, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: Spacing.one },
});
