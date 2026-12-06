import { DEFAULT_PALETTE_ID, PALETTE_IDS, type PaletteId } from '@/constants/palette-id';
import { getDb } from '@/db/client';

const PALETTE_KEY = 'palette';

function parsePaletteId(value: string | undefined): PaletteId {
  return PALETTE_IDS.find((id) => id === value) ?? DEFAULT_PALETTE_ID;
}

export async function getPaletteId(): Promise<PaletteId> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    PALETTE_KEY
  );
  return parsePaletteId(row?.value);
}

export async function setPaletteId(id: PaletteId): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    PALETTE_KEY,
    id
  );
}
