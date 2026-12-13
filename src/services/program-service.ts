import { getDb } from '@/db/client';
import { GUIDE, PROGRAM_WEEKS } from '@/db/plan-seed';
import { weekdayOf } from '@/lib/dates';
import { dayMuscles } from '@/lib/day-muscles';
import type {
  DayOverview,
  DayState,
  IsoDate,
  PlanExercise,
  PlanExerciseKind,
  ProgramDay,
  ProgramPlan,
  ProgramStatus,
  RepUnit,
  Weekday,
} from '@/types/models';

interface ProgramDayRow {
  id: number;
  label: string;
  focus: string;
  weekday: number;
  position: number;
}

export interface PlanExerciseRow {
  id: number;
  day_id: number;
  exercise_id: number;
  name: string;
  position: number;
  target_sets: number;
  rep_text: string;
  rep_min: number;
  rep_max: number;
  rep_unit: string;
  per_side: number;
  rest_seconds: number;
  equipment: string;
  muscles: string;
  technique: string;
  kind: string;
}

export const PLAN_EXERCISE_COLUMNS = `pe.id, pe.day_id, pe.exercise_id, e.name, pe.position, pe.target_sets,
  pe.rep_text, pe.rep_min, pe.rep_max, pe.rep_unit, pe.per_side, pe.rest_seconds,
  pe.equipment, pe.muscles, pe.technique, pe.kind`;

export function toProgramDay(row: ProgramDayRow): ProgramDay {
  return {
    id: row.id,
    label: row.label,
    focus: row.focus,
    weekday: row.weekday as Weekday,
    position: row.position,
  };
}

export function toPlanExercise(row: PlanExerciseRow): PlanExercise {
  return {
    id: row.id,
    dayId: row.day_id,
    exerciseId: row.exercise_id,
    name: row.name,
    position: row.position,
    targetSets: row.target_sets,
    repText: row.rep_text,
    repMin: row.rep_min,
    repMax: row.rep_max,
    repUnit: row.rep_unit as RepUnit,
    perSide: row.per_side === 1,
    restSeconds: row.rest_seconds,
    equipment: row.equipment,
    muscles: row.muscles,
    technique: row.technique,
    kind: row.kind as PlanExerciseKind,
    tracksWeight: /dumbbell/i.test(row.equipment),
  };
}

export async function listProgramDays(): Promise<ProgramDay[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ProgramDayRow>('SELECT * FROM program_days ORDER BY position');
  return rows.map(toProgramDay);
}

/** Expects exercises in plan order. */
function mainMuscles(exercises: PlanExercise[]): string[] {
  return dayMuscles(exercises.filter((e) => e.kind === 'main').map((e) => e.muscles));
}

export async function getProgramPlan(): Promise<ProgramPlan> {
  const db = await getDb();
  const days = await listProgramDays();
  const rows = await db.getAllAsync<PlanExerciseRow>(
    `SELECT ${PLAN_EXERCISE_COLUMNS}
     FROM plan_exercises pe JOIN exercises e ON e.id = pe.exercise_id
     ORDER BY pe.day_id, pe.position`
  );
  const exercises = rows.map(toPlanExercise);
  return {
    guide: GUIDE,
    weeks: PROGRAM_WEEKS,
    days: days.map((day) => {
      const dayExercises = exercises.filter((e) => e.dayId === day.id);
      return { day, muscles: mainMuscles(dayExercises), exercises: dayExercises };
    }),
  };
}

/** Program week = whole weeks from `program_start` (a Monday) to the Monday of `today`, plus one. */
export async function getProgramStatus(today: IsoDate): Promise<ProgramStatus> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ program_start: string | null; current_week: number }>(
    `SELECT start AS program_start,
       CASE WHEN start IS NULL THEN 1
         ELSE MAX(1, CAST((julianday(date($today, 'weekday 0', '-6 days')) - julianday(start)) / 7 AS INTEGER) + 1)
       END AS current_week
     FROM (SELECT (SELECT value FROM app_settings WHERE key = 'program_start') AS start)`,
    { $today: today }
  );
  return {
    programStart: row?.program_start ?? null,
    currentWeek: row?.current_week ?? 1,
    totalWeeks: PROGRAM_WEEKS,
  };
}

function dayState(completed: number, total: number, hasSession: boolean, isToday: boolean): DayState {
  if (total > 0 && completed >= total) return 'done';
  if (hasSession) return 'in-progress';
  if (isToday) return 'today';
  return 'not-started';
}

export async function getWeekOverview(week: number, today: IsoDate): Promise<DayOverview[]> {
  const db = await getDb();
  const [{ currentWeek }, mainRows, rows] = await Promise.all([
    getProgramStatus(today),
    db.getAllAsync<{ day_id: number; muscles: string }>(
      `SELECT day_id, muscles FROM plan_exercises WHERE kind = 'main' ORDER BY day_id, position`
    ),
    db.getAllAsync<ProgramDayRow & { total: number; completed: number; has_session: number }>(
      `SELECT d.*,
         (SELECT COUNT(*) FROM plan_exercises pe WHERE pe.day_id = d.id AND pe.kind = 'main') AS total,
         (SELECT COUNT(*) FROM exercise_logs el JOIN plan_exercises pe ON pe.id = el.plan_exercise_id
          WHERE el.session_id = s.id AND el.completed_at IS NOT NULL AND pe.kind = 'main') AS completed,
         s.id IS NOT NULL AS has_session
       FROM program_days d
       LEFT JOIN sessions s ON s.day_id = d.id AND s.program_week = $week
       ORDER BY d.position`,
      { $week: week }
    ),
  ]);
  const todayWeekday = weekdayOf(today);
  return rows.map((row) => {
    const isToday = week === currentWeek && row.weekday === todayWeekday;
    return {
      day: toProgramDay(row),
      muscles: dayMuscles(mainRows.filter((m) => m.day_id === row.id).map((m) => m.muscles)),
      completed: row.completed,
      total: row.total,
      state: dayState(row.completed, row.total, row.has_session === 1, isToday),
      isToday,
    };
  });
}
