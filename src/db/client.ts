import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrations';

const DATABASE_NAME = 'gym-tracker.db';

let dbPromise: Promise<SQLiteDatabase> | null = null;

async function init(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db);
  return db;
}

/** The only way to access the database: opened once, migrated before first use. */
export function getDb(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = init().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}
