import type { Camera, Position } from "../camera";
import type { Bounds } from "../scene";
import type { LongJourney, Tour } from "./long-journey";
import type { Day } from "./long-timeline";

export const picture = { width: 3840, height: 2160 };
export const freeArea = { left: 1330, right: 3720, top: 110, bottom: 1930 };

const closestMetersPerPixel = 4;
const alwaysAllowedMetersPerPixel = 9;
const roomForAreas = 1.8;
const farApart = 2;

export const viewOf = (day: Day, { areas }: LongJourney): Camera => {
  const areaBox = boxAround(
    day.municipalities.flatMap((visit) => areas[visit.area].rings),
    2,
  );
  const lines = day.tours.flatMap((tour) => tour.lines);
  const routeBox = lines.length === 0 ? areaBox : boxAround(lines, 3);
  const wholeBox = boxAround([cornersOf(areaBox), cornersOf(routeBox)], 2);
  const routeScale = scaleFor(routeBox);
  const wholeScale = scaleFor(wholeBox);
  const metersPerPixel = Math.max(
    closestMetersPerPixel,
    Math.min(
      wholeScale,
      Math.max(alwaysAllowedMetersPerPixel, roomForAreas * routeScale),
    ),
  );
  const shareOfWhole =
    wholeScale === routeScale
      ? 1
      : (metersPerPixel - routeScale) / (wholeScale - routeScale);
  return {
    metersPerPixel,
    center: moveToFreeArea(
      between(
        centerOf(routeBox),
        centerOf(wholeBox),
        Math.min(1, Math.max(0, shareOfWhole)),
      ),
      metersPerPixel,
    ),
  };
};

export const boundsOfPicture = ({ center, metersPerPixel }: Camera): Bounds => {
  const halfWidth = (picture.width / 2) * metersPerPixel;
  const halfHeight = (picture.height / 2) * metersPerPixel;
  return {
    west: center.east - halfWidth,
    east: center.east + halfWidth,
    south: center.north - halfHeight,
    north: center.north + halfHeight,
  };
};

export const overlap = (a: Bounds, b: Bounds): boolean =>
  a.west < b.east && b.west < a.east && a.south < b.north && b.south < a.north;

export const boxAround = (
  lines: readonly (readonly number[])[],
  stride: number,
): Bounds => {
  const box = {
    west: Infinity,
    east: -Infinity,
    south: Infinity,
    north: -Infinity,
  };
  for (const line of lines) {
    for (let i = 0; i < line.length; i += stride) {
      box.west = Math.min(box.west, line[i]);
      box.east = Math.max(box.east, line[i]);
      box.south = Math.min(box.south, line[i + 1]);
      box.north = Math.max(box.north, line[i + 1]);
    }
  }
  return box;
};

export const fitInOneView = (
  a: Pick<Tour, "lines">,
  b: Pick<Tour, "lines">,
): boolean => {
  if (a.lines.length === 0 || b.lines.length === 0) {
    return true;
  }
  const separateScale = Math.max(
    alwaysAllowedMetersPerPixel,
    scaleFor(boxAround(a.lines, 3)),
    scaleFor(boxAround(b.lines, 3)),
  );
  return (
    scaleFor(boxAround([...a.lines, ...b.lines], 3)) <= farApart * separateScale
  );
};

const cornersOf = ({ west, east, south, north }: Bounds): number[] => [
  west,
  south,
  east,
  north,
];

const centerOf = ({ west, east, south, north }: Bounds): Position => ({
  east: (west + east) / 2,
  north: (south + north) / 2,
});

const scaleFor = ({ west, east, south, north }: Bounds): number =>
  Math.max(
    (east - west) / (freeArea.right - freeArea.left),
    (north - south) / (freeArea.bottom - freeArea.top),
  );

const moveToFreeArea = (
  { east, north }: Position,
  metersPerPixel: number,
): Position => ({
  east:
    east -
    ((freeArea.left + freeArea.right - picture.width) / 2) * metersPerPixel,
  north:
    north +
    ((freeArea.top + freeArea.bottom - picture.height) / 2) * metersPerPixel,
});

const between = (from: Position, to: Position, share: number): Position => ({
  east: from.east + (to.east - from.east) * share,
  north: from.north + (to.north - from.north) * share,
});

export const moveCamera = (
  from: Camera,
  to: Camera,
  progress: number,
): Camera => {
  const distance = Math.hypot(
    to.center.east - from.center.east,
    to.center.north - from.center.north,
  );
  const direct =
    from.metersPerPixel * (to.metersPerPixel / from.metersPerPixel) ** progress;
  const highest = Math.max(from.metersPerPixel, to.metersPerPixel);
  const detour = Math.max(1, distance / picture.width / highest);
  return {
    metersPerPixel: direct * detour ** Math.sin(Math.PI * progress),
    center: between(from.center, to.center, progress),
  };
};
