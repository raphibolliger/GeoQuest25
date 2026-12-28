import { Easing, interpolate } from "remotion";
import { chapters } from "./timeline";

export type Position = { readonly east: number; readonly north: number };

export type Camera = {
  readonly center: Position;
  readonly metersPerPixel: number;
};

const overview: Camera = {
  center: { east: 2_635_700, north: 1_179_300 },
  metersPerPixel: 117,
};
const closeUpMetersPerPixel = 34;
const zoomSeconds = [
  chapters.journeyEnd - 0.9,
  chapters.journeyEnd + 1.1,
  chapters.finaleStart - 0.4,
  chapters.finaleStart + 1.8,
];

export const cameraAt = (second: number, lastVisit: Position): Camera => {
  const closeness = interpolate(second, zoomSeconds, [0, 1, 1, 0], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const metersPerPixel =
    overview.metersPerPixel *
    (closeUpMetersPerPixel / overview.metersPerPixel) ** closeness;
  const centerShift =
    (overview.metersPerPixel - metersPerPixel) /
    (overview.metersPerPixel - closeUpMetersPerPixel);
  return {
    metersPerPixel,
    center: {
      east: interpolate(
        centerShift,
        [0, 1],
        [overview.center.east, lastVisit.east],
      ),
      north: interpolate(
        centerShift,
        [0, 1],
        [overview.center.north, lastVisit.north],
      ),
    },
  };
};
