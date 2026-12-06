import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { PaletteId } from '@/constants/palette-id';
import { getPaletteId, setPaletteId } from '@/services/settings-service';

import { queryKeys } from './query-keys';

export function usePaletteId() {
  return useQuery({ queryKey: queryKeys.settings.palette, queryFn: getPaletteId });
}

export function useSetPaletteId() {
  const queryClient = useQueryClient();
  const key = queryKeys.settings.palette;
  return useMutation({
    mutationFn: setPaletteId,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<PaletteId>(key);
      queryClient.setQueryData(key, id);
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
  });
}
