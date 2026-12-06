import { useQuery } from '@tanstack/react-query';

import { useToday } from '@/hooks/use-today';
import { getProgramPlan, getProgramStatus, getWeekOverview } from '@/services/program-service';

import { queryKeys } from './query-keys';

export function useProgramPlan() {
  return useQuery({ queryKey: queryKeys.program.plan, queryFn: getProgramPlan });
}

export function useProgramStatus() {
  const today = useToday();
  return useQuery({
    queryKey: queryKeys.program.status(today),
    queryFn: () => getProgramStatus(today),
  });
}

export function useWeekOverview(week: number) {
  const today = useToday();
  return useQuery({
    queryKey: queryKeys.program.week(week, today),
    queryFn: () => getWeekOverview(week, today),
  });
}
