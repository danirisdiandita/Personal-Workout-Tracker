import type { SQLiteDatabase } from 'expo-sqlite';

import { getDb } from '@/db/client';
import type {
  IsoDate,
  LogSetInput,
  PreviousPerformance,
  SessionDetail,
  SessionRef,
  SetLog,
  UpdateExerciseLogInput,
} from '@/types/models';

import {
  PLAN_EXERCISE_COLUMNS,
  toPlanExercise,
  toProgramDay,
  type PlanExerciseRow,
} from './program-service';

interface ExerciseLogRow {
  plan_exercise_id: number;
  weight_kg: number | null;
  rir: number | null;
  notes: string | null;
  completed_at: number | null;
}

interface SetLogRow {
  plan_exercise_id: number;
  set_index: number;
  value: number;
  done_at: number | null;
}

interface PreviousRow {
  plan_exercise_id: number;
  weight_kg: number | null;
  value: number | null;
}

export async function getSessionDetail(week: number, dayId: number): Promise<SessionDetail | null> {
  const db = await getDb();
  const params = { $week: week, $dayId: dayId };
  const [dayRow, session, planRows, logRows, setRows, previousRows] = await Promise.all([
    db.getFirstAsync<Parameters<typeof toProgramDay>[0]>('SELECT * FROM program_days WHERE id = ?', dayId),
    db.getFirstAsync<{ date: string }>(
      'SELECT date FROM sessions WHERE program_week = $week AND day_id = $dayId',
      params
    ),
    db.getAllAsync<PlanExerciseRow>(
      `SELECT ${PLAN_EXERCISE_COLUMNS}
       FROM plan_exercises pe JOIN exercises e ON e.id = pe.exercise_id
       WHERE pe.day_id = ? ORDER BY pe.position`,
      dayId
    ),
    db.getAllAsync<ExerciseLogRow>(
      `SELECT el.plan_exercise_id, el.weight_kg, el.rir, el.notes, el.completed_at
       FROM exercise_logs el JOIN sessions s ON s.id = el.session_id
       WHERE s.program_week = $week AND s.day_id = $dayId`,
      params
    ),
    db.getAllAsync<SetLogRow>(
      `SELECT el.plan_exercise_id, sl.set_index, sl.value, sl.done_at
       FROM set_logs sl
       JOIN exercise_logs el ON el.id = sl.exercise_log_id
       JOIN sessions s ON s.id = el.session_id
       WHERE s.program_week = $week AND s.day_id = $dayId
       ORDER BY sl.set_index`,
      params
    ),
    db.getAllAsync<PreviousRow>(
      `WITH latest AS (
         SELECT cur.id AS plan_exercise_id, (
           SELECT el.id FROM exercise_logs el
           JOIN sessions s ON s.id = el.session_id
           JOIN plan_exercises pe ON pe.id = el.plan_exercise_id
           WHERE pe.exercise_id = cur.exercise_id
             AND NOT (s.program_week = $week AND s.day_id = $dayId)
           ORDER BY s.started_at DESC, el.id DESC
           LIMIT 1
         ) AS log_id
         FROM plan_exercises cur WHERE cur.day_id = $dayId
       )
       SELECT latest.plan_exercise_id, el.weight_kg, sl.value
       FROM latest
       JOIN exercise_logs el ON el.id = latest.log_id
       LEFT JOIN set_logs sl ON sl.exercise_log_id = el.id AND sl.done_at IS NOT NULL
       ORDER BY latest.plan_exercise_id, sl.set_index`,
      params
    ),
  ]);
  if (!dayRow) return null;

  const previous = new Map<number, PreviousPerformance>();
  for (const row of previousRows) {
    const entry = previous.get(row.plan_exercise_id) ?? { weightKg: row.weight_kg, values: [] };
    if (row.value !== null) entry.values.push(row.value);
    previous.set(row.plan_exercise_id, entry);
  }

  return {
    week,
    day: toProgramDay(dayRow),
    date: session?.date ?? null,
    exercises: planRows.map((planRow) => {
      const plan = toPlanExercise(planRow);
      const log = logRows.find((l) => l.plan_exercise_id === plan.id);
      const prev = previous.get(plan.id) ?? null;
      const sets: SetLog[] = setRows
        .filter((s) => s.plan_exercise_id === plan.id)
        .map((s) => ({ setIndex: s.set_index, value: s.value, doneAt: s.done_at }));
      return {
        plan,
        log: {
          weightKg: log?.weight_kg ?? null,
          rir: log?.rir ?? null,
          notes: log?.notes ?? null,
          completedAt: log?.completed_at ?? null,
        },
        sets,
        previous: prev,
        topOfRangeLastTime:
          prev !== null &&
          prev.values.length >= plan.targetSets &&
          prev.values.every((v) => v >= plan.repMax),
      };
    }),
  };
}

