import { FLOOR_Y, SKELETON, THICKNESS } from './skeleton';
import type { ArmPose, FigureView, LegPose, Layer, Movement, Point, Pose, Segment, ShapeKind } from './types';

const RAD = Math.PI / 180;
const HOLD = 0.14;

function seg(from: Point, to: Point, thickness: number, layer: Layer, kind: ShapeKind): Segment {
  'worklet';
  return { from, to, thickness, layer, kind };
}

function down(origin: Point, angle: number, length: number): Point {
  'worklet';
  return { x: origin.x + Math.sin(angle * RAD) * length, y: origin.y + Math.cos(angle * RAD) * length };
}

function twoBone(
  root: Point,
  limb: ArmPose | LegPose,
  first: number,
  second: number,
  side: number,
  pivotX: number
): [Point, Point] {
  'worklet';
  if ('reach' in limb) {
    const tx = side < 0 ? 2 * pivotX - limb.reach.x : limb.reach.x;
    const dx = tx - root.x;
    const dy = limb.reach.y - root.y;
    const raw = Math.hypot(dx, dy);
    const d = Math.min(Math.max(raw, Math.abs(first - second) + 0.001), first + second - 0.001);
    const base = Math.atan2(dy, dx);
    const cosA = (first * first + d * d - second * second) / (2 * first * d);
    const a = base + limb.bend * side * Math.acos(Math.min(1, Math.max(-1, cosA)));
    const mid = { x: root.x + Math.cos(a) * first, y: root.y + Math.sin(a) * first };
    const end = { x: root.x + (Math.cos(base) * d), y: root.y + (Math.sin(base) * d) };
    return [mid, end];
  }
  const upper = 'upper' in limb ? limb.upper : limb.thigh;
  const lower = 'upper' in limb ? limb.lower : limb.shin;
  const mid = down(root, upper * side, first);
  return [mid, down(mid, lower * side, second)];
}

function dumbbell(out: Segment[], center: Point, dirX: number, dirY: number) {
  'worklet';
  const half = 4.2;
  const plate = 2.8;
  const a = { x: center.x - dirX * half, y: center.y - dirY * half };
  const b = { x: center.x + dirX * half, y: center.y + dirY * half };
  out.push(seg(a, b, 2, 'prop', 'prop'));
  for (const end of [a, b]) {
    out.push(
      seg(
        { x: end.x - dirY * plate, y: end.y + dirX * plate },
        { x: end.x + dirY * plate, y: end.y - dirX * plate },
        3.4,
        'prop',
        'prop'
      )
    );
  }
}

function handDumbbell(out: Segment[], elbow: Point, hand: Point, grip: 'end' | 'across' | 'along') {
  'worklet';
  if (grip === 'end') {
    out.push(seg(hand, hand, 7.5, 'prop', 'prop'));
    return;
  }
  const len = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
  const fx = (hand.x - elbow.x) / len;
  const fy = (hand.y - elbow.y) / len;
  if (grip === 'along') dumbbell(out, { x: hand.x + fx * 3, y: hand.y + fy * 3 }, fx, fy);
  else dumbbell(out, hand, -fy, fx);
}

/**
 * Forward kinematics. The output order and length depend only on the view and props,
 * so a renderer can bind one view per index.
 */
