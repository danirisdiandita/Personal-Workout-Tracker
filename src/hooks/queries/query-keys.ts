/** The only source of TanStack Query keys. Never write ad-hoc key arrays. */
export const queryKeys = {
  exercises: {
    all: ['exercises'] as const,
    detail: (id: number) => ['exercises', id] as const,
    previousSets: (exerciseId: number, excludeWorkoutId?: number) =>
      ['exercises', exerciseId, 'previous-sets', excludeWorkoutId ?? null] as const,
  },
  workouts: {
    all: ['workouts'] as const,
    active: ['workouts', 'active'] as const,
    detail: (id: number) => ['workouts', id] as const,
    sets: (workoutId: number) => ['workouts', workoutId, 'sets'] as const,
  },
};
