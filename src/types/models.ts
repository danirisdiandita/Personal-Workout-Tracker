/** 1 = Monday … 7 = Sunday (ISO weekday). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Local calendar date, `YYYY-MM-DD`. */
export type IsoDate = string;

export type RepUnit = 'reps' | 'seconds';

/**
 * Only main exercises count toward finishing a day. Warm-ups and extras are logged like any
 * exercise; extras also count toward total sets.
 */
export type PlanExerciseKind = 'warmup' | 'main' | 'extra';

export interface ProgramDay {
  id: number;
  label: string;
  focus: string;
  weekday: Weekday;
  position: number;
}

export interface PlanExercise {
  id: number;
  dayId: number;
  exerciseId: number;
  name: string;
  position: number;
  targetSets: number;
  repText: string;
  repMin: number;
  repMax: number;
  repUnit: RepUnit;
  perSide: boolean;
  restSeconds: number;
  equipment: string;
  muscles: string;
  technique: string;
  kind: PlanExerciseKind;
  tracksWeight: boolean;
}

export interface Guide {
  title: string;
  subtitle: string;
  footerNote: string;
  restLabel: string;
  howTo: { title: string; body: string }[];
}

export interface ProgramPlan {
  guide: Guide;
  weeks: number;
  days: { day: ProgramDay; muscles: string[]; exercises: PlanExercise[] }[];
}

/** A logged set; `doneAt` is null when the set was unchecked after logging. */
export interface SetLog {
  setIndex: number;
  value: number;
  doneAt: number | null;
}

export interface ExerciseLog {
  weightKg: number | null;
  rir: number | null;
  notes: string | null;
  completedAt: number | null;
}

/** Done set values (in set order) and weight from the most recent other session of the same exercise. */
export interface PreviousPerformance {
  weightKg: number | null;
  values: number[];
}

export interface SessionExercise {
  plan: PlanExercise;
  log: ExerciseLog;
  sets: SetLog[];
  previous: PreviousPerformance | null;
  topOfRangeLastTime: boolean;
}

export interface SessionDetail {
  week: number;
  day: ProgramDay;
  exercises: SessionExercise[];
}

export type DayState = 'done' | 'in-progress' | 'today' | 'not-started';

export interface DayOverview {
  day: ProgramDay;
  /** Muscles the day's main exercises train, in plan order. */
  muscles: string[];
  completed: number;
  total: number;
  state: DayState;
  isToday: boolean;
}

export interface ProgramStatus {
  programStart: IsoDate | null;
  currentWeek: number;
  totalWeeks: number;
}

export interface DailyProgress {
  date: IsoDate;
  completed: number;
  planned: number;
}

export interface ProgressSummary {
  programStart: IsoDate | null;
  currentWeek: number;
  daily: DailyProgress[];
  completedEntries: number;
  plannedEntries: number;
  sessionsThisWeek: number;
  daysPerWeek: number;
  totalSets: number;
  streak: number;
  restWeekdays: Weekday[];
}

/** Identifies the session a write belongs to; the session row is created on first write. */
export interface SessionRef {
  week: number;
  dayId: number;
}

export interface LogSetInput extends SessionRef {
  planExerciseId: number;
  setIndex: number;
  value: number;
  done: boolean;
  /** Weight shown on screen; stored only if the exercise log has no weight yet. */
  weightKg: number | null;
}

export type ExerciseLogChanges = Partial<{
  weightKg: number | null;
  rir: number | null;
  notes: string | null;
  completed: boolean;
}>;

export interface UpdateExerciseLogInput extends SessionRef {
  planExerciseId: number;
  changes: ExerciseLogChanges;
}