export function solvePose(pose: Pose, view: FigureView, props: Movement['props']): Segment[] {
  'worklet';
  const S = SKELETON;
  const front = view === 'front';
  const out: Segment[] = [];
  const t = pose.torso * RAD;
  const ux = Math.sin(t);
  const uy = -Math.cos(t);
  const px = Math.cos(t);
  const py = Math.sin(t);
  const hip = pose.hip;
  const spine = pose.spine ?? 1;
  const shoulder = { x: hip.x + ux * S.torso * spine, y: hip.y + uy * S.torso * spine };
  const hw = front ? S.hipWidth / 2 : 0;
  const sw = front ? S.shoulderWidth / 2 : 0;
  const limbLayerFar: Layer = front ? 'near' : 'far';
  const footLen = front ? S.foot * S.frontFootScale : S.foot;

  for (const prop of props) {
    if (prop.kind === 'floor') {
      out.push(seg({ x: -60, y: FLOOR_Y + THICKNESS.floor / 2 }, { x: 160, y: FLOOR_Y + THICKNESS.floor / 2 }, THICKNESS.floor, 'ground', 'prop'));
    } else if (prop.kind === 'board') {
      const r = THICKNESS.board / 2;
      out.push(seg({ x: prop.x - prop.width / 2 + r, y: FLOOR_Y - r }, { x: prop.x + prop.width / 2 - r, y: FLOOR_Y - r }, THICKNESS.board, 'prop', 'prop'));
    }
  }

  const hands: Point[] = [];
  const elbows: Point[] = [];
  const legs: Segment[][] = [];
  const arms: Segment[][] = [];
  for (const side of [1, -1]) {
    const near = side < 0;
    const sideSign = front ? side : 1;
    const layer: Layer = near ? 'near' : limbLayerFar;
    const hipJoint = { x: hip.x + px * hw * side, y: hip.y + py * hw * side };
    const leg = near ? pose.legs.near : pose.legs.far;
    const [knee, ankle] = twoBone(hipJoint, leg, S.thigh, S.shin, sideSign, hip.x);
    const toe = down(ankle, leg.foot * sideSign, footLen);
    legs.push([seg(hipJoint, knee, THICKNESS.limb, layer, 'limb'), seg(knee, ankle, THICKNESS.limb, layer, 'limb'), seg(ankle, toe, THICKNESS.limb, layer, 'limb')]);

    const shoulderJoint = { x: shoulder.x + px * sw * side, y: shoulder.y + py * sw * side };
    const arm = near ? pose.arms.near : pose.arms.far;
    const [elbow, hand] = twoBone(shoulderJoint, arm, S.upperArm, S.forearm, sideSign, hip.x);
    arms.push([seg(shoulderJoint, elbow, THICKNESS.limb, layer, 'limb'), seg(elbow, hand, THICKNESS.limb, layer, 'limb')]);
    hands.push(hand);
    elbows.push(elbow);
  }

  const dumbbells = (side: number) => {
    for (const prop of props) {
      if (prop.kind === 'hands' || (prop.kind === 'single' && side === 1)) {
        handDumbbell(out, elbows[side], hands[side], prop.grip);
      }
    }
  };

  out.push(...legs[0], ...arms[0]);
  dumbbells(0);

  const headDir = (pose.torso + pose.head) * RAD;
  const neck = S.neck * spine;
  const headCenter = { x: shoulder.x + Math.sin(headDir) * neck, y: shoulder.y - Math.cos(headDir) * neck };
  if (front) {
    out.push(seg({ x: hip.x - px * hw, y: hip.y - py * hw }, { x: hip.x + px * hw, y: hip.y + py * hw }, THICKNESS.limb, 'body', 'torso'));
    out.push(seg({ x: shoulder.x - px * sw, y: shoulder.y - py * sw }, { x: shoulder.x + px * sw, y: shoulder.y + py * sw }, THICKNESS.limb, 'body', 'torso'));
  }
  out.push(seg(hip, shoulder, THICKNESS.torso, 'body', 'torso'));
  out.push(seg(shoulder, headCenter, THICKNESS.neck, 'body', 'torso'));
  out.push(seg(headCenter, headCenter, S.headRadius * 2, 'body', 'head'));

  for (const prop of props) {
    if (prop.kind === 'goblet') {
      dumbbell(out, { x: (hands[0].x + hands[1].x) / 2, y: (hands[0].y + hands[1].y) / 2 }, 0, 1);
    }
  }

  out.push(...legs[1], ...arms[1]);
  dumbbells(1);
  return out;
}

