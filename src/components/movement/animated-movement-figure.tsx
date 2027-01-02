import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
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

import {
  barSize,
  barTransform,
  figureStyles,
  LAYER_COLOR,
  placementOf,
  stillSegments,
  type Placement,
} from '@/components/movement/movement-figure';
import { MOVEMENTS } from '@/lib/movement/movements';
import { keyframePhase, samplePose, solvePose } from '@/lib/movement/solve';
import type { Movement, Segment } from '@/lib/movement/types';
import { usePalette } from '@/providers/palette-provider';

/** Looping stick-figure demo of a plan exercise; renders nothing for names without a movement. */
export function AnimatedMovementFigure({ name, size }: { name: string; size: number }) {
  const movement = MOVEMENTS[name];
  if (!movement) return null;
  return <Figure movement={movement} size={size} />;
}

function Figure({ movement, size }: { movement: Movement; size: number }) {
  const { colors } = usePalette();
  const reduceMotion = useReducedMotion();
  const stillPhase = keyframePhase(movement, movement.still);
  const phase = useSharedValue(stillPhase);
  const placement = placementOf(movement, size);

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
  const initial = useMemo(() => stillSegments(movement), [movement]);

  return (
    <View style={[figureStyles.box, { width: size, height: size }]} pointerEvents="none">
      {initial.map((segment, index) => (
        <Bar
          key={index}
          index={index}
          segments={segments}
          segment={segment}
          placement={placement}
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
  placement,
  color,
}: {
  index: number;
  segments: SharedValue<Segment[]>;
  segment: Segment;
  placement: Placement;
  color: string;
}) {
  const { width, thickness } = barSize(segment, placement.unit);
  const animated = useAnimatedStyle(() => ({
    transform: barTransform(segments.value[index], width, thickness, placement),
  }));

  return (
    <Animated.View
      style={[
        figureStyles.bar,
        { width, height: thickness, borderRadius: thickness / 2, backgroundColor: color },
        animated,
      ]}
    />
  );
}
