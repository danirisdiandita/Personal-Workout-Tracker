import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PaletteColors } from '@/constants/theme';
import { MOVEMENTS } from '@/lib/movement/movements';
import { frameMovement, keyframePhase, samplePose, solvePose, type Frame } from '@/lib/movement/solve';
import type { Layer, Movement, Segment } from '@/lib/movement/types';
import { usePalette } from '@/providers/palette-provider';

export const LAYER_COLOR: Record<Layer, keyof PaletteColors> = {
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

/** Maps figure space (0-100) onto a `size`-point box. */
export type Placement = { unit: number; offsetX: number; offsetY: number };

export function placementOf(movement: Movement, size: number): Placement {
  const frame = frameOf(movement);
  return {
    unit: (frame.scale * size) / 100,
    offsetX: (frame.dx * size) / 100,
    offsetY: (frame.dy * size) / 100,
  };
}

export function stillSegments(movement: Movement): Segment[] {
  return solvePose(samplePose(movement, keyframePhase(movement, movement.still)), movement.view, movement.props);
}

export function barSize(segment: Segment, unit: number) {
  const thickness = segment.thickness * unit;
  const width = Math.hypot(segment.to.x - segment.from.x, segment.to.y - segment.from.y) * unit + thickness;
  return { width, thickness };
}

export function barTransform(segment: Segment, width: number, thickness: number, placement: Placement) {
  'worklet';
  const { unit, offsetX, offsetY } = placement;
  const cx = ((segment.from.x + segment.to.x) / 2) * unit + offsetX;
  const cy = ((segment.from.y + segment.to.y) / 2) * unit + offsetY;
  return [
    { translateX: cx - width / 2 },
    { translateY: cy - thickness / 2 },
    { rotate: `${Math.atan2(segment.to.y - segment.from.y, segment.to.x - segment.from.x)}rad` },
  ];
}

/** Still stick figure of a plan exercise; renders nothing for names without a movement. */
export function MovementFigure({ name, size }: { name: string; size: number }) {
  const movement = MOVEMENTS[name];
  if (!movement) return null;
  return <StaticFigure movement={movement} size={size} />;
}

function StaticFigure({ movement, size }: { movement: Movement; size: number }) {
  const { colors } = usePalette();
  const segments = useMemo(() => stillSegments(movement), [movement]);
  const placement = placementOf(movement, size);

  return (
    <View style={[figureStyles.box, { width: size, height: size }]} pointerEvents="none">
      {segments.map((segment, index) => {
        const { width, thickness } = barSize(segment, placement.unit);
        return (
          <View
            key={index}
            style={[
              figureStyles.bar,
              {
                width,
                height: thickness,
                borderRadius: thickness / 2,
                backgroundColor: colors[LAYER_COLOR[segment.layer]],
                transform: barTransform(segment, width, thickness, placement),
              },
            ]}
          />
        );
      })}
    </View>
  );
}

export const figureStyles = StyleSheet.create({
  box: { overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, top: 0 },
});