function lerp(a: number, b: number, t: number): number {
  'worklet';
  return a + (b - a) * t;
}

function lerpPoint(a: Point, b: Point, t: number): Point {
  'worklet';
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function lerpArm(a: ArmPose, b: ArmPose, t: number): ArmPose {
  'worklet';
  if ('reach' in a && 'reach' in b) return { reach: lerpPoint(a.reach, b.reach, t), bend: a.bend };
  if ('upper' in a && 'upper' in b) return { upper: lerp(a.upper, b.upper, t), lower: lerp(a.lower, b.lower, t) };
  return t < 0.5 ? a : b;
}

function lerpLeg(a: LegPose, b: LegPose, t: number): LegPose {
  'worklet';
  const foot = lerp(a.foot, b.foot, t);
  if ('reach' in a && 'reach' in b) return { reach: lerpPoint(a.reach, b.reach, t), bend: a.bend, foot };
  if ('thigh' in a && 'thigh' in b) return { thigh: lerp(a.thigh, b.thigh, t), shin: lerp(a.shin, b.shin, t), foot };
  return t < 0.5 ? a : b;
}

/** Angles interpolate linearly in degrees, so authors pick the rotation direction by the numbers they write. */
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  'worklet';
  return {
    hip: lerpPoint(a.hip, b.hip, t),
    torso: lerp(a.torso, b.torso, t),
    head: lerp(a.head, b.head, t),
    spine: lerp(a.spine ?? 1, b.spine ?? 1, t),
    arms: { near: lerpArm(a.arms.near, b.arms.near, t), far: lerpArm(a.arms.far, b.arms.far, t) },
    legs: { near: lerpLeg(a.legs.near, b.legs.near, t), far: lerpLeg(a.legs.far, b.legs.far, t) },
  };
}

/** Each transition holds briefly at both keyframes, then eases sine in-out between them. */
export function samplePose(movement: Movement, phase: number): Pose {
  'worklet';
  const n = movement.keyframes.length;
  const steps = movement.loop === 'pingpong' ? 2 * (n - 1) : n;
  const p = (((phase % 1) + 1) % 1) * steps;
  const step = Math.floor(p);
  const local = p - step;
  const index = (k: number) => {
    'worklet';
    const m = k % steps;
    return movement.loop === 'pingpong' ? (m <= n - 1 ? m : steps - m) : m % n;
  };
  const u = Math.min(1, Math.max(0, (local - HOLD) / (1 - 2 * HOLD)));
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * u);
  return lerpPose(movement.keyframes[index(step)], movement.keyframes[index(step + 1)], eased);
}

export interface Frame {
  scale: number;
  dx: number;
  dy: number;
}

/** Fits every sampled phase of a movement, floor included, into the 100×100 box with padding. */
export function frameMovement(movement: Movement, padding = 5): Frame {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = FLOOR_Y + THICKNESS.floor;
  for (let i = 0; i < 48; i++) {
    for (const s of solvePose(samplePose(movement, i / 48), movement.view, movement.props)) {
      if (s.layer === 'ground') continue;
      const r = s.thickness / 2;
      minX = Math.min(minX, s.from.x - r, s.to.x - r);
      maxX = Math.max(maxX, s.from.x + r, s.to.x + r);
      minY = Math.min(minY, s.from.y - r, s.to.y - r);
      maxY = Math.max(maxY, s.from.y + r, s.to.y + r);
    }
  }
  const scale = Math.min(1.25, (100 - 2 * padding) / Math.max(maxX - minX, maxY - minY));
  return { scale, dx: 50 - ((minX + maxX) / 2) * scale, dy: 50 - ((minY + maxY) / 2) * scale };
}

/** The loop phase at which keyframe `index` is shown. */
export function keyframePhase(movement: Movement, index: number): number {
  const n = movement.keyframes.length;
  return movement.loop === 'pingpong' ? index / (2 * (n - 1)) : index / n;
}
