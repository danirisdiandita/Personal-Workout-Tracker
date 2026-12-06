import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { createContext, use, useEffect, type PropsWithChildren } from 'react';

import { DEFAULT_PALETTE_ID } from '@/constants/palette-id';
import { PALETTES, type Palette } from '@/constants/theme';
import { usePaletteId } from '@/hooks/queries/use-settings';

const PaletteContext = createContext<Palette>(PALETTES[DEFAULT_PALETTE_ID]);

/** Holds rendering until the saved palette loads, so the first frame is already in the right theme. */
export function PaletteProvider({ children }: PropsWithChildren) {
  const { data, isPending } = usePaletteId();
  const palette = PALETTES[data ?? DEFAULT_PALETTE_ID];

  useEffect(() => {
    if (!isPending) SplashScreen.hideAsync();
  }, [isPending]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.colors.background);
  }, [palette]);

  if (isPending) return null;
  return <PaletteContext value={palette}>{children}</PaletteContext>;
}

export function usePalette(): Palette {
  return use(PaletteContext);
}
