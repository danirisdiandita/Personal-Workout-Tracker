import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, Vibration, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icon';
import { MovementDemo } from '@/components/movement/movement-demo';
import { Stepper } from '@/components/session/stepper';
import { WarmupTag } from '@/components/warmup-tag';
import { Radius, Spacing, TouchTarget, type Palette } from '@/constants/theme';
import { useLogSet, useUpdateExerciseLog } from '@/hooks/queries/use-session';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { usePalette } from '@/providers/palette-provider';
import type { RepUnit, SessionExercise, SessionRef } from '@/types/models';

const REP_UNIT: Record<RepUnit, { step: number; label: string }> = {
  reps: { step: 1, label: 'reps' },
  seconds: { step: 5, label: 'sec' },
};

const RIR_OPTIONS = [
  { value: 0, label: '0' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4+' },
];

export function ExerciseCard({
  exercise,
  session,
  onSetDone,
}: {
  exercise: SessionExercise;
  session: SessionRef;
  onSetDone: (restSeconds: number) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = usePalette();
  const { plan, log, sets, previous, topOfRangeLastTime } = exercise;
  const logSet = useLogSet();
  const updateLog = useUpdateExerciseLog();
  const [drafts, setDrafts] = useState<Record<number, number>>({});
  const [showTip, setShowTip] = useState(false);
  const [notesOpen, setNotesOpen] = useState(log.notes !== null);
  const unit = REP_UNIT[plan.repUnit];
  const completed = log.completedAt !== null;
  const warmup = plan.kind === 'warmup';
  const weight = log.weightKg ?? previous?.weightKg ?? null;
  const target = { ...session, planExerciseId: plan.id };

  const shownValue = (setIndex: number) =>
    sets.find((s) => s.setIndex === setIndex)?.value ??
    drafts[setIndex] ??
    previous?.values[setIndex] ??
    previous?.values.at(-1) ??
    plan.repMin;

  const changeValue = (setIndex: number, value: number) => {
    const logged = sets.find((s) => s.setIndex === setIndex);
    if (logged?.doneAt) {
      logSet.mutate({ ...target, setIndex, value, done: true, weightKg: null });
    } else {
      setDrafts((current) => ({ ...current, [setIndex]: value }));
    }
  };

  const toggleSet = (setIndex: number) => {
    const done = !sets.find((s) => s.setIndex === setIndex)?.doneAt;
    logSet.mutate({
      ...target,
      setIndex,
      value: shownValue(setIndex),
      done,
      weightKg: plan.tracksWeight ? weight : null,
    });
    if (done) {
      Vibration.vibrate(30);
      onSetDone(plan.restSeconds);
    }
  };

  return (
    <View style={[styles.card, warmup && styles.cardWarmup, completed && styles.cardCompleted]}>
      <View style={styles.titleRow}>
        <MovementDemo exercise={plan} />
        <View style={styles.titleText}>
          {warmup && <WarmupTag />}
          <AppText variant="heading">{plan.name}</AppText>
          <AppText variant="small" tone="secondary">
            {plan.targetSets} × {plan.repText} · rest {plan.restSeconds}s
          </AppText>
          <AppText variant="small" tone="muted">
            {plan.muscles}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: completed }}
          accessibilityLabel={`Mark ${plan.name} complete`}
          onPress={() => updateLog.mutate({ ...target, changes: { completed: !completed } })}
          style={[styles.completeToggle, completed && styles.completeToggleOn]}>
          <Icon
            android="check_circle"
            ios="checkmark.circle.fill"
            color={completed ? colors.onAccent : colors.textMuted}
          />
        </Pressable>
      </View>

      {topOfRangeLastTime && !warmup && !completed && (
        <View style={styles.hint}>
          <AppText variant="small" tone="gold">
            Top of range last time — go heavier
          </AppText>
        </View>
      )}

      <Pressable onPress={() => setShowTip((v) => !v)} hitSlop={8} style={styles.tipToggle}>
        <AppText variant="small" tone="secondary">
          Technique
        </AppText>
        <Icon
          android={showTip ? 'expand_less' : 'expand_more'}
          ios={showTip ? 'chevron.up' : 'chevron.down'}
          size={18}
          color={colors.textSecondary}
        />
      </Pressable>
      {showTip && (
        <AppText variant="small" tone="secondary" style={styles.tip}>
          {plan.technique}
        </AppText>
      )}

      {plan.tracksWeight && (
        <View style={styles.weightRow}>
          <AppText variant="caption" tone="muted">
            kg / hand
          </AppText>
          <Stepper
            value={weight}
            step={1}
            unit="kg"
            label="weight"
            onChange={(next) => updateLog.mutate({ ...target, changes: { weightKg: next } })}
          />
        </View>
      )}

      {Array.from({ length: plan.targetSets }, (_, setIndex) => {
        const done = Boolean(sets.find((s) => s.setIndex === setIndex)?.doneAt);
        return (
          <View key={setIndex} style={styles.setRow}>
            <AppText variant="heading" tone={done ? 'accent' : 'muted'} style={styles.setLabel}>
              {setIndex + 1}
            </AppText>
            <Stepper
              value={shownValue(setIndex)}
              step={unit.step}
              unit={unit.label}
              label={`set ${setIndex + 1} ${unit.label}`}
              onChange={(next) => changeValue(setIndex, next)}
            />
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={`Log set ${setIndex + 1}`}
              onPress={() => toggleSet(setIndex)}
              style={({ pressed }) => [styles.check, done && styles.checkDone, pressed && styles.pressed]}>
              <Icon android="check" ios="checkmark" size={30} color={done ? colors.onAccent : colors.text} />
            </Pressable>
          </View>
        );
      })}

      {!warmup && (
        <View style={styles.rir}>
          <AppText variant="caption" tone="muted">
            How many more reps could you do?
          </AppText>
          <View style={styles.rirRow}>
            {RIR_OPTIONS.map((option) => {
              const selected = log.rir === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Could do ${option.label} more reps`}
                  onPress={() =>
                    updateLog.mutate({ ...target, changes: { rir: selected ? null : option.value } })
                  }
                  style={[styles.chip, selected && styles.chipSelected]}>
                  <AppText variant="body" tone={selected ? 'onAccent' : 'secondary'}>
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {notesOpen ? (
        <TextInput
          defaultValue={log.notes ?? ''}
          placeholder="Notes"
          placeholderTextColor={colors.textMuted}
          multiline
          style={styles.notes}
          onEndEditing={(event) => {
            const notes = event.nativeEvent.text.trim() || null;
            if (notes !== log.notes) updateLog.mutate({ ...target, changes: { notes } });
          }}
        />
      ) : (
        <Pressable onPress={() => setNotesOpen(true)} hitSlop={8} style={styles.tipToggle}>
          <AppText variant="small" tone="secondary">
            Add note
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    card: {
      padding: Spacing.three,
      borderRadius: Radius.large,
      backgroundColor: colors.surface,
      gap: Spacing.two,
    },
    cardWarmup: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
    cardCompleted: { borderWidth: 2, borderColor: colors.accent },
    titleRow: { flexDirection: 'row', gap: Spacing.two },
    titleText: { flex: 1, gap: Spacing.half },
    completeToggle: {
      width: TouchTarget.min,
      height: TouchTarget.min,
      borderRadius: TouchTarget.min / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRaised,
    },
    completeToggleOn: { backgroundColor: colors.accent },
    hint: {
      alignSelf: 'flex-start',
      paddingHorizontal: Spacing.two,
      paddingVertical: Spacing.one,
      borderRadius: Radius.small,
      borderWidth: 1,
      borderColor: colors.gold,
    },
    tipToggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, minHeight: 32 },
    tip: { paddingLeft: Spacing.two, borderLeftWidth: 2, borderLeftColor: colors.border },
    weightRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    setRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    setLabel: { width: 24 },
    check: {
      width: 64,
      height: 64,
      borderRadius: Radius.medium,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRaised,
    },
    checkDone: { backgroundColor: colors.accent },
    pressed: { opacity: 0.7 },
    rir: { gap: Spacing.two },
    rirRow: { flexDirection: 'row', gap: Spacing.two },
    chip: {
      flex: 1,
      minWidth: TouchTarget.min,
      height: TouchTarget.min,
      paddingHorizontal: Spacing.two,
      borderRadius: TouchTarget.min / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRaised,
    },
    chipSelected: { backgroundColor: colors.accent },
    notes: {
      minHeight: TouchTarget.min,
      padding: Spacing.two,
      borderRadius: Radius.small,
      backgroundColor: colors.surfaceRaised,
      color: colors.text,
      fontSize: 16,
    },
  });
