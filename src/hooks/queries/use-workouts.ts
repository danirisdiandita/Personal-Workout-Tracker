import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addWorkoutSet,
  deleteWorkout,
  deleteWorkoutSet,
  finishWorkout,
  getActiveWorkout,
  getPreviousSetsForExercise,
  getWorkout,
  listWorkouts,
  listWorkoutSets,
  setWorkoutSetCompleted,
  startWorkout,
  updateWorkoutSet,
} from '@/services/workout-service';
import type { NewWorkoutSet, WorkoutSet, WorkoutSetUpdate } from '@/types/models';

import { queryKeys } from './query-keys';

// --- Workouts ---------------------------------------------------------------

export function useWorkouts() {
  return useQuery({ queryKey: queryKeys.workouts.all, queryFn: listWorkouts });
}

export function useWorkout(id: number) {
  return useQuery({ queryKey: queryKeys.workouts.detail(id), queryFn: () => getWorkout(id) });
}

export function useActiveWorkout() {
  return useQuery({ queryKey: queryKeys.workouts.active, queryFn: getActiveWorkout });
}

export function useStartWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name?: string | null) => startWorkout(name ?? null),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all }),
  });
}

export function useFinishWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => finishWorkout(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      // Finishing changes which sets count as "previous" for prefill.
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.all });
    },
  });
}

export function useDeleteWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteWorkout(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.all });
    },
  });
}

// --- Sets -------------------------------------------------------------------

export function useWorkoutSets(workoutId: number) {
  return useQuery({
    queryKey: queryKeys.workouts.sets(workoutId),
    queryFn: () => listWorkoutSets(workoutId),
  });
}

/** Last finished session's sets for an exercise — the prefill values for progressive overload. */
export function usePreviousSets(exerciseId: number, excludeWorkoutId?: number) {
  return useQuery({
    queryKey: queryKeys.exercises.previousSets(exerciseId, excludeWorkoutId),
    queryFn: () => getPreviousSetsForExercise(exerciseId, excludeWorkoutId),
  });
}

export function useAddWorkoutSet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewWorkoutSet) => addWorkoutSet(input),
    onSuccess: (set) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.sets(set.workoutId) }),
  });
}

export function useUpdateWorkoutSet(workoutId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: number; changes: WorkoutSetUpdate }) =>
      updateWorkoutSet(id, changes),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.sets(workoutId) }),
  });
}

/** Optimistic: completing a set must feel instant mid-workout. */
export function useToggleSetCompleted(workoutId: number) {
  const queryClient = useQueryClient();
  const key = queryKeys.workouts.sets(workoutId);

  return useMutation({
    mutationFn: ({ id, completed }: { id: number; completed: boolean }) =>
      setWorkoutSetCompleted(id, completed),
    onMutate: async ({ id, completed }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<WorkoutSet[]>(key);
      queryClient.setQueryData<WorkoutSet[]>(key, (sets) =>
        sets?.map((s) => (s.id === id ? { ...s, completedAt: completed ? Date.now() : null } : s))
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useDeleteWorkoutSet(workoutId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteWorkoutSet(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.sets(workoutId) }),
  });
}
