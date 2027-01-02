import { GROUND, SKELETON, THICKNESS, FLOOR_Y } from './skeleton';
import type { ArmPose, LegPose, Movement, Point, Pose, Prop } from './types';

const RAD = Math.PI / 180;
const LEG = SKELETON.thigh + SKELETON.shin;
const FLAT_FOOT = 80;
const ANKLE_Y = GROUND - SKELETON.foot * Math.cos(FLAT_FOOT * RAD);
const STAND_HIP_Y = ANKLE_Y - LEG;
/** Centre line of a torso lying on the floor. */
const LYING_Y = FLOOR_Y - THICKNESS.torso / 2;
const BOARD_TOP = FLOOR_Y - THICKNESS.board;

const FLOOR: Prop = { kind: 'floor' };

const arm = (upper: number, lower: number): ArmPose => ({ upper, lower });
const reach = (x: number, y: number, bend: 1 | -1 = 1): ArmPose => ({ reach: { x, y }, bend });
const leg = (thigh: number, shin: number, foot: number): LegPose => ({ thigh, shin, foot });
const plant = (x: number, y: number, foot: number, bend: 1 | -1 = -1): LegPose => ({ reach: { x, y }, bend, foot });

/** Authoring-time IK: arm angles that put the hand at an offset from the shoulder. */
function armTo(dx: number, dy: number, bend: 1 | -1): ArmPose {
  const a = SKELETON.upperArm;
  const b = SKELETON.forearm;
  const d = Math.min(Math.hypot(dx, dy), a + b - 0.01);
  const base = Math.atan2(dy, dx);
  const angle = base + bend * Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const elbow = { x: Math.cos(angle) * a, y: Math.sin(angle) * a };
  return { upper: Math.atan2(elbow.x, elbow.y) / RAD, lower: Math.atan2(dx - elbow.x, dy - elbow.y) / RAD };
}

/** Arm angles that hold the hands `forward` of the chest and `down` from the shoulder, in the torso's frame. */
function armAtChest(torso: number, forward: number, down: number): ArmPose {
  const t = torso * RAD;
  return armTo(forward * Math.cos(t) - down * Math.sin(t), forward * Math.sin(t) + down * Math.cos(t), 1);
}

function pose(p: Partial<Pose> & Pick<Pose, 'hip' | 'arms' | 'legs'>): Pose {
  return { torso: 0, head: 0, ...p };
}

/** Hip position that puts the shoulder at `shoulder` for a torso angle. */
function hipUnder(shoulder: Point, torso: number): Point {
  return { x: shoulder.x - Math.sin(torso * RAD) * SKELETON.torso, y: shoulder.y + Math.cos(torso * RAD) * SKELETON.torso };
}

/** Head angle (relative to torso) that rests a lying figure's head on the floor. */
function headOnFloor(torso: number, shoulderY: number): number {
  const centerY = FLOOR_Y - SKELETON.headRadius;
  const total = -Math.acos((shoulderY - centerY) / SKELETON.neck) / RAD;
  return (torso < 0 ? total : -total) - torso;
}

/**
 * A straight body pivoting on the toes, rising `rise` degrees above horizontal toward the right.
 * The ankle sits above the toe because the foot is tucked under, pointing at the floor.
 */
function plankBody(toeX: number, rise: number) {
  const foot = 15;
  const ankle = { x: toeX - Math.sin(foot * RAD) * SKELETON.foot, y: GROUND - Math.cos(foot * RAD) * SKELETON.foot };
  const dir = { x: Math.cos(rise * RAD), y: -Math.sin(rise * RAD) };
  const hip = { x: ankle.x + dir.x * LEG, y: ankle.y + dir.y * LEG };
  const shoulder = { x: hip.x + dir.x * SKELETON.torso, y: hip.y + dir.y * SKELETON.torso };
  const legPose = plant(ankle.x, ankle.y, foot);
  return { hip, shoulder, torso: 90 - rise, legs: { near: legPose, far: legPose } };
}

const standingLegs = (x = 50) => ({
  near: plant(x, ANKLE_Y, FLAT_FOOT),
  far: plant(x - 1.5, ANKLE_Y, FLAT_FOOT),
});

const frontLegs = { near: leg(3, 3, 70), far: leg(3, 3, 70) };
const FRONT_STAND_HIP = { x: 50, y: ANKLE_Y - LEG * Math.cos(3 * RAD) };

