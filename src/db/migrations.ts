import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Append-only list of migrations. Index + 1 is the schema version stored in
 * `PRAGMA user_version`. Never edit a migration that has shipped; add a new one.
 */
const migrations: ((db: SQLiteDatabase) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(`
      CREATE TABLE exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        equipment TEXT NOT NULL,
        primary_muscle TEXT NOT NULL,
        is_custom INTEGER NOT NULL DEFAULT 0,
        default_rest_seconds INTEGER NOT NULL DEFAULT 90,
        created_at INTEGER NOT NULL,
        deleted_at INTEGER
      );

      CREATE TABLE workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        started_at INTEGER NOT NULL,
        finished_at INTEGER,
        notes TEXT,
        deleted_at INTEGER
      );

      CREATE TABLE workout_sets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
        exercise_id INTEGER NOT NULL REFERENCES exercises(id),
        position INTEGER NOT NULL,
        set_type TEXT NOT NULL DEFAULT 'working'
          CHECK (set_type IN ('warmup', 'working', 'drop', 'failure')),
        weight_kg REAL NOT NULL DEFAULT 0,
        reps INTEGER NOT NULL DEFAULT 0,
        rpe REAL,
        completed_at INTEGER,
        deleted_at INTEGER
      );

      CREATE INDEX idx_workout_sets_workout ON workout_sets(workout_id);
      CREATE INDEX idx_workout_sets_exercise ON workout_sets(exercise_id);
    `);

    const now = Date.now();
    const seed: [string, string, string, number][] = [
      ['Barbell Back Squat', 'barbell', 'quads', 180],
      ['Barbell Bench Press', 'barbell', 'chest', 180],
      ['Barbell Deadlift', 'barbell', 'hamstrings', 180],
      ['Overhead Press', 'barbell', 'shoulders', 150],
      ['Barbell Row', 'barbell', 'back', 150],
      ['Pull-up', 'bodyweight', 'back', 120],
      ['Dumbbell Incline Press', 'dumbbell', 'chest', 120],
      ['Romanian Deadlift', 'barbell', 'hamstrings', 150],
      ['Lat Pulldown', 'cable', 'back', 90],
      ['Leg Press', 'machine', 'quads', 120],
      ['Dumbbell Lateral Raise', 'dumbbell', 'shoulders', 60],
      ['Cable Triceps Pushdown', 'cable', 'triceps', 60],
      ['Dumbbell Biceps Curl', 'dumbbell', 'biceps', 60],
      ['Standing Calf Raise', 'machine', 'calves', 60],
    ];
    for (const [name, equipment, muscle, rest] of seed) {
      await db.runAsync(
        `INSERT INTO exercises (name, equipment, primary_muscle, default_rest_seconds, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        name,
        equipment,
        muscle,
        rest,
        now
      );
    }
  },
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (let version = current; version < migrations.length; version++) {
    await db.withTransactionAsync(async () => {
      await migrations[version](db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
