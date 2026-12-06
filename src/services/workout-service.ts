import { getDb } from '@/db/client';
import type {
  NewWorkoutSet,
  SetType,
  Workout,
  WorkoutSet,
  WorkoutSetUpdate,
} from '@/types/models';

interface WorkoutRow {
  id: number;
  name: string | null;
  started_at: number;
  finished_at: number | null;
  notes: string | null;
}

interface WorkoutSetRow {
  id: number;
  workout_id: number;
  exercise_id: number;
  position: number;
  set_type: string;
  weight_kg: number;
  reps: number;
  rpe: number | null;
  completed_at: number | null;
}

function toWorkout(row: WorkoutRow): Workout {
  return {
    id: row.id,
    name: row.name,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    notes: row.notes,
  };
}

function toWorkoutSet(row: WorkoutSetRow): WorkoutSet {
  return {
    id: row.id,
    workoutId: row.workout_id,
    exerciseId: row.exercise_id,
    position: row.position,
    setType: row.set_type as SetType,
    weightKg: row.weight_kg,
    reps: row.reps,
    rpe: row.rpe,
    completedAt: row.completed_at,
  };
}

// --- Workouts ---------------------------------------------------------------

export async function listWorkouts(): Promise<Workout[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE deleted_at IS NULL ORDER BY started_at DESC'
  );
  return rows.map(toWorkout);
}

export async function getWorkout(id: number): Promise<Workout | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE id = ? AND deleted_at IS NULL',
    id
  );
  return row ? toWorkout(row) : null;
}

/** The unfinished workout, if any — used to resume after the app is killed. */
export async function getActiveWorkout(): Promise<Workout | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<WorkoutRow>(
    `SELECT * FROM workouts
     WHERE finished_at IS NULL AND deleted_at IS NULL
     ORDER BY started_at DESC LIMIT 1`
  );
  return row ? toWorkout(row) : null;
}

export async function startWorkout(name: string | null = null): Promise<Workout> {
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO workouts (name, started_at) VALUES (?, ?)',
    name,
    Date.now()
  );
  const created = await getWorkout(result.lastInsertRowId);
  if (!created) throw new Error('Failed to start workout');
  return created;
}

export async function finishWorkout(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE workouts SET finished_at = ? WHERE id = ?', Date.now(), id);
}

export async function deleteWorkout(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE workouts SET deleted_at = ? WHERE id = ?', Date.now(), id);
}

// --- Sets -------------------------------------------------------------------

export async function listWorkoutSets(workoutId: number): Promise<WorkoutSet[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<WorkoutSetRow>(
    `SELECT * FROM workout_sets
     WHERE workout_id = ? AND deleted_at IS NULL
     ORDER BY position`,
    workoutId
  );
  return rows.map(toWorkoutSet);
}

/** Sets from the most recent *other* finished workout containing this exercise — used to prefill. */
export async function getPreviousSetsForExercise(
  exerciseId: number,
  excludeWorkoutId?: number
): Promise<WorkoutSet[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<WorkoutSetRow>(
    `SELECT s.* FROM workout_sets s
     WHERE s.exercise_id = $exerciseId AND s.deleted_at IS NULL AND s.workout_id = (
       SELECT w.id FROM workouts w
       JOIN workout_sets ws ON ws.workout_id = w.id
       WHERE ws.exercise_id = $exerciseId AND ws.deleted_at IS NULL
         AND w.deleted_at IS NULL AND w.finished_at IS NOT NULL
         AND w.id != $exclude
       ORDER BY w.started_at DESC LIMIT 1
     )
     ORDER BY s.position`,
    { $exerciseId: exerciseId, $exclude: excludeWorkoutId ?? -1 }
  );
  return rows.map(toWorkoutSet);
}

export async function addWorkoutSet(input: NewWorkoutSet): Promise<WorkoutSet> {
  const db = await getDb();
  const last = await db.getFirstAsync<{ max_position: number | null }>(
    'SELECT MAX(position) AS max_position FROM workout_sets WHERE workout_id = ?',
    input.workoutId
  );
  const result = await db.runAsync(
    `INSERT INTO workout_sets (workout_id, exercise_id, position, set_type, weight_kg, reps, rpe)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.workoutId,
    input.exerciseId,
    (last?.max_position ?? -1) + 1,
    input.setType ?? 'working',
    input.weightKg ?? 0,
    input.reps ?? 0,
    input.rpe ?? null
  );
  const row = await db.getFirstAsync<WorkoutSetRow>(
    'SELECT * FROM workout_sets WHERE id = ?',
    result.lastInsertRowId
  );
  if (!row) throw new Error('Failed to add set');
  return toWorkoutSet(row);
}

export async function updateWorkoutSet(id: number, changes: WorkoutSetUpdate): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE workout_sets SET
       set_type = COALESCE($setType, set_type),
       weight_kg = COALESCE($weightKg, weight_kg),
       reps = COALESCE($reps, reps),
       rpe = CASE WHEN $rpeSet = 1 THEN $rpe ELSE rpe END
     WHERE id = $id`,
    {
      $id: id,
      $setType: changes.setType ?? null,
      $weightKg: changes.weightKg ?? null,
      $reps: changes.reps ?? null,
      $rpeSet: 'rpe' in changes ? 1 : 0,
      $rpe: changes.rpe ?? null,
    }
  );
}

export async function setWorkoutSetCompleted(id: number, completed: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE workout_sets SET completed_at = ? WHERE id = ?',
    completed ? Date.now() : null,
    id
  );
}

export async function deleteWorkoutSet(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE workout_sets SET deleted_at = ? WHERE id = ?', Date.now(), id);
}
