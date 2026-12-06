import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useToday } from '@/hooks/use-today';
import { getSessionDetail, logSet, updateExerciseLog } from '@/services/session-service';
import type {
  ExerciseLogChanges,
  LogSetInput,
  SessionDetail,
  SessionExercise,
  UpdateExerciseLogInput,
} from '@/types/models';

import { logDependentKeys, queryKeys } from './query-keys';

export function useSessionDetail(week: number, dayId: number) {
  return useQuery({
    queryKey: queryKeys.sessions.detail(week, dayId),
    queryFn: () => getSessionDetail(week, dayId),
  });
}

function withExercise(
  detail: SessionDetail,
  planExerciseId: number,
  update: (exercise: SessionExercise) => SessionExercise
): SessionDetail {
  return {
    ...detail,
    exercises: detail.exercises.map((e) => (e.plan.id === planExerciseId ? update(e) : e)),
  };
}

/** Mirrors the SQL in `logSet` so the ✓ responds before the write lands. */
function applyLogSet(detail: SessionDetail, input: LogSetInput, now: number): SessionDetail {
  return withExercise(detail, input.planExerciseId, (exercise) => {
    const existing = exercise.sets.find((s) => s.setIndex === input.setIndex);
    const doneAt = input.done ? (existing?.doneAt ?? now) : null;
    const sets = [
      ...exercise.sets.filter((s) => s.setIndex !== input.setIndex),
      { setIndex: input.setIndex, value: input.value, doneAt },
    ].sort((a, b) => a.setIndex - b.setIndex);
    const doneCount = sets.filter((s) => s.doneAt !== null).length;
    const completedAt =
      exercise.log.completedAt ?? (doneCount >= exercise.plan.targetSets ? now : null);
    return {
      ...exercise,
      sets,
      log: { ...exercise.log, weightKg: exercise.log.weightKg ?? input.weightKg, completedAt },
    };
  });
}

function applyLogChanges(
  detail: SessionDetail,
  planExerciseId: number,
  changes: ExerciseLogChanges,
  now: number
): SessionDetail {
  return withExercise(detail, planExerciseId, (exercise) => {
    const { completed, ...fields } = changes;
    const completedAt =
      completed === undefined ? exercise.log.completedAt : completed ? (exercise.log.completedAt ?? now) : null;
    return { ...exercise, log: { ...exercise.log, ...fields, completedAt } };
  });
}

function useOptimisticLogMutation<T extends LogSetInput | UpdateExerciseLogInput>(
  write: (input: T, today: string) => Promise<void>,
  apply: (detail: SessionDetail, input: T, now: number) => SessionDetail
) {
  const queryClient = useQueryClient();
  const today = useToday();
  return useMutation({
    mutationFn: (input: T) => write(input, today),
    onMutate: async (input) => {
      const key = queryKeys.sessions.detail(input.week, input.dayId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<SessionDetail | null>(key);
      if (previous) queryClient.setQueryData(key, apply(previous, input, Date.now()));
      return { key, previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(context.key, context.previous);
    },
    onSettled: () => {
      // A refetch while another tap is in flight would briefly revert that tap's optimistic state.
      if (queryClient.isMutating() > 1) return;
      return Promise.all(
        logDependentKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      );
    },
  });
}

/** Logs (or unchecks) one set; optimistic because it is the hot path mid-workout. */
export function useLogSet() {
  return useOptimisticLogMutation<LogSetInput>((input, today) => logSet(input, today), applyLogSet);
}

export function useUpdateExerciseLog() {
  return useOptimisticLogMutation<UpdateExerciseLogInput>(
    (input, today) => updateExerciseLog(input, today),
    (detail, input, now) => applyLogChanges(detail, input.planExerciseId, input.changes, now)
  );
}
