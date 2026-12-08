import { getDb } from '@/db/client';
import { PROGRAM_WEEKS } from '@/db/plan-seed';
import { weekdayOf } from '@/lib/dates';
import { currentStreak, slotKey } from '@/lib/streak';
import type { DailyProgress, IsoDate, ProgressSummary, Weekday } from '@/types/models';

import { getProgramStatus, listProgramDays } from './program-service';

const ALL_WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

export async function getProgressSummary(today: IsoDate): Promise<ProgressSummary> {
  const db = await getDb();
  const [status, days, daily, activeSlots, totals] = await Promise.all([
    getProgramStatus(today),
    listProgramDays(),
    db.getAllAsync<DailyProgress>(
      `SELECT s.date AS date,
         SUM((SELECT COUNT(*) FROM exercise_logs el JOIN plan_exercises pe ON pe.id = el.plan_exercise_id
              WHERE el.session_id = s.id AND el.completed_at IS NOT NULL AND pe.kind = 'working')) AS completed,
         SUM((SELECT COUNT(*) FROM plan_exercises pe WHERE pe.day_id = s.day_id AND pe.kind = 'working')) AS planned
       FROM sessions s
       GROUP BY s.date
       ORDER BY s.date`
    ),
    db.getAllAsync<{ program_week: number; day_id: number }>(
      `SELECT DISTINCT s.program_week, s.day_id
       FROM sessions s
       JOIN exercise_logs el ON el.session_id = s.id
       JOIN plan_exercises pe ON pe.id = el.plan_exercise_id
       WHERE el.completed_at IS NOT NULL AND pe.kind = 'working'`
    ),
    db.getFirstAsync<{ completed_entries: number; planned_per_week: number; total_sets: number }>(
      `SELECT
         (SELECT COUNT(*) FROM exercise_logs el
          JOIN sessions s ON s.id = el.session_id
          JOIN plan_exercises pe ON pe.id = el.plan_exercise_id
          WHERE el.completed_at IS NOT NULL AND s.program_week <= $weeks AND pe.kind = 'working') AS completed_entries,
         (SELECT COUNT(*) FROM plan_exercises WHERE kind = 'working') AS planned_per_week,
         (SELECT COUNT(*) FROM set_logs sl
          JOIN exercise_logs el ON el.id = sl.exercise_log_id
          JOIN plan_exercises pe ON pe.id = el.plan_exercise_id
          WHERE sl.done_at IS NOT NULL AND pe.kind = 'working') AS total_sets`,
      { $weeks: PROGRAM_WEEKS }
    ),
  ]);

  const active = new Set(activeSlots.map((s) => slotKey(s.program_week, s.day_id)));
  const trainingWeekdays = new Set(days.map((d) => d.weekday));
  return {
    programStart: status.programStart,
    currentWeek: status.currentWeek,
    daily: daily.map(({ date, completed, planned }) => ({ date, completed, planned })),
    completedEntries: totals?.completed_entries ?? 0,
    plannedEntries: (totals?.planned_per_week ?? 0) * PROGRAM_WEEKS,
    sessionsThisWeek: activeSlots.filter((s) => s.program_week === status.currentWeek).length,
    daysPerWeek: days.length,
    totalSets: totals?.total_sets ?? 0,
    streak: currentStreak(days, active, status.currentWeek, weekdayOf(today)),
    restWeekdays: ALL_WEEKDAYS.filter((w) => !trainingWeekdays.has(w)),
  };
}
