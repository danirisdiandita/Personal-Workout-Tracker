export type FigureView = 'side' | 'front';

export interface Point {
  x: number;
  y: number;
}

/**
 * A limb is posed either by absolute segment angles or by reaching its end joint
 * (hand or ankle) to a point, solved with two-bone IK. `bend` picks which side of
 * the root→target line the middle joint lands on.
 */
export type ArmPose = { upper: number; lower: number } | { reach: Point; bend: 1 | -1 };
export type LegPose =
  | { thigh: number; shin: number; foot: number }
  | { reach: Point; bend: 1 | -1; foot: number };

/**
 * Figure box is 100×100, y grows downward, floor surface at y = 92.
 * Side view: the figure faces right. Torso 0 = upright, positive leans forward (right).
 * Limb angles are absolute, 0 = pointing straight down, positive rotates toward the right.
 * Front view: near = the figure's right side (screen left). Near-side angles and reach
 * x-offsets are mirrored about the hip, so positive always means "outward" and a
 * symmetric pose uses the same numbers on both sides.
 */
export interface Pose {
  hip: Point;
  torso: number;
  head: number;
  /** Projected torso and neck length as a fraction: below 1 for a torso tilted toward the viewer, above 1 for shrugged shoulders. */
  spine?: number;
  arms: { near: ArmPose; far: ArmPose };
  legs: { near: LegPose; far: LegPose };
}

export type DumbbellGrip = 'end' | 'across' | 'along';

export type Prop =
  | { kind: 'hands'; grip: DumbbellGrip }
  | { kind: 'single'; grip: DumbbellGrip }
  | { kind: 'goblet' }
  | { kind: 'board'; x: number; width: number }
  | { kind: 'floor' };

export interface Movement {
  view: FigureView;
  keyframes: Pose[];
  loop: 'pingpong' | 'cycle';
  cycleMs: number;
  props: Prop[];
  /** Keyframe shown when reduce motion is on. */
  still: number;
}

export type Layer = 'far' | 'body' | 'near' | 'prop' | 'ground';
export type ShapeKind = 'limb' | 'torso' | 'head' | 'prop';

/** A capsule from `from` to `to`; a zero-length capsule is a circle of diameter `thickness`. */
export interface Segment {
  from: Point;
  to: Point;
  thickness: number;
  layer: Layer;
  kind: ShapeKind;
}
