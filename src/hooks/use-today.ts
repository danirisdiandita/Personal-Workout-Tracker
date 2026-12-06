import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localIsoDate } from '@/lib/dates';
import type { IsoDate } from '@/types/models';

/** Today's local date, refreshed when the app returns to the foreground (e.g. the next morning). */
export function useToday(): IsoDate {
  const [today, setToday] = useState(localIsoDate);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(localIsoDate());
    });
    return () => subscription.remove();
  }, []);
  return today;
}
