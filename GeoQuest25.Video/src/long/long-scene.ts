import type { Camera } from "../camera";
import type { Bounds } from "../scene";
import {
  cutOutRelief,
  loadImage,
  polygonPath,
  reliefBounds,
  routePath,
} from "../scene";
import { waitForFont } from "../theme";
import type { Label } from "./labels";
import { placeLabels } from "./labels";
import {
  boundsOfPicture,
  boxAround,
  moveCamera,
  overlap,
  viewOf,
} from "./long-camera";
import type { LongJourney } from "./long-journey";
import type { Day, LongTimeline } from "./long-timeline";
import { buildLongTimeline } from "./long-timeline";

export type ShapeOnMap = { readonly path: Path2D; readonly bounds: Bounds };

export type LongScene = {
  readonly journey: LongJourney;
  readonly timeline: LongTimeline;
  readonly areas: readonly (ShapeOnMap & { firstVisitSecond: number })[];
  readonly tourRoutes: readonly (ShapeOnMap & { readonly end: number })[];
  readonly countryPath: Path2D;
  readonly countryRelief: HTMLCanvasElement;
  readonly views: readonly Camera[];
};

export type DayScene = {
  readonly day: Day;
  readonly labels: readonly Label[];
  readonly relief: HTMLCanvasElement;
  readonly reliefBounds: Bounds;
};

export const loadLongJourney = (url: string): Promise<LongJourney> =>
  fetch(url).then((response) => response.json() as Promise<LongJourney>);

export const loadLongScene = async (
  journeyUrl: string,
  reliefUrl: string,
): Promise<LongScene> => {
  const [journey, reliefImage] = await Promise.all([
    loadLongJourney(journeyUrl),
    loadImage(reliefUrl),
    waitForFont(),
  ]);
  const timeline = buildLongTimeline(journey);
  const firstVisitSeconds = new Map(
    timeline.firstVisits.map(({ area, second }) => [area, second]),
  );
  const areas = journey.areas.map(({ rings }, index) => ({
    path: polygonPath(rings),
    bounds: boxAround(rings, 2),
    firstVisitSecond: firstVisitSeconds.get(index) ?? Infinity,
  }));
  const countryPath = new Path2D();
  areas.forEach((area) => countryPath.addPath(area.path));
  return {
    journey,
    timeline,
    areas,
    tourRoutes: timeline.days
      .flatMap((day) => day.tours)
      .map(({ lines, end }) => ({
        path: routePath(lines),
        bounds: boxAround(lines, 3),
        end,
      })),
    countryPath,
    countryRelief: cutOutRelief(reliefImage, countryPath, reliefBounds),
    views: timeline.days.map((day) => viewOf(day, journey)),
  };
};

export const loadDayScene = async (
  scene: LongScene,
  day: Day,
  reliefUrl: string,
): Promise<DayScene> => {
  const view = scene.views[day.index];
  const bounds = boundsOfPicture(view);
  const areasInPicture = new Path2D();
  scene.areas
    .filter((area) => overlap(area.bounds, bounds))
    .forEach((area) => areasInPicture.addPath(area.path));
  return {
    day,
    labels: placeLabels(
      document.createElement("canvas").getContext("2d")!,
      day,
      scene.journey,
      view,
    ),
    relief: cutOutRelief(await loadImage(reliefUrl), areasInPicture, bounds),
    reliefBounds: bounds,
  };
};

export const cameraOn = (
  { views }: LongScene,
  { index, start, arrival }: Day,
  second: number,
): Camera => {
  if (index === 0 || second >= arrival) {
    return views[index];
  }
  const progress = (second - start) / (arrival - start);
  const eased =
    progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2;
  return moveCamera(views[index - 1], views[index], eased);
};
