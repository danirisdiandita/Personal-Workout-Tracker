import { getDb } from '@/db/client';
import type { Equipment, Exercise, NewExercise } from '@/types/models';

interface ExerciseRow {
  id: number;
  name: string;
  equipment: string;
  primary_muscle: string;
  is_custom: number;
  default_rest_seconds: number;
  created_at: number;
}

function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    equipment: row.equipment as Equipment,
    primaryMuscle: row.primary_muscle,
    isCustom: row.is_custom === 1,
    defaultRestSeconds: row.default_rest_seconds,
    createdAt: row.created_at,
  };
}

export async function listExercises(): Promise<Exercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ExerciseRow>(
    'SELECT * FROM exercises WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE'
  );
  return rows.map(toExercise);
}

export async function getExercise(id: number): Promise<Exercise | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<ExerciseRow>(
    'SELECT * FROM exercises WHERE id = ? AND deleted_at IS NULL',
    id
  );
  return row ? toExercise(row) : null;
}

export async function createExercise(input: NewExercise): Promise<Exercise> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO exercises (name, equipment, primary_muscle, is_custom, default_rest_seconds, created_at)
     VALUES (?, ?, ?, 1, ?, ?)`,
    input.name.trim(),
    input.equipment,
    input.primaryMuscle,
    input.defaultRestSeconds ?? 90,
    Date.now()
  );
  const created = await getExercise(result.lastInsertRowId);
  if (!created) throw new Error('Failed to create exercise');
  return created;
}

export async function deleteExercise(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE exercises SET deleted_at = ? WHERE id = ?', Date.now(), id);
}
