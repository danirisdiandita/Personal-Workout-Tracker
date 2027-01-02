import type { SQLiteDatabase } from 'expo-sqlite';

import { EXTRA_EXERCISES } from './extras';
import { PLAN_EXERCISES, PROGRAM_DAYS } from './plan-seed';
import { WARMUP_EXERCISES } from './warmups';

/**
 * Append-only list of migrations. Index + 1 is the schema version stored in
 * `PRAGMA user_version`. Never edit a migration that has shipped; add a new one.
 */
const migrations: ((db: SQLiteDatabase) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(`
      CREATE TABLE exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
      );

      CREATE TABLE program_days (
        id INTEGER PRIMARY KEY,
        label TEXT NOT NULL,
        focus TEXT NOT NULL,
        weekday INTEGER NOT NULL UNIQUE CHECK (weekday BETWEEN 1 AND 7),
        position INTEGER NOT NULL UNIQUE
      );

      CREATE TABLE plan_exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        day_id INTEGER NOT NULL REFERENCES program_days(id),
        exercise_id INTEGER NOT NULL REFERENCES exercises(id),
        position INTEGER NOT NULL,
        target_sets INTEGER NOT NULL,
        rep_text TEXT NOT NULL,
        rep_min INTEGER NOT NULL,
        rep_max INTEGER NOT NULL,
        rep_unit TEXT NOT NULL CHECK (rep_unit IN ('reps', 'seconds')),
        per_side INTEGER NOT NULL CHECK (per_side IN (0, 1)),
        rest_seconds INTEGER NOT NULL,
        equipment TEXT NOT NULL,
        muscles TEXT NOT NULL,
        technique TEXT NOT NULL,
        UNIQUE (day_id, position)
      );

      CREATE TABLE app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        program_week INTEGER NOT NULL CHECK (program_week >= 1),
        day_id INTEGER NOT NULL REFERENCES program_days(id),
        date TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        UNIQUE (program_week, day_id)
      );

      CREATE TABLE exercise_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        plan_exercise_id INTEGER NOT NULL REFERENCES plan_exercises(id),
        weight_kg REAL,
        rir INTEGER,
        notes TEXT,
        completed_at INTEGER,
        UNIQUE (session_id, plan_exercise_id)
      );

      CREATE TABLE set_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        exercise_log_id INTEGER NOT NULL REFERENCES exercise_logs(id) ON DELETE CASCADE,
        set_index INTEGER NOT NULL CHECK (set_index >= 0),
        value INTEGER NOT NULL,
        done_at INTEGER,
        UNIQUE (exercise_log_id, set_index)
      );

      CREATE INDEX idx_sessions_date ON sessions(date);
      CREATE INDEX idx_exercise_logs_plan_exercise ON exercise_logs(plan_exercise_id);
      CREATE INDEX idx_plan_exercises_exercise ON plan_exercises(exercise_id);
    `);

    for (const day of PROGRAM_DAYS) {
      await db.runAsync(
        'INSERT INTO program_days (id, label, focus, weekday, position) VALUES (?, ?, ?, ?, ?)',
        day.position,
        day.label,
        day.focus,
        day.weekday,
        day.position
      );
    }
    for (const e of PLAN_EXERCISES) {
      await db.runAsync('INSERT OR IGNORE INTO exercises (name) VALUES (?)', e.name);
      await db.runAsync(
        `INSERT INTO plan_exercises (day_id, exercise_id, position, target_sets, rep_text, rep_min,
           rep_max, rep_unit, per_side, rest_seconds, equipment, muscles, technique)
         VALUES (?, (SELECT id FROM exercises WHERE name = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        e.dayPosition,
        e.name,
        e.position,
        e.targetSets,
        e.repText,
        e.repMin,
        e.repMax,
        e.repUnit,
        e.perSide ? 1 : 0,
        e.restSeconds,
        e.equipment,
        e.muscles,
        e.technique
      );
    }
  },

  async (db) => {
    await db.execAsync(`
      ALTER TABLE plan_exercises ADD COLUMN kind TEXT NOT NULL DEFAULT 'working'
        CHECK (kind IN ('warmup', 'working'));
      UPDATE plan_exercises SET position = -position;
    `);
    await db.runAsync('UPDATE plan_exercises SET position = -position + ?', WARMUP_EXERCISES.length);
    for (const [index, e] of WARMUP_EXERCISES.entries()) {
      await db.runAsync('INSERT OR IGNORE INTO exercises (name) VALUES (?)', e.name);
      await db.runAsync(
        `INSERT INTO plan_exercises (day_id, exercise_id, position, target_sets, rep_text, rep_min,
           rep_max, rep_unit, per_side, rest_seconds, equipment, muscles, technique, kind)
         SELECT d.id, (SELECT id FROM exercises WHERE name = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'warmup'
         FROM program_days d`,
        e.name,
        index + 1,
        e.targetSets,
        e.repText,
        e.repMin,
        e.repMax,
        e.repUnit,
        e.perSide ? 1 : 0,
        e.restSeconds,
        e.equipment,
        e.muscles,
        e.technique
      );
    }
  },

  async (db) => {
    // SQLite cannot alter a CHECK constraint, so rebuild the table keeping every id.
    await db.execAsync(`
      CREATE TABLE plan_exercises_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        day_id INTEGER NOT NULL REFERENCES program_days(id),
        exercise_id INTEGER NOT NULL REFERENCES exercises(id),
        position INTEGER NOT NULL,
        target_sets INTEGER NOT NULL,
        rep_text TEXT NOT NULL,
        rep_min INTEGER NOT NULL,
        rep_max INTEGER NOT NULL,
        rep_unit TEXT NOT NULL CHECK (rep_unit IN ('reps', 'seconds')),
        per_side INTEGER NOT NULL CHECK (per_side IN (0, 1)),
        rest_seconds INTEGER NOT NULL,
        equipment TEXT NOT NULL,
        muscles TEXT NOT NULL,
        technique TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'main' CHECK (kind IN ('warmup', 'main', 'extra')),
        UNIQUE (day_id, position)
      );

      INSERT INTO plan_exercises_new (id, day_id, exercise_id, position, target_sets, rep_text,
        rep_min, rep_max, rep_unit, per_side, rest_seconds, equipment, muscles, technique, kind)
      SELECT id, day_id, exercise_id, position, target_sets, rep_text,
        rep_min, rep_max, rep_unit, per_side, rest_seconds, equipment, muscles, technique,
        CASE kind WHEN 'working' THEN 'main' ELSE kind END
      FROM plan_exercises;

      DROP TABLE plan_exercises;
      ALTER TABLE plan_exercises_new RENAME TO plan_exercises;
      CREATE INDEX idx_plan_exercises_exercise ON plan_exercises(exercise_id);
    `);

    for (const e of EXTRA_EXERCISES) {
      await db.runAsync('INSERT OR IGNORE INTO exercises (name) VALUES (?)', e.name);
      await db.runAsync(
        `INSERT INTO plan_exercises (day_id, exercise_id, position, target_sets, rep_text, rep_min,
           rep_max, rep_unit, per_side, rest_seconds, equipment, muscles, technique, kind)
         SELECT d.id, (SELECT id FROM exercises WHERE name = ?),
           (SELECT MAX(position) FROM plan_exercises WHERE day_id = d.id) + 1,
           ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'extra'
         FROM program_days d WHERE d.position = ?`,
        e.name,
        e.targetSets,
        e.repText,
        e.repMin,
        e.repMax,
        e.repUnit,
        e.perSide ? 1 : 0,
        e.restSeconds,
        e.equipment,
        e.muscles,
        e.technique,
        e.dayPosition
      );
    }

    const violations = await db.getAllAsync('PRAGMA foreign_key_check');
    if (violations.length > 0) {
      throw new Error(`Migration 3 broke ${violations.length} foreign key reference(s)`);
    }
  },
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  if (current >= migrations.length) return;

  // Table rebuilds need foreign keys off, and the pragma is ignored inside a transaction.
  await db.execAsync('PRAGMA foreign_keys = OFF');
  try {
    for (let version = current; version < migrations.length; version++) {
      await db.withTransactionAsync(async () => {
        await migrations[version](db);
        await db.execAsync(`PRAGMA user_version = ${version + 1}`);
      });
    }
  } finally {
    await db.execAsync('PRAGMA foreign_keys = ON');
  }
}
