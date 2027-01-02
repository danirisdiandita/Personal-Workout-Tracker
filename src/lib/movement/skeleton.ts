/** Segment lengths in figure units for a ~84-unit-tall adult (standard anthropometric ratios). */
export const SKELETON = {
  torso: 24,
  neck: 9.5,
  headRadius: 5.5,
  upperArm: 15,
  forearm: 14.5,
  thigh: 21,
  shin: 20,
  foot: 9,
  shoulderWidth: 17,
  hipWidth: 9.5,
  /** Feet point at the viewer in front view, so they read shorter. */
  frontFootScale: 0.5,
} as const;

export const THICKNESS = {
  limb: 3.6,
  torso: 5.2,
  neck: 3,
  floor: 1.6,
  board: 3.4,
} as const;

export const FLOOR_Y = 92;
/** Centre line of a limb resting on the floor. */
export const GROUND = FLOOR_Y - THICKNESS.limb / 2;
