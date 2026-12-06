import type { ProgramDay, Weekday } from '@/types/models';

export function slotKey(week: number, dayId: number): string {
  return `${week}:${dayId}`;
}

/**
 * Consecutive planned training days, walking back in program order from the latest
 * training day up to today, whose session has at least one completed exercise.
 * Today's session doesn't break the streak while it is still unlogged.
 */
export function currentStreak(
  days: ProgramDay[],
  activeSlots: Set<string>,
  currentWeek: number,
  todayWeekday: Weekday
): number {
  const ordered = [...days].sort((a, b) => a.position - b.position);
  if (ordered.length === 0) return 0;

  let week = currentWeek;
  let index = ordered.findLastIndex((d) => d.weekday <= todayWeekday);
  if (index === -1) {
    week -= 1;
    index = ordered.length - 1;
  }
  const isToday = ordered[index]?.weekday === todayWeekday && week === currentWeek;
  if (isToday && !activeSlots.has(slotKey(week, ordered[index].id))) {
    index -= 1;
  }

  let streak = 0;
  while (week >= 1) {
    if (index < 0) {
      week -= 1;
      index = ordered.length - 1;
      continue;
    }
    if (!activeSlots.has(slotKey(week, ordered[index].id))) break;
    streak += 1;
    index -= 1;
  }
  return streak;
}