/**
 * Get-or-create the exercise log for (week, day, plan exercise), creating the session and
 * fixing `program_start` on the very first write. Safe to repeat.
 */
async function ensureExerciseLog(
  txn: SQLiteDatabase,
  { week, dayId }: SessionRef,
  planExerciseId: number,
  today: IsoDate,
  now: number
): Promise<number> {
  await txn.runAsync(
    `INSERT OR IGNORE INTO app_settings (key, value)
     VALUES ('program_start', date(?, 'weekday 0', '-6 days'))`,
    today
  );
  const session = await txn.getFirstAsync<{ id: number }>(
    `INSERT INTO sessions (program_week, day_id, date, started_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (program_week, day_id) DO UPDATE SET program_week = excluded.program_week
     RETURNING id`,
    week,
    dayId,
    today,
    now
  );
  const log = await txn.getFirstAsync<{ id: number }>(
    `INSERT INTO exercise_logs (session_id, plan_exercise_id) VALUES (?, ?)
     ON CONFLICT (session_id, plan_exercise_id) DO UPDATE SET session_id = excluded.session_id
     RETURNING id`,
    session!.id,
    planExerciseId
  );
  return log!.id;
}

export async function logSet(input: LogSetInput, today: IsoDate, now = Date.now()): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const logId = await ensureExerciseLog(txn, input, input.planExerciseId, today, now);
    await txn.runAsync(
      'UPDATE exercise_logs SET weight_kg = COALESCE(weight_kg, ?) WHERE id = ?',
      input.weightKg,
      logId
    );
    await txn.runAsync(
      `INSERT INTO set_logs (exercise_log_id, set_index, value, done_at) VALUES ($logId, $setIndex, $value, $doneAt)
       ON CONFLICT (exercise_log_id, set_index) DO UPDATE SET
         value = excluded.value,
         done_at = CASE WHEN excluded.done_at IS NULL THEN NULL ELSE COALESCE(set_logs.done_at, excluded.done_at) END`,
      { $logId: logId, $setIndex: input.setIndex, $value: input.value, $doneAt: input.done ? now : null }
    );
    await txn.runAsync(
      `UPDATE exercise_logs SET completed_at = $now
       WHERE id = $logId AND completed_at IS NULL
         AND (SELECT COUNT(*) FROM set_logs WHERE exercise_log_id = $logId AND done_at IS NOT NULL)
           >= (SELECT target_sets FROM plan_exercises WHERE id = exercise_logs.plan_exercise_id)`,
      { $logId: logId, $now: now }
    );
  });
}

export async function updateExerciseLog(
  { changes, ...input }: UpdateExerciseLogInput,
  today: IsoDate,
  now = Date.now()
): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const logId = await ensureExerciseLog(txn, input, input.planExerciseId, today, now);
    await txn.runAsync(
      `UPDATE exercise_logs SET
         weight_kg = CASE WHEN $setWeight THEN $weight ELSE weight_kg END,
         rir = CASE WHEN $setRir THEN $rir ELSE rir END,
         notes = CASE WHEN $setNotes THEN $notes ELSE notes END,
         completed_at = CASE $completed WHEN 1 THEN COALESCE(completed_at, $now) WHEN 0 THEN NULL ELSE completed_at END
       WHERE id = $logId`,
      {
        $logId: logId,
        $now: now,
        $setWeight: 'weightKg' in changes ? 1 : 0,
        $weight: changes.weightKg ?? null,
        $setRir: 'rir' in changes ? 1 : 0,
        $rir: changes.rir ?? null,
        $setNotes: 'notes' in changes ? 1 : 0,
        $notes: changes.notes ?? null,
        $completed: changes.completed === undefined ? null : changes.completed ? 1 : 0,
      }
    );
  });
}
