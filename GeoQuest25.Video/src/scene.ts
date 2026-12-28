import type { Position } from "./camera";
import type { Journey } from "./journey";
import { regionOf } from "./regions";
import { waitForFont } from "./theme";
import type { Timeline } from "./timeline";
import { buildTimeline, completionOf } from "./timeline";

export const mapOrigin: Position = { east: 2_600_000, north: 1_200_000 };

const reliefBounds = {
  west: 2_410_000,
  south: 1_065_000,
  east: 2_842_000,
  north: 1_308_000,
};

export type SceneArea = {
  readonly path: Path2D;
  readonly visitSecond: number;
  readonly regionCompletedSecond: number;
};

export type Scene = {
  readonly journey: Journey;
  readonly timeline: Timeline;
  readonly areas: readonly SceneArea[];
  readonly countryPath: Path2D;
  readonly tourPaths: readonly Path2D[];
  readonly otherRoutePaths: readonly Path2D[];
  readonly lastVisit: Position;
  readonly relief: HTMLCanvasElement;
  readonly reliefBounds: typeof reliefBounds;
};

export const loadScene = async (
  journeyUrl: string,
  reliefUrl: string,
): Promise<Scene> => {
  const [journey, reliefImage] = await Promise.all([
    fetch(journeyUrl).then((response) => response.json() as Promise<Journey>),
    loadImage(reliefUrl),
    waitForFont(),
  ]);
  const timeline = buildTimeline(journey);
  const visitSeconds = new Map(
    timeline.visits.map((visit) => [visit.area, visit.second]),
  );
  const areas = journey.areas.map((area, index) => {
    const region = regionOf(area);
    const progress =
      region === undefined ? undefined : timeline.regions.get(region);
    return {
      path: polygonPath(area.rings),
      visitSecond: visitSeconds.get(index) ?? Infinity,
      regionCompletedSecond: (progress && completionOf(progress)) ?? Infinity,
    };
  });
  const countryPath = new Path2D();
  areas.forEach((area) => countryPath.addPath(area.path));
  const lastArea = journey.areas[timeline.visits.at(-1)!.area];
  return {
    journey,
    timeline,
    areas,
    countryPath,
    tourPaths: timeline.tours.map((tour) => routePath(tour.lines)),
    otherRoutePaths: timeline.activities
      .filter((activity) => activity.visits.length === 0)
      .map((activity) => routePath(activity.lines)),
    lastVisit: centerOf(lastArea.rings[0]),
    relief: cutOutRelief(reliefImage, countryPath),
    reliefBounds,
  };
};

const loadImage = async (url: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

const cutOutRelief = (
  image: HTMLImageElement,
  countryPath: Path2D,
): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d")!;
  context.filter = "brightness(0.6) contrast(1.7)";
  context.drawImage(image, 0, 0);

  const { west, south, east, north } = reliefBounds;
  context.filter = "none";
  context.globalCompositeOperation = "destination-in";
  context.scale(canvas.width / (east - west), -canvas.height / (north - south));
  context.translate(mapOrigin.east - west, mapOrigin.north - north);
  context.fill(countryPath);
  return canvas;
};

const polygonPath = (rings: readonly number[][]): Path2D => {
  const path = new Path2D();
  for (const ring of rings) {
    addLine(path, ring, 2);
    path.closePath();
  }
  return path;
};

const routePath = (lines: readonly number[][]): Path2D => {
  const path = new Path2D();
  lines.forEach((line) => addLine(path, line, 3));
  return path;
};

const addLine = (path: Path2D, line: readonly number[], stride: number) => {
  for (let i = 0; i < line.length; i += stride) {
    const x = line[i] - mapOrigin.east;
    const y = line[i + 1] - mapOrigin.north;
    if (i === 0) {
      path.moveTo(x, y);
    } else {
      path.lineTo(x, y);
    }
  }
};

const centerOf = (ring: readonly number[]): Position => {
  const easts = ring.filter((_, index) => index % 2 === 0);
  const norths = ring.filter((_, index) => index % 2 === 1);
  return {
    east: (Math.min(...easts) + Math.max(...easts)) / 2,
    north: (Math.min(...norths) + Math.max(...norths)) / 2,
  };
};
