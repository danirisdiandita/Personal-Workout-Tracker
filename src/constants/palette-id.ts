/** Kept free of React Native imports so the settings service stays testable without React. */
export const PALETTE_IDS = ['forest', 'midnight', 'daylight'] as const;

export type PaletteId = (typeof PALETTE_IDS)[number];

export const DEFAULT_PALETTE_ID: PaletteId = 'midnight';
