import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { IconButton } from '@/components/icon-button';
import { AnimatedMovementFigure } from '@/components/movement/animated-movement-figure';
import { MovementFigure } from '@/components/movement/movement-figure';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { MOVEMENTS } from '@/lib/movement/movements';
import type { PlanExercise } from '@/types/models';

const THUMB = 88;
const LARGE = 280;

/** Still thumbnail of the exercise's movement that opens a larger looping demo with the technique tip. */
export function MovementDemo({ exercise, size = THUMB }: { exercise: PlanExercise; size?: number }) {
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  if (!MOVEMENTS[exercise.name]) return null;
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Show how to do ${exercise.name}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.thumb, pressed && styles.pressed]}>
        <MovementFigure name={exercise.name} size={size} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable accessibilityLabel="Close" style={styles.scrim} onPress={close}>
          <Pressable accessible={false} style={styles.sheet}>
            <View style={styles.header}>
              <AppText variant="heading" style={styles.title}>
                {exercise.name}
              </AppText>
              <IconButton android="close" ios="xmark" label="Close" onPress={close} />
            </View>
            <View style={styles.stage}>
              <AnimatedMovementFigure name={exercise.name} size={LARGE} />
            </View>
            <AppText variant="body" tone="secondary">
              {exercise.targetSets} × {exercise.repText}
            </AppText>
            <AppText variant="body">{exercise.technique}</AppText>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    thumb: {
      borderRadius: Radius.medium,
      overflow: 'hidden',
      backgroundColor: colors.surfaceRaised,
    },
    pressed: { opacity: 0.7 },
    scrim: {
      flex: 1,
      justifyContent: 'center',
      padding: Spacing.three,
      backgroundColor: colors.scrim,
    },
    sheet: {
      alignSelf: 'center',
      width: '100%',
      maxWidth: 400,
      padding: Spacing.three,
      gap: Spacing.two,
      borderRadius: Radius.large,
      backgroundColor: colors.surface,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    title: { flex: 1 },
    stage: {
      alignSelf: 'center',
      borderRadius: Radius.large,
      overflow: 'hidden',
      backgroundColor: colors.surfaceRaised,
    },
  });
