import type { Camera } from "../camera";
import { fontFamily } from "../theme";
import type { LongJourney } from "./long-journey";
import { boxAround, freeArea, picture } from "./long-camera";
import type { Day } from "./long-timeline";

type Point = { readonly x: number; readonly y: number };

type Rectangle = Point & { readonly width: number; readonly height: number };

export type Label = Rectangle & {
  readonly text: string;
  readonly font: string;
  readonly isNew: boolean;
  readonly second: number;
  readonly staysUntilDayEnds: boolean;
};

const gridSteps = 15;
const padding = { x: 18, y: 8 };
const tolerableOverlap = 0.04;
const crowdedDay = 25;

const describeFont = (isNew: boolean, municipalities: number) => {
  const size = (isNew ? 46 : 38) * (municipalities > crowdedDay ? 0.8 : 1);
  return { size, font: `${isNew ? 800 : 500} ${size}px ${fontFamily}` };
};

export const placeLabels = (
  context: CanvasRenderingContext2D,
  day: Day,
  { areas }: LongJourney,
  camera: Camera,
): Label[] => {
  const toPicture = (line: readonly number[], stride: number): Point[] =>
    Array.from({ length: line.length / stride }, (_, index) => ({
      x:
        picture.width / 2 +
        (line[index * stride] - camera.center.east) / camera.metersPerPixel,
      y:
        picture.height / 2 -
        (line[index * stride + 1] - camera.center.north) /
          camera.metersPerPixel,
    }));
  const route = day.tours
    .flatMap((tour) => tour.lines)
    .flatMap((line) => toPicture(line, 3));
  const newOnesFirst = [...day.municipalities].sort(
    (a, b) => Number(b.isNew) - Number(a.isNew) || a.second - b.second,
  );

  const labels: Label[] = [];
  for (const { area, isNew, second } of newOnesFirst) {
    const { name, rings } = areas[area];
    const { size: fontSize, font } = describeFont(
      isNew,
      day.municipalities.length,
    );
    context.font = font;
    const size = {
      width: context.measureText(name).width + 2 * padding.x,
      height: 1.25 * fontSize + 2 * padding.y,
    };
    const staying = labels.filter((label) => label.staysUntilDayEnds);
    const outline = rings.map((ring) => toPicture(ring, 2));
    const center = centerOf(outline);
    const [best] = findCandidates(outline)
      .map((candidate) => keepInFreeArea(candidate, size))
      .map((position) => {
        const rectangle = { ...position, ...size };
        const overlap = staying.reduce(
          (sum, label) => sum + overlapShare(rectangle, label),
          0,
        );
        const coveredRoute = route.filter((point) =>
          contains(rectangle, point),
        ).length;
        return {
          rectangle,
          overlap,
          cost:
            20 * overlap +
            Math.min(1.5, coveredRoute / 12) +
            Math.hypot(position.x - center.x, position.y - center.y) / 500,
        };
      })
      .sort((a, b) => a.cost - b.cost);
    labels.push({
      ...best.rectangle,
      text: name,
      font,
      isNew,
      second,
      staysUntilDayEnds: best.overlap <= tolerableOverlap,
    });
  }
  return labels.sort((a, b) => a.second - b.second);
};

const findCandidates = (outline: readonly (readonly Point[])[]): Point[] => {
  const { west, east, south, north } = boxAround(
    outline.map((ring) => ring.flatMap(({ x, y }) => [x, y])),
    2,
  );
  const left = Math.max(west, freeArea.left);
  const right = Math.min(east, freeArea.right);
  const top = Math.max(south, freeArea.top);
  const bottom = Math.min(north, freeArea.bottom);
  const inside: Point[] = [];
  for (let row = 0; row < gridSteps; row++) {
    for (let column = 0; column < gridSteps; column++) {
      const point = {
        x: left + ((column + 0.5) / gridSteps) * (right - left),
        y: top + ((row + 0.5) / gridSteps) * (bottom - top),
      };
      if (isInside(outline, point)) {
        inside.push(point);
      }
    }
  }
  return inside.length > 0
    ? inside
    : [{ x: (left + right) / 2, y: (top + bottom) / 2 }];
};

const isInside = (
  outline: readonly (readonly Point[])[],
  { x, y }: Point,
): boolean => {
  let inside = false;
  for (const ring of outline) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i];
      const b = ring[j];
      if (
        a.y > y !== b.y > y &&
        x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
      ) {
        inside = !inside;
      }
    }
  }
  return inside;
};

const centerOf = (outline: readonly (readonly Point[])[]): Point => {
  const candidates = findCandidates(outline);
  return {
    x: candidates.reduce((sum, { x }) => sum + x, 0) / candidates.length,
    y: candidates.reduce((sum, { y }) => sum + y, 0) / candidates.length,
  };
};

const keepInFreeArea = (
  { x, y }: Point,
  { width, height }: Pick<Rectangle, "width" | "height">,
): Point => ({
  x: Math.min(
    freeArea.right - width / 2,
    Math.max(freeArea.left + width / 2, x),
  ),
  y: Math.min(
    freeArea.bottom - height / 2,
    Math.max(freeArea.top + height / 2, y),
  ),
});

const contains = ({ x, y, width, height }: Rectangle, point: Point): boolean =>
  Math.abs(point.x - x) < width / 2 && Math.abs(point.y - y) < height / 2;

const overlapShare = (a: Rectangle, b: Rectangle): number => {
  const width = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
  const height = (a.height + b.height) / 2 - Math.abs(a.y - b.y);
  return width <= 0 || height <= 0
    ? 0
    : (Math.min(width, a.width) * Math.min(height, a.height)) /
        (a.width * a.height);
};
