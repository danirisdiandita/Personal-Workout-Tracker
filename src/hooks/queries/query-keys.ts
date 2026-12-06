import type { IsoDate } from '@/types/models';

/** The only source of TanStack Query keys. Never write ad-hoc key arrays. */
export const queryKeys = {
  program: {
    plan: ['program', 'plan'] as const,
    statusAll: ['program', 'status'] as const,
    status: (today: IsoDate) => ['program', 'status', today] as const,
    weekAll: ['program', 'week'] as const,
    week: (week: number, today: IsoDate) => ['program', 'week', week, today] as const,
  },
  sessions: {
    all: ['sessions'] as const,
    detail: (week: number, dayId: number) => ['sessions', week, dayId] as const,
  },
  progress: {
    all: ['progress'] as const,
    summary: (today: IsoDate) => ['progress', 'summary', today] as const,
  },
  settings: {
    palette: ['settings', 'palette'] as const,
  },
};

/** Everything a log write can change: the session, previous values in other sessions, and every rollup. */
export const logDependentKeys = [
  queryKeys.sessions.all,
  queryKeys.program.statusAll,
  queryKeys.program.weekAll,
  queryKeys.progress.all,
];
