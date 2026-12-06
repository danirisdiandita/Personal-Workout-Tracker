import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createExercise,
  deleteExercise,
  getExercise,
  listExercises,
} from '@/services/exercise-service';
import type { NewExercise } from '@/types/models';

import { queryKeys } from './query-keys';

export function useExercises() {
  return useQuery({ queryKey: queryKeys.exercises.all, queryFn: listExercises });
}

export function useExercise(id: number) {
  return useQuery({
    queryKey: queryKeys.exercises.detail(id),
    queryFn: () => getExercise(id),
  });
}

export function useCreateExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewExercise) => createExercise(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.exercises.all }),
  });
}

export function useDeleteExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteExercise(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.exercises.all }),
  });
}
