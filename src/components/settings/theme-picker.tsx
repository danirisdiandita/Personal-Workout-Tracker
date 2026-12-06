import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icon';
import { PALETTE_IDS } from '@/constants/palette-id';
import { PALETTES, Radius, Spacing, TouchTarget, type Palette } from '@/constants/theme';
import { useSetPaletteId } from '@/hooks/queries/use-settings';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { usePalette } from '@/providers/palette-provider';

export function ThemePicker() {
  const styles = useThemedStyles(makeStyles);
  const active = usePalette();
  const setPaletteId = useSetPaletteId();

  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {PALETTE_IDS.map((id) => {
        const option = PALETTES[id];
        const selected = option.id === active.id;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${option.label} theme`}
            onPress={() => {
              if (!selected) setPaletteId.mutate(id);
            }}
            style={({ pressed }) => [styles.tile, selected && styles.tileSelected, pressed && styles.pressed]}>
            <SwatchPreview palette={option} />
            <AppText variant="small" tone={selected ? 'primary' : 'secondary'}>
              {option.label}
            </AppText>
            {selected && (
              <View style={styles.check}>
                <Icon android="check" ios="checkmark" size={14} color={active.colors.onAccent} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

function SwatchPreview({ palette: { colors, levels } }: { palette: Palette }) {
  return (
    <View style={[previewStyles.preview, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <View style={[previewStyles.chip, { backgroundColor: colors.surface }]} />
      <View style={[previewStyles.bar, { backgroundColor: colors.accent }]} />
      <View style={previewStyles.dots}>
        {([2, 3, 4] as const).map((level) => (
          <View key={level} style={[previewStyles.dot, { backgroundColor: levels[level] }]} />
        ))}
      </View>
    </View>
  );
}

const previewStyles = StyleSheet.create({
  preview: {
    alignSelf: 'stretch',
    height: 72,
    padding: Spacing.two,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.one,
    justifyContent: 'space-between',
  },
  chip: { height: 16, width: '70%', borderRadius: 4 },
  bar: { height: 6, width: '50%', borderRadius: 3 },
  dots: { flexDirection: 'row', gap: Spacing.one },
  dot: { width: 10, height: 10, borderRadius: 5 },
});

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: Spacing.two },
    tile: {
      flex: 1,
      minHeight: TouchTarget.min,
      padding: Spacing.two,
      borderRadius: Radius.medium,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      gap: Spacing.two,
    },
    tileSelected: { borderColor: colors.accent },
    pressed: { opacity: 0.7 },
    check: {
      position: 'absolute',
      top: Spacing.one,
      right: Spacing.one,
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
  });
