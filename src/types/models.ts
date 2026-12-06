export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'other';

export type SetType = 'warmup' | 'working' | 'drop' | 'failure';

export interface Exercise {
  id: number;
  name: string;
  equipment: Equipment;
  primaryMuscle: string;
  isCustom: boolean;
  defaultRestSeconds: number;
  createdAt: number;
}

export interface NewExercise {
  name: string;
  equipment: Equipment;
  primaryMuscle: string;
  defaultRestSeconds?: number;
}

export interface Workout {
  id: number;
  name: string | null;
  startedAt: number;
  finishedAt: number | null;
  notes: string | null;
}

export interface WorkoutSet {
  id: number;
  workoutId: number;
  exerciseId: number;
  position: number;
  setType: SetType;
  weightKg: number;
  reps: number;
  rpe: number | null;
  completedAt: number | null;
}

export interface NewWorkoutSet {
  workoutId: number;
  exerciseId: number;
  setType?: SetType;
  weightKg?: number;
  reps?: number;
  rpe?: number | null;
}

export type WorkoutSetUpdate = Partial<Pick<WorkoutSet, 'setType' | 'weightKg' | 'reps' | 'rpe'>>;
