import { useQuery } from '@tanstack/react-query';

import { useToday } from '@/hooks/use-today';
import { getProgressSummary } from '@/services/progress-service';

import { queryKeys } from './query-keys';

export function useProgressSummary() {
  const today = useToday();
  return useQuery({
    queryKey: queryKeys.progress.summary(today),
    queryFn: () => getProgressSummary(today),
  });
}
