import { interpolate } from "remotion";

export const fadeInAndOut = (
  second: number,
  start: number,
  end: number,
  fadeSeconds = 0.5,
): number =>
  interpolate(
    second,
    [start, start + fadeSeconds, end - fadeSeconds, end],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
