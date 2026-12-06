import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { PaletteColors } from '@/constants/theme';
import { MOVEMENTS } from '@/lib/movement/movements';
import { frameMovement, keyframePhase, samplePose, solvePose, type Frame } from '@/lib/movement/solve';
import type { Layer, Movement, Segment } from '@/lib/movement/types';
import { usePalette } from '@/providers/palette-provider';

const LAYER_COLOR: Record<Layer, keyof PaletteColors> = {
  near: 'text',
  body: 'text',
  far: 'textMuted',
  prop: 'accent',
  ground: 'border',
};

const frames = new Map<Movement, Frame>();
function frameOf(movement: Movement): Frame {
  let frame = frames.get(movement);
  if (!frame) {
    frame = frameMovement(movement);
    frames.set(movement, frame);
  }
  return frame;
}

/** Looping stick-figure demo of a plan exercise; renders nothing for names without a movement. */
export function MovementFigure({ name, size }: { name: string; size: number }) {
  const movement = MOVEMENTS[name];
  if (!movement) return null;
  return <Figure movement={movement} size={size} />;
}

function Figure({ movement, size }: { movement: Movement; size: number }) {
  const { colors } = usePalette();
  const reduceMotion = useReducedMotion();
  const stillPhase = keyframePhase(movement, movement.still);
  const phase = useSharedValue(stillPhase);
  const frame = frameOf(movement);
  const unit = (frame.scale * size) / 100;

  useEffect(() => {
    if (reduceMotion) {
      phase.value = stillPhase;
      return;
    }
    phase.value = 0;
    phase.value = withRepeat(withTiming(1, { duration: movement.cycleMs, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [movement, phase, reduceMotion, stillPhase]);

  const segments = useDerivedValue(() =>
    solvePose(samplePose(movement, phase.value), movement.view, movement.props)
  );
  // Bone lengths are fixed (IK keeps them), so each bar's size is static and only its transform animates.
  const initial = useMemo(
    () => solvePose(samplePose(movement, stillPhase), movement.view, movement.props),
    [movement, stillPhase]
  );

  return (
    <View style={[styles.box, { width: size, height: size }]} pointerEvents="none">
      {initial.map((segment, index) => (
        <Bar
          key={index}
          index={index}
          segments={segments}
          segment={segment}
          unit={unit}
          offsetX={(frame.dx * size) / 100}
          offsetY={(frame.dy * size) / 100}
          color={colors[LAYER_COLOR[segment.layer]]}
        />
      ))}
    </View>
  );
}

function Bar({
  index,
  segments,
  segment,
  unit,
  offsetX,
  offsetY,
  color,
}: {
  index: number;
  segments: SharedValue<Segment[]>;
  segment: Segment;
  unit: number;
  offsetX: number;
  offsetY: number;
  color: string;
}) {
  const thickness = segment.thickness * unit;
  const width = Math.hypot(segment.to.x - segment.from.x, segment.to.y - segment.from.y) * unit + thickness;

  const animated = useAnimatedStyle(() => {
    const s = segments.value[index];
    const cx = ((s.from.x + s.to.x) / 2) * unit + offsetX;
    const cy = ((s.from.y + s.to.y) / 2) * unit + offsetY;
    return {
      transform: [
        { translateX: cx - width / 2 },
        { translateY: cy - thickness / 2 },
        { rotate: `${Math.atan2(s.to.y - s.from.y, s.to.x - s.from.x)}rad` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.bar,
        { width, height: thickness, borderRadius: thickness / 2, backgroundColor: color },
        animated,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, top: 0 },
});
