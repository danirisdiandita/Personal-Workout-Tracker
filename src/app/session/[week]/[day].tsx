import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ExerciseCard } from '@/components/session/exercise-card';
import { RestTimer, type RestTimerState } from '@/components/session/rest-timer';
import { Spacing } from '@/constants/theme';
import { useSessionDetail } from '@/hooks/queries/use-session';

export default function SessionScreen() {
  const params = useLocalSearchParams<{ week: string; day: string }>();
  const week = Number(params.week);
  const dayId = Number(params.day);
  const { data: detail, isPending } = useSessionDetail(week, dayId);
  const [timer, setTimer] = useState<RestTimerState | null>(null);

  const working = detail?.exercises.filter((e) => e.plan.kind === 'working') ?? [];
  const done = working.filter((e) => e.log.completedAt !== null).length;
  const title = detail ? `${detail.day.focus} · Week ${week}` : '';

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, timer && styles.contentWithTimer]}>
        {detail && (
          <AppText variant="small" tone="secondary">
            {done} of {working.length} exercises complete
          </AppText>
        )}
        {!isPending && !detail && <AppText tone="secondary">This day is not in the plan.</AppText>}
        {detail?.exercises.map((exercise) => (
          <ExerciseCard
            key={exercise.plan.id}
            exercise={exercise}
            session={{ week, dayId }}
            onSetDone={(restSeconds) =>
              setTimer({ endAt: Date.now() + restSeconds * 1000, totalSeconds: restSeconds })
            }
          />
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
});
