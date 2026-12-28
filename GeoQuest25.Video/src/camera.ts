import { Easing, interpolate } from "remotion";

export type Position = { readonly east: number; readonly north: number };

export type Camera = {
  readonly center: Position;
  readonly metersPerPixel: number;
};

export type CloseUp = {
  readonly start: number;
  readonly end: number;
  readonly camera: Camera;
};

const overview: Camera = {
  center: { east: 2_635_700, north: 1_179_300 },
  metersPerPixel: 117,
};

export const cameraAt = (
  second: number,
  closeUps: readonly CloseUp[],
): Camera => {
  for (const { start, end, camera } of closeUps) {
    const closeness = interpolate(
      second,
      [start - 0.9, start + 1.1, end - 0.4, end + 1.8],
      [0, 1, 1, 0],
      {
        easing: Easing.inOut(Easing.cubic),
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      },
    );
    if (closeness > 0) {
      return zoomTowards(camera, closeness);
    }
  }
  return overview;
};

const zoomTowards = (closeUp: Camera, closeness: number): Camera => {
  const metersPerPixel =
    overview.metersPerPixel *
    (closeUp.metersPerPixel / overview.metersPerPixel) ** closeness;
  const centerShift =
    (overview.metersPerPixel - metersPerPixel) /
    (overview.metersPerPixel - closeUp.metersPerPixel);
  return {
    metersPerPixel,
    center: {
      east: interpolate(
        centerShift,
        [0, 1],
        [overview.center.east, closeUp.center.east],
      ),
      north: interpolate(
        centerShift,
        [0, 1],
        [overview.center.north, closeUp.center.north],
      ),
    },
  };
};
