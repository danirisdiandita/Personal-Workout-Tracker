/**
 * Merges per-exercise muscle lists such as "Chest, triceps" into one list for a day:
 * capitalised, deduplicated case-insensitively, in first-seen order.
 */
export function dayMuscles(muscleLists: string[]): string[] {
  const seen = new Map<string, string>();
  for (const list of muscleLists) {
    for (const raw of list.split(',')) {
      const muscle = raw.trim();
      const key = muscle.toLowerCase();
      if (muscle && !seen.has(key)) seen.set(key, muscle[0].toUpperCase() + muscle.slice(1));
    }
  }
  return [...seen.values()];
}