function pushUp(handOffset: number, elbowBend: 1 | -1): Movement {
  const toeX = 14;
  const top = plankBody(toeX, 21);
  const bottom = plankBody(toeX, 5);
  const handX = toeX + handOffset;
  const hands = { near: reach(handX, BOARD_TOP - 1.6, elbowBend), far: reach(handX - 1, BOARD_TOP - 1.6, elbowBend) };
  return {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2600,
    props: [FLOOR, { kind: 'board', x: handX, width: 16 }],
    still: 1,
    keyframes: [
      pose({ hip: top.hip, torso: top.torso, legs: top.legs, arms: hands }),
      pose({ hip: bottom.hip, torso: bottom.torso, legs: bottom.legs, arms: hands }),
    ],
  };
}

function floorPress(grip: 'end' | 'across'): Movement {
  const hip = { x: 60, y: LYING_Y };
  const head = headOnFloor(-90, LYING_Y);
  const legs = { near: plant(84, ANKLE_Y, FLAT_FOOT, -1), far: plant(82, ANKLE_Y, FLAT_FOOT, -1) };
  return {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2600,
    props: [FLOOR, { kind: 'hands', grip }],
    still: 0,
    keyframes: [
      pose({ hip, torso: -90, head, legs, arms: { near: arm(90, 180), far: arm(90, 180) } }),
      pose({ hip, torso: -90, head, legs, arms: { near: arm(180, 180), far: arm(180, 180) } }),
    ],
  };
}

function curl(grip: 'end' | 'across'): Movement {
  const hip = { x: 50, y: STAND_HIP_Y };
  return {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2400,
    props: [FLOOR, { kind: 'hands', grip }],
    still: 1,
    keyframes: [
      pose({ hip, legs: standingLegs(), arms: { near: arm(-4, 4), far: arm(-4, 4) } }),
      pose({ hip, legs: standingLegs(), arms: { near: arm(-2, 145), far: arm(-2, 145) } }),
    ],
  };
}

function gluteBridge(single: boolean, footX = 78): Movement {
  const shoulder = { x: 36, y: LYING_Y };
  const frame = (torso: number, raisedLeg: LegPose): Pose => {
    const planted = plant(footX, ANKLE_Y, FLAT_FOOT, -1);
    return pose({
      hip: hipUnder(shoulder, torso),
      torso,
      head: headOnFloor(torso, shoulder.y),
      legs: { near: single ? raisedLeg : planted, far: planted },
      arms: { near: arm(90, 90), far: arm(90, 90) },
    });
  };
  return {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2600,
    props: [FLOOR],
    still: 1,
    keyframes: [frame(-90, leg(125, 125, 215)), frame(-115, leg(115, 115, 205))],
  };
}

function splitStance(frontX: number, backX: number, hip: Point, torso = 4): Pose {
  return pose({
    hip,
    torso,
    legs: { near: plant(frontX, ANKLE_Y, FLAT_FOOT), far: plant(backX, GROUND - Math.cos(30 * RAD) * SKELETON.foot, 30) },
    arms: { near: arm(0, 0), far: arm(0, 0) },
  });
}

/** On hands and knees: knees under the hips, hands under the shoulders. The arms are longer than the thighs, so the back tilts up toward the head. */
function quadruped() {
  const hip = { x: 30, y: GROUND - SKELETON.thigh };
  const shoulderY = GROUND - SKELETON.upperArm - SKELETON.forearm + 0.8;
  const rise = Math.asin((hip.y - shoulderY) / SKELETON.torso) / RAD;
  const torso = 90 - rise;
  const shoulder = { x: hip.x + Math.sin(torso * RAD) * SKELETON.torso, y: hip.y - Math.cos(torso * RAD) * SKELETON.torso };
  const kneel = leg(0, -90, -100);
  const support = armTo(0, GROUND - shoulder.y, -1);
  return { hip, torso, head: -rise, kneel, support };
}

const gobletSquatBottom = (hipY: number) =>
  pose({ hip: { x: 36, y: hipY }, torso: 32, head: -12, legs: standingLegs(), arms: { near: armAtChest(32, 6, 8), far: armAtChest(32, 6, 8) } });

