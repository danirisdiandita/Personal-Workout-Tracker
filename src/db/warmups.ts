import type { SeedPlanExercise } from './plan-seed';

/** Warm-up items that open every program day, in order. Inserted by migration 2. */
export const WARMUP_EXERCISES: Omit<SeedPlanExercise, 'dayPosition' | 'position'>[] = [
  {
    name: 'Brisk marching',
    equipment: 'Bodyweight',
    targetSets: 1,
    repText: '2–3 min',
    repMin: 120,
    repMax: 180,
    repUnit: 'seconds',
    perSide: false,
    restSeconds: 15,
    muscles: 'Full body',
    technique: 'March in place, lift knees, swing arms; build to a light sweat.',
  },
  {
    name: 'Arm circles',
    equipment: 'Bodyweight',
    targetSets: 2,
    repText: '20–30 sec',
    repMin: 20,
    repMax: 30,
    repUnit: 'seconds',
    perSide: false,
    restSeconds: 15,
    muscles: 'Shoulders',
    technique: 'Small to big circles; one set forward, one backward.',
  },
  {
    name: 'Bodyweight squat',
    equipment: 'Bodyweight',
    targetSets: 2,
    repText: '10–15',
    repMin: 10,
    repMax: 15,
    repUnit: 'reps',
    perSide: false,
    restSeconds: 15,
    muscles: 'Quads, glutes',
    technique: 'Easy pace, full comfortable depth. Then do a few light rehearsal reps of your first exercise.',
  },
];
