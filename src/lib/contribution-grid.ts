import { addDays, daysBetween, mondayOf, monthOf, weekdayOf } from '@/lib/dates';
import type { DailyProgress, IsoDate, Weekday } from '@/types/models';

export type Level = 0 | 1 | 2 | 3 | 4;

export interface GridCell {
  date: IsoDate;
  level: Level;
  isRest: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface GridColumn {
  monday: IsoDate;
  /** Month number (1-12) to label above this column, or null. */
  month: number | null;
  /** Monday-first, always 7 cells. */
  cells: GridCell[];
}

export interface GridInput {
  daily: DailyProgress[];
  programStart: IsoDate | null;
  today: IsoDate;
  restWeekdays: Weekday[];
  minWeeks: number;
}

export function levelFor(completed: number, planned: number): Level {
  if (completed <= 0 || planned <= 0) return 0;
  const ratio = completed / planned;
  if (ratio >= 1) return 4;
  if (ratio >= 0.67) return 3;
  if (ratio >= 0.34) return 2;
  return 1;
}

export function buildContributionGrid({
  daily,
  programStart,
  today,
  restWeekdays,
  minWeeks,
}: GridInput): GridColumn[] {
  const start = mondayOf(programStart ?? today);
  const weeksElapsed = Math.floor(daysBetween(start, mondayOf(today)) / 7);
  const columnCount = Math.max(minWeeks, weeksElapsed + 1);
  const byDate = new Map(daily.map((d) => [d.date, d]));
  const rest = new Set(restWeekdays);

  const columns: GridColumn[] = Array.from({ length: columnCount }, (_, column) => {
    const monday = addDays(start, column * 7);
    const cells = Array.from({ length: 7 }, (_, offset): GridCell => {
      const date = addDays(monday, offset);
      const progress = byDate.get(date);
      return {
        date,
        level: progress ? levelFor(progress.completed, progress.planned) : 0,
        isRest: rest.has(weekdayOf(date)),
        isToday: date === today,
        isFuture: date > today,
      };
    });
    return { monday, month: null, cells };
  });

  const startsMonth = (c: GridColumn) => c.cells.find((cell) => cell.date.endsWith('-01'));
  columns.forEach((column, i) => {
    const first = startsMonth(column);
    if (first) column.month = monthOf(first.date);
    else if (i === 0 && !columns.slice(1, 3).some(startsMonth)) column.month = monthOf(column.monday);
  });
  return columns;
}
