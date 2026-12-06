import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Radius, Spacing, TouchTarget, type Palette } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

export interface RestTimerState {
  endAt: number;
  totalSeconds: number;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Counts down to a fixed `endAt`, so re-renders and slow ticks never drift the clock. */
export function RestTimer({
  timer,
  onChange,
}: {
  timer: RestTimerState;
  onChange: (next: RestTimerState | null) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const id = setInterval(() => {
      const current = Date.now();
      if (current >= timer.endAt) {
        Vibration.vibrate([0, 400, 200, 400]);
        onChange(null);
      } else {
        setNow(current);
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer.endAt, onChange]);

  const remaining = (timer.endAt - now) / 1000;
  const progress = Math.min(1, Math.max(0, remaining / timer.totalSeconds));
  const adjust = (seconds: number) =>
    onChange({ endAt: Math.max(Date.now() + 1000, timer.endAt + seconds * 1000), totalSeconds: timer.totalSeconds });

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + Spacing.two }]}>
      <View style={styles.track}>
        <View style={[styles.fill, { flex: progress }]} />
        <View style={{ flex: 1 - progress }} />
      </View>
      <View style={styles.row}>
        <TimerButton label="−15" onPress={() => adjust(-15)} />
        <View style={styles.clock}>
          <AppText variant="caption" tone="muted">
            Rest
          </AppText>
          <AppText variant="bigNumber" tone="accent">
            {formatClock(remaining)}
          </AppText>
        </View>
        <TimerButton label="+15" onPress={() => adjust(15)} />
        <TimerButton label="Skip" onPress={() => onChange(null)} />
      </View>
    </View>
  );
}

function TimerButton({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <AppText variant="body">{label}</AppText>
    </Pressable>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    bar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.surface,
      borderTopLeftRadius: Radius.large,
      borderTopRightRadius: Radius.large,
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.two,
      gap: Spacing.two,
    },
    track: { height: 4, borderRadius: 2, flexDirection: 'row', overflow: 'hidden', backgroundColor: colors.surfaceRaised },
    fill: { backgroundColor: colors.accent },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
    clock: { flex: 1, alignItems: 'center' },
    button: {
      minWidth: 64,
      height: TouchTarget.large,
      paddingHorizontal: Spacing.two,
      borderRadius: Radius.medium,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRaised,
    },
    pressed: { opacity: 0.6 },
  });
