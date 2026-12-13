import { Stack, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ExerciseCard } from '@/components/session/exercise-card';
import { RestTimer, type RestTimerState } from '@/components/session/rest-timer';
import { Spacing } from '@/constants/theme';
import { useSessionDetail } from '@/hooks/queries/use-session';
import type { SessionExercise } from '@/types/models';

function completedCount(exercises: SessionExercise[]): number {
  return exercises.filter((e) => e.log.completedAt !== null).length;
}

export default function SessionScreen() {
  const params = useLocalSearchParams<{ week: string; day: string }>();
  const week = Number(params.week);
  const dayId = Number(params.day);
  const { data: detail, isPending } = useSessionDetail(week, dayId);
  const [timer, setTimer] = useState<RestTimerState | null>(null);

  const exercises = detail?.exercises ?? [];
  const main = exercises.filter((e) => e.plan.kind === 'main');
  const extras = exercises.filter((e) => e.plan.kind === 'extra');
  const firstExtraId = extras[0]?.plan.id;
  const title = detail ? `${detail.day.focus} · Week ${week}` : '';

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, timer && styles.contentWithTimer]}>
        {detail && (
          <AppText variant="small" tone="secondary">
            {completedCount(main)} of {main.length} main exercises complete
          </AppText>
        )}
        {!isPending && !detail && <AppText tone="secondary">This day is not in the plan.</AppText>}
        {exercises.map((exercise) => (
          <Fragment key={exercise.plan.id}>
            {exercise.plan.id === firstExtraId && (
              <View style={styles.extrasHeader}>
                <View style={styles.extrasTitle}>
                  <AppText variant="heading">Extras · optional</AppText>
                  <AppText variant="small" tone="secondary">
                    {completedCount(extras)} of {extras.length} done
                  </AppText>
                </View>
                <AppText variant="small" tone="secondary">
                  Do these if you have time. They don&apos;t count toward finishing the day.
                </AppText>
              </View>
            )}
            <ExerciseCard
              exercise={exercise}
              session={{ week, dayId }}
              onSetDone={(restSeconds) =>
                setTimer({ endAt: Date.now() + restSeconds * 1000, totalSeconds: restSeconds })
              }
            />
          </Fragment>
        ))}
      </ScrollView>
      {timer && <RestTimer timer={timer} onChange={setTimer} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  contentWithTimer: { paddingBottom: 180 },
  extrasHeader: { gap: Spacing.one, paddingTop: Spacing.three },
  extrasTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
});
