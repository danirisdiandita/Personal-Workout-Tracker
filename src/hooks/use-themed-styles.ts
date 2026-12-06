import { useMemo } from 'react';

import type { Palette } from '@/constants/theme';
import { usePalette } from '@/providers/palette-provider';

/** `factory` must be defined at module scope so the memo only recomputes when the palette changes. */
export function useThemedStyles<T>(factory: (palette: Palette) => T): T {
  const palette = usePalette();
  return useMemo(() => factory(palette), [factory, palette]);
}