/** Front view, hands at the chest. Foot x values are screen positions; the near one is mirrored here because front-view reach targets mirror about the hip. */
function sideShift(hip: Point, nearFootX: number, farFootX: number, nearFoot: number, farFoot: number): Pose {
  return pose({
    hip,
    legs: { near: plant(2 * hip.x - nearFootX, ANKLE_Y, nearFoot, -1), far: plant(farFootX, ANKLE_Y, farFoot, -1) },
    arms: { near: arm(15, 225), far: arm(15, 225) },
  });
}

export const MOVEMENTS: Record<string, Movement> = {
  'Brisk marching': (() => {
    const hip = { x: 50, y: STAND_HIP_Y };
    const down = leg(0, 0, FLAT_FOOT);
    const lifted = leg(78, -4, 70);
    const forward = arm(40, 95);
    const back = arm(-30, -15);
    const frame = (nearUp: boolean | null) =>
      pose({
        hip,
        legs: { near: nearUp ? lifted : down, far: nearUp === false ? lifted : down },
        arms: nearUp === null ? { near: arm(0, 0), far: arm(0, 0) } : { near: nearUp ? back : forward, far: nearUp ? forward : back },
      });
    return { view: 'side', loop: 'cycle', cycleMs: 1600, props: [FLOOR], still: 1, keyframes: [frame(null), frame(true), frame(null), frame(false)] };
  })(),

  'Arm circles': (() => {
    const steps = 8;
    const keyframes = Array.from({ length: steps }, (_, i) => {
      const a = (i / steps) * 2 * Math.PI;
      const upper = 90 + 14 * Math.sin(a);
      const hand = arm(upper, upper + 12 + 12 * Math.cos(a));
      return pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: hand, far: hand } });
    });
    return { view: 'front', loop: 'cycle', cycleMs: 2400, props: [FLOOR], still: 0, keyframes };
  })(),

  'Bodyweight squat': {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2800,
    props: [FLOOR],
    still: 1,
    keyframes: [
      pose({ hip: { x: 49, y: STAND_HIP_Y + 0.5 }, torso: 2, legs: standingLegs(), arms: { near: arm(80, 85), far: arm(80, 85) } }),
      pose({ hip: { x: 36, y: 70 }, torso: 32, head: -12, legs: standingLegs(), arms: { near: arm(88, 90), far: arm(88, 90) } }),
    ],
  },

  'Push-ups on board': pushUp(62, -1),
  'Push-ups on board (variation)': pushUp(56, -1),

  'One-arm dumbbell row': (() => {
    const hip = { x: 42, y: STAND_HIP_Y + 4 };
    const base = { hip, torso: 68, head: -10, legs: { near: plant(30, ANKLE_Y, FLAT_FOOT), far: plant(58, ANKLE_Y, FLAT_FOOT) } };
    const support = reach(60, 62, -1);
    return {
      view: 'side',
      loop: 'pingpong',
      cycleMs: 2400,
      props: [FLOOR, { kind: 'single', grip: 'across' }],
      still: 1,
      keyframes: [
        pose({ ...base, arms: { near: arm(0, 0), far: support } }),
        pose({ ...base, arms: { near: arm(-86, -4), far: support } }),
      ],
    };
  })(),

  'Dumbbell floor press': floorPress('end'),
  'Dumbbell floor press (neutral grip)': floorPress('across'),

  'Dumbbell shoulder press': {
    view: 'front',
    loop: 'pingpong',
    cycleMs: 2600,
    props: [FLOOR, { kind: 'hands', grip: 'across' }],
    still: 0,
    keyframes: [
      pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(90, 180), far: arm(90, 180) } }),
      pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(165, 175), far: arm(165, 175) } }),
    ],
  },

  'Dumbbell biceps curl': curl('end'),
  'Dumbbell hammer curl': curl('across'),

  'Forearm plank': (() => {
    const frame = (rise: number) => {
      const body = plankBody(14, rise);
      const s = body.shoulder;
      return pose({ hip: body.hip, torso: body.torso, legs: body.legs, arms: { near: reach(s.x + SKELETON.forearm, GROUND, 1), far: reach(s.x + SKELETON.forearm - 1, GROUND, 1) } });
    };
    return { view: 'side', loop: 'pingpong', cycleMs: 3200, props: [FLOOR], still: 0, keyframes: [frame(5.6), frame(6.6)] };
  })(),

  'Goblet squat': {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2800,
    props: [FLOOR, { kind: 'goblet' }],
    still: 1,
    keyframes: [
      pose({ hip: { x: 49, y: STAND_HIP_Y + 0.5 }, torso: 2, legs: standingLegs(), arms: { near: armAtChest(2, 6, 8), far: armAtChest(2, 6, 8) } }),
      gobletSquatBottom(70),
    ],
  },

  'Dumbbell Romanian deadlift': {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 3000,
    props: [FLOOR, { kind: 'hands', grip: 'end' }],
    still: 1,
    keyframes: [
      pose({ hip: { x: 50, y: STAND_HIP_Y }, legs: standingLegs(), arms: { near: arm(0, 0), far: arm(0, 0) } }),
      pose({ hip: { x: 31, y: 54 }, torso: 75, head: -8, legs: standingLegs(), arms: { near: arm(0, 0), far: arm(0, 0) } }),
    ],
  },

  'Reverse lunge': {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 3000,
    props: [FLOOR, { kind: 'hands', grip: 'across' }],
    still: 2,
    keyframes: [
      pose({ hip: { x: 52, y: STAND_HIP_Y }, legs: { near: plant(52, ANKLE_Y, FLAT_FOOT), far: plant(51, ANKLE_Y, FLAT_FOOT) }, arms: { near: arm(0, 0), far: arm(0, 0) } }),
      pose({ hip: { x: 44, y: 56 }, torso: 4, legs: { near: plant(52, ANKLE_Y, FLAT_FOOT), far: plant(30, 78, 40) }, arms: { near: arm(0, 0), far: arm(0, 0) } }),
      splitStance(52, 11, { x: 33, y: 68 }, 6),
    ],
  },

  'Glute bridge': gluteBridge(false),
  'Single-leg glute bridge': gluteBridge(true),

  'Standing calf raise': (() => {
    const toe = { x: 50 + Math.sin(FLAT_FOOT * RAD) * SKELETON.foot, y: GROUND };
    const frame = (foot: number) => {
      const ankle = { x: toe.x - Math.sin(foot * RAD) * SKELETON.foot, y: toe.y - Math.cos(foot * RAD) * SKELETON.foot };
      return pose({
        hip: { x: ankle.x, y: ankle.y - LEG },
        legs: { near: leg(0, 0, foot), far: leg(0, 0, foot) },
        arms: { near: arm(0, 0), far: arm(0, 0) },
      });
    };
    return { view: 'side', loop: 'pingpong', cycleMs: 2200, props: [FLOOR, { kind: 'hands', grip: 'across' }], still: 1, keyframes: [frame(FLAT_FOOT), frame(28)] };
  })(),

  'Dead bug': (() => {
    const hip = { x: 60, y: LYING_Y };
    const head = headOnFloor(-90, LYING_Y);
    const tuck = leg(180, 90, 180);
    const long = leg(100, 100, 190);
    const up = arm(180, 180);
    const over = arm(262, 262);
    const frame = (arms: Pose['arms'], legs: Pose['legs']) => pose({ hip, torso: -90, head, arms, legs });
    const rest = frame({ near: up, far: up }, { near: tuck, far: tuck });
    return {
      view: 'side',
      loop: 'cycle',
      cycleMs: 5200,
      props: [FLOOR],
      still: 1,
      keyframes: [rest, frame({ near: over, far: up }, { near: tuck, far: long }), rest, frame({ near: up, far: over }, { near: long, far: tuck })],
    };
  })(),

  'Dumbbell bent-over row': (() => {
    const base = { hip: { x: 36, y: STAND_HIP_Y + 6 }, torso: 62, head: -10, legs: standingLegs(52) };
    return {
      view: 'side',
      loop: 'pingpong',
      cycleMs: 2400,
      props: [FLOOR, { kind: 'hands', grip: 'across' }],
      still: 1,
      keyframes: [
        pose({ ...base, arms: { near: arm(0, 0), far: arm(0, 0) } }),
        pose({ ...base, arms: { near: arm(-80, -4), far: arm(-80, -4) } }),
      ],
    };
  })(),

  'Dumbbell lateral raise': {
    view: 'front',
    loop: 'pingpong',
    cycleMs: 2600,
    props: [FLOOR, { kind: 'hands', grip: 'end' }],
    still: 1,
    keyframes: [
      pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(8, 14), far: arm(8, 14) } }),
      pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(86, 94), far: arm(86, 94) } }),
    ],
  },

  'Overhead triceps extension': {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2600,
    props: [FLOOR, { kind: 'goblet' }],
    still: 1,
    keyframes: [
      pose({ hip: { x: 50, y: STAND_HIP_Y }, legs: standingLegs(), arms: { near: arm(160, 174), far: arm(160, 174) } }),
      pose({ hip: { x: 50, y: STAND_HIP_Y }, legs: standingLegs(), arms: { near: arm(158, 322), far: arm(158, 322) } }),
    ],
  },

  'Dumbbell split squat': {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 2800,
    props: [FLOOR, { kind: 'hands', grip: 'across' }],
    still: 1,
    keyframes: [splitStance(60, 24, { x: 43, y: 52 }), splitStance(60, 24, { x: 42, y: 68 })],
  },

  'Sumo goblet squat': (() => {
    const legs = { near: plant(67, ANKLE_Y, 70, -1), far: plant(67, ANKLE_Y, 70, -1) };
    const arms = { near: arm(15, 225), far: arm(15, 225) };
    return {
      view: 'front',
      loop: 'pingpong',
      cycleMs: 2800,
      props: [FLOOR, { kind: 'goblet' }],
      still: 1,
      keyframes: [pose({ hip: { x: 50, y: 50 }, legs, arms }), pose({ hip: { x: 50, y: 68 }, legs, arms })],
    };
  })(),

  'Side plank': (() => {
    const shoulder = { x: 30, y: GROUND - SKELETON.upperArm };
    const lift = Math.asin((GROUND - 2 - shoulder.y) / (SKELETON.torso + LEG)) / RAD;
    const ankle = { x: shoulder.x + Math.cos(lift * RAD) * (SKELETON.torso + LEG), y: GROUND - 2 };
    const frame = (torso: number) =>
      pose({
        hip: hipUnder(shoulder, torso),
        torso,
        arms: { near: arm(0, -90), far: arm(180, 180) },
        legs: { near: plant(ankle.x, ankle.y, 150, 1), far: plant(ankle.x - 1, ankle.y - 1.5, 150, 1) },
      });
    return { view: 'side', loop: 'pingpong', cycleMs: 3600, props: [FLOOR], still: 1, keyframes: [frame(-56), frame(-90 + lift)] };
  })(),

  'Dumbbell pullover': (() => {
    const hip = { x: 60, y: LYING_Y };
    const head = headOnFloor(-90, LYING_Y);
    const legs = { near: plant(84, ANKLE_Y, FLAT_FOOT, -1), far: plant(82, ANKLE_Y, FLAT_FOOT, -1) };
    const frame = (upper: number) => pose({ hip, torso: -90, head, legs, arms: { near: arm(upper, upper + 10), far: arm(upper, upper + 10) } });
    return { view: 'side', loop: 'pingpong', cycleMs: 2800, props: [FLOOR, { kind: 'single', grip: 'along' }], still: 1, keyframes: [frame(176), frame(244)] };
  })(),

  'Close-grip push-ups on board': pushUp(62, -1),
  'Wide push-ups on board': pushUp(62, -1),

  'Dumbbell reverse fly': (() => {
    const frame = (upper: number, lower: number) =>
      pose({ hip: FRONT_STAND_HIP, spine: 0.32, head: 180, legs: frontLegs, arms: { near: arm(upper, lower), far: arm(upper, lower) } });
    return { view: 'front', loop: 'pingpong', cycleMs: 2600, props: [FLOOR, { kind: 'hands', grip: 'end' }], still: 1, keyframes: [frame(6, 10), frame(82, 96)] };
  })(),

  'Dumbbell skull crusher': (() => {
    const hip = { x: 60, y: LYING_Y };
    const head = headOnFloor(-90, LYING_Y);
    const legs = { near: plant(84, ANKLE_Y, FLAT_FOOT, -1), far: plant(82, ANKLE_Y, FLAT_FOOT, -1) };
    const frame = (lower: number) => pose({ hip, torso: -90, head, legs, arms: { near: arm(192, lower), far: arm(192, lower) } });
    return { view: 'side', loop: 'pingpong', cycleMs: 2600, props: [FLOOR, { kind: 'hands', grip: 'across' }], still: 1, keyframes: [frame(186), frame(292)] };
  })(),

  'Pike push-up': (() => {
    const feet = { near: plant(26, GROUND - Math.cos(50 * RAD) * SKELETON.foot, 50), far: plant(25, GROUND - Math.cos(50 * RAD) * SKELETON.foot, 50) };
    const hands = { near: reach(67, GROUND, -1), far: reach(66, GROUND, -1) };
    return {
      view: 'side',
      loop: 'pingpong',
      cycleMs: 2600,
      props: [FLOOR],
      still: 0,
      keyframes: [pose({ hip: { x: 45, y: 47 }, torso: 128, legs: feet, arms: hands }), pose({ hip: { x: 47, y: 50 }, torso: 150, legs: feet, arms: hands })],
    };
  })(),

  'Dumbbell shrug': (() => {
    const frame = (spine: number) => pose({ hip: FRONT_STAND_HIP, spine, legs: frontLegs, arms: { near: arm(5, 5), far: arm(5, 5) } });
    return { view: 'front', loop: 'pingpong', cycleMs: 2000, props: [FLOOR, { kind: 'hands', grip: 'end' }], still: 1, keyframes: [frame(1), frame(1.2)] };
  })(),

  'Hollow body hold': (() => {
    const hip = { x: 60, y: LYING_Y };
    const frame = (torso: number, limbs: number) =>
      pose({ hip, torso, legs: { near: leg(limbs, limbs, limbs), far: leg(limbs, limbs, limbs) }, arms: { near: arm(-limbs + 360, -limbs + 360), far: arm(-limbs + 360, -limbs + 360) } });
    return { view: 'side', loop: 'pingpong', cycleMs: 3200, props: [FLOOR], still: 0, keyframes: [frame(-76, 105), frame(-78, 107)] };
  })(),

  'Single-leg Romanian deadlift': (() => {
    const stand = plant(50, ANKLE_Y, FLAT_FOOT);
    return {
      view: 'side',
      loop: 'pingpong',
      cycleMs: 3200,
      props: [FLOOR, { kind: 'single', grip: 'across' }],
      still: 1,
      keyframes: [
        pose({ hip: { x: 50, y: STAND_HIP_Y + 0.5 }, legs: { near: leg(-25, -10, -80), far: stand }, arms: { near: arm(0, 0), far: arm(0, 0) } }),
        pose({ hip: { x: 44, y: STAND_HIP_Y + 3 }, torso: 82, head: -8, legs: { near: leg(-84, -84, -10), far: stand }, arms: { near: arm(0, 0), far: arm(0, 0) } }),
      ],
    };
  })(),

  'Dumbbell lateral lunge': {
    view: 'front',
    loop: 'pingpong',
    cycleMs: 3000,
    props: [FLOOR, { kind: 'goblet' }],
    still: 1,
    keyframes: [sideShift({ x: 50, y: FRONT_STAND_HIP.y }, 45, 55, 70, 70), sideShift({ x: 38, y: 68 }, 28, 77, 70, 70)],
  },

  'Dumbbell sumo deadlift': (() => {
    const legs = { near: plant(67, ANKLE_Y, 70, -1), far: plant(67, ANKLE_Y, 70, -1) };
    const frame = (hipY: number) =>
      pose({ hip: { x: 50, y: hipY }, legs, arms: { near: reach(50, hipY + 4, 1), far: reach(50, hipY + 4, 1) } });
    return { view: 'front', loop: 'pingpong', cycleMs: 2800, props: [FLOOR, { kind: 'goblet' }], still: 1, keyframes: [frame(50), frame(64)] };
  })(),

  'Frog pump': gluteBridge(false, 68),

  'Side-lying leg raise': (() => {
    const torso = -81;
    const hip = { x: 58, y: GROUND - Math.sin(-torso * RAD) * SKELETON.hipWidth / 2 };
    const frame = (lift: number) =>
      pose({
        hip,
        torso,
        head: -16,
        legs: { near: plant(hip.x - LEG, GROUND, -96, -1), far: leg(lift, lift, lift + 6) },
        arms: { near: arm(90, 90), far: arm(84, 90) },
      });
    return { view: 'front', loop: 'pingpong', cycleMs: 2600, props: [FLOOR], still: 1, keyframes: [frame(93), frame(122)] };
  })(),

  'Bird dog': (() => {
    const q = quadruped();
    const reachArm = arm(100, 100);
    const longLeg = leg(-98, -98, -20);
    const frame = (nearLong: boolean | null) =>
      pose({
        hip: q.hip,
        torso: q.torso,
        head: q.head,
        legs: { near: nearLong ? longLeg : q.kneel, far: nearLong === false ? longLeg : q.kneel },
        arms: { near: nearLong === false ? reachArm : q.support, far: nearLong ? reachArm : q.support },
      });
    return { view: 'side', loop: 'cycle', cycleMs: 5200, props: [FLOOR], still: 1, keyframes: [frame(null), frame(true), frame(null), frame(false)] };
  })(),

  'Reverse crunch': (() => {
    const shoulder = { x: 36, y: LYING_Y };
    const frame = (torso: number, thigh: number, shin: number) =>
      pose({
        hip: hipUnder(shoulder, torso),
        torso,
        head: headOnFloor(torso, shoulder.y),
        legs: { near: leg(thigh, shin, shin + 90), far: leg(thigh, shin, shin + 90) },
        arms: { near: arm(90, 90), far: arm(90, 90) },
      });
    return { view: 'side', loop: 'pingpong', cycleMs: 2600, props: [FLOOR], still: 1, keyframes: [frame(-90, 180, 90), frame(-112, 212, 135)] };
  })(),

  'Renegade row': (() => {
    const toeX = 14;
    const shoulderY = FLOOR_Y - 3.75 - SKELETON.upperArm - SKELETON.forearm;
    const ankleY = GROUND - Math.cos(15 * RAD) * SKELETON.foot;
    const body = plankBody(toeX, Math.asin((ankleY - shoulderY) / (LEG + SKELETON.torso)) / RAD);
    const frame = (near: ArmPose) => pose({ hip: body.hip, torso: body.torso, legs: body.legs, arms: { near, far: arm(0, 0) } });
    return { view: 'side', loop: 'pingpong', cycleMs: 2600, props: [FLOOR, { kind: 'hands', grip: 'end' }], still: 1, keyframes: [frame(arm(0, 0)), frame(arm(-86, -4))] };
  })(),

  // Seen end-on from the feet: the fly arcs sideways, so a side view would hide it and a top view cannot show arms pointing up.
  'Dumbbell floor fly': (() => {
    const frame = (upper: number, lower: number) =>
      pose({ hip: { x: 50, y: GROUND - 4 }, spine: 0.3, legs: { near: plant(64, GROUND - 2, 70, -1), far: plant(64, GROUND - 2, 70, -1) }, arms: { near: arm(upper, lower), far: arm(upper, lower) } });
    return { view: 'front', loop: 'pingpong', cycleMs: 2800, props: [FLOOR, { kind: 'hands', grip: 'end' }], still: 1, keyframes: [frame(176, 172), frame(88, 96)] };
  })(),

  'Arnold press': {
    view: 'front',
    loop: 'pingpong',
    cycleMs: 3000,
    props: [FLOOR, { kind: 'hands', grip: 'across' }],
    still: 0,
    keyframes: [
      pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(-6, 172), far: arm(-6, 172) } }),
      pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(90, 180), far: arm(90, 180) } }),
      pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(165, 175), far: arm(165, 175) } }),
    ],
  },

  'Dumbbell triceps kickback': (() => {
    const base = { hip: { x: 36, y: STAND_HIP_Y + 6 }, torso: 62, head: -10, legs: standingLegs(52) };
    const frame = (lower: number) => pose({ ...base, arms: { near: arm(-84, lower), far: arm(-84, lower) } });
    return { view: 'side', loop: 'pingpong', cycleMs: 2400, props: [FLOOR, { kind: 'hands', grip: 'across' }], still: 1, keyframes: [frame(0), frame(-84)] };
  })(),

  'Dumbbell reverse curl': curl('end'),

  'Superman hold': (() => {
    const hip = { x: 50, y: LYING_Y };
    const frame = (torso: number, lift: number) =>
      pose({
        hip,
        torso,
        head: -14,
        legs: { near: leg(-90 - lift, -90 - lift, -96 - lift), far: leg(-90 - lift, -90 - lift, -96 - lift) },
        arms: { near: arm(180 - torso + lift, 180 - torso + lift), far: arm(180 - torso + lift, 180 - torso + lift) },
      });
    return { view: 'side', loop: 'pingpong', cycleMs: 3200, props: [FLOOR], still: 1, keyframes: [frame(88, 2), frame(80, 9)] };
  })(),

  'Dumbbell forward lunge': {
    view: 'side',
    loop: 'pingpong',
    cycleMs: 3000,
    props: [FLOOR, { kind: 'hands', grip: 'across' }],
    still: 2,
    keyframes: [
      pose({ hip: { x: 30, y: STAND_HIP_Y }, legs: { near: plant(31, ANKLE_Y, FLAT_FOOT), far: plant(30, ANKLE_Y, FLAT_FOOT) }, arms: { near: arm(0, 0), far: arm(0, 0) } }),
      pose({ hip: { x: 38, y: 54 }, torso: 2, legs: { near: plant(52, 78, 70), far: plant(30, GROUND - Math.cos(55 * RAD) * SKELETON.foot, 55) }, arms: { near: arm(0, 0), far: arm(0, 0) } }),
      splitStance(66, 30, { x: 47, y: 68 }, 4),
    ],
  },

  'Staggered-stance Romanian deadlift': (() => {
    const legs = { near: plant(54, ANKLE_Y, FLAT_FOOT), far: plant(40, GROUND - Math.cos(35 * RAD) * SKELETON.foot, 35) };
    return {
      view: 'side',
      loop: 'pingpong',
      cycleMs: 3000,
      props: [FLOOR, { kind: 'hands', grip: 'end' }],
      still: 1,
      keyframes: [
        pose({ hip: { x: 52, y: STAND_HIP_Y + 1 }, legs, arms: { near: arm(0, 0), far: arm(0, 0) } }),
        pose({ hip: { x: 36, y: 55 }, torso: 75, head: -8, legs, arms: { near: arm(0, 0), far: arm(0, 0) } }),
      ],
    };
  })(),

  'Cossack squat': {
    view: 'front',
    loop: 'pingpong',
    cycleMs: 4400,
    props: [FLOOR, { kind: 'goblet' }],
    still: 0,
    keyframes: [sideShift({ x: 32, y: 76 }, 24, 76, 70, 165), sideShift({ x: 50, y: 55 }, 24, 76, 70, 70), sideShift({ x: 68, y: 76 }, 24, 76, 165, 70)],
  },

  'Goblet squat hold': { view: 'side', loop: 'pingpong', cycleMs: 3200, props: [FLOOR, { kind: 'goblet' }], still: 0, keyframes: [gobletSquatBottom(70), gobletSquatBottom(71)] },

  'Glute kickback': (() => {
    const q = quadruped();
    const frame = (near: LegPose) => pose({ hip: q.hip, torso: q.torso, head: q.head, legs: { near, far: q.kneel }, arms: { near: q.support, far: q.support } });
    return { view: 'side', loop: 'pingpong', cycleMs: 2400, props: [FLOOR], still: 1, keyframes: [frame(q.kneel), frame(leg(-100, -180, -270))] };
  })(),

  'Suitcase hold': (() => {
    const frame = (spread: number) => pose({ hip: FRONT_STAND_HIP, legs: frontLegs, arms: { near: arm(3, 3), far: arm(spread, spread) } });
    return { view: 'front', loop: 'pingpong', cycleMs: 3200, props: [FLOOR, { kind: 'single', grip: 'end' }], still: 0, keyframes: [frame(6), frame(8)] };
  })(),

  'Bicycle crunch': (() => {
    const hip = { x: 60, y: LYING_Y };
    const tucked = leg(200, 100, 190);
    const long = leg(100, 100, 190);
    const hands = arm(165, 300);
    const frame = (nearIn: boolean) =>
      pose({ hip, torso: -70, legs: { near: nearIn ? tucked : long, far: nearIn ? long : tucked }, arms: { near: hands, far: hands } });
    return { view: 'side', loop: 'pingpong', cycleMs: 2400, props: [FLOOR], still: 0, keyframes: [frame(true), frame(false)] };
  })(),
};
