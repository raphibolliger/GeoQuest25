import { interpolate, interpolateColors } from "remotion";
import type { Camera, Position } from "./camera";
import type { Activity } from "./journey";
import type { Scene } from "./scene";
import { mapOrigin } from "./scene";
import { colors } from "./theme";
import { chapters, progressOf, takeSnapshot } from "./timeline";

const visitGlowSeconds = 0.9;
const regionGlowSeconds = 1.4;
const lastVisitGlowEnd = chapters.finaleStart + 1.5;

export const drawMap = (
  context: CanvasRenderingContext2D,
  scene: Scene,
  camera: Camera,
  second: number,
) => {
  const { width, height } = context.canvas;
  const pixel = camera.metersPerPixel;
  const finaleProgress = interpolate(
    second,
    [chapters.finaleStart + 0.6, chapters.finaleStart + 3.4],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = colors.background;
  context.fillRect(0, 0, width, height);

  context.setTransform(
    1 / pixel,
    0,
    0,
    -1 / pixel,
    width / 2 + (mapOrigin.east - camera.center.east) / pixel,
    height / 2 - (mapOrigin.north - camera.center.north) / pixel,
  );
  context.lineCap = "round";
  context.lineJoin = "round";

  drawUnvisitedAreas(context, scene, second);
  drawVisitedAreas(context, scene, second);
  drawRelief(context, scene);
  drawBorders(context, scene, pixel);
  dimForFinale(context, scene, finaleProgress);
  drawFinishedTours(context, scene, second, pixel, finaleProgress);
  drawOtherRoutes(context, scene, pixel, finaleProgress);
  drawCurrentTour(context, scene, second, pixel);
};

const drawRelief = (
  context: CanvasRenderingContext2D,
  { relief, reliefBounds: { west, south, east, north } }: Scene,
) => {
  context.save();
  context.globalCompositeOperation = "soft-light";
  context.scale(1, -1);
  context.drawImage(
    relief,
    west - mapOrigin.east,
    mapOrigin.north - north,
    east - west,
    north - south,
  );
  context.restore();
};

const drawUnvisitedAreas = (
  context: CanvasRenderingContext2D,
  { areas }: Scene,
  second: number,
) => {
  context.fillStyle = "#2a3347";
  areas
    .filter((area) => area.visitSecond > second)
    .forEach((area) => context.fill(area.path, "evenodd"));
};

const drawVisitedAreas = (
  context: CanvasRenderingContext2D,
  { areas, timeline }: Scene,
  second: number,
) => {
  const lastVisit = timeline.visits.at(-1)!.second;
  for (const area of areas) {
    if (area.visitSecond > second) {
      continue;
    }
    const glowEnd =
      area.visitSecond === lastVisit
        ? lastVisitGlowEnd
        : area.visitSecond + visitGlowSeconds;
    context.fillStyle = interpolateColors(
      second,
      [glowEnd - visitGlowSeconds, glowEnd - visitGlowSeconds / 2, glowEnd],
      [
        "rgba(255, 214, 64, 0.95)",
        "rgba(120, 175, 255, 0.95)",
        "rgba(37, 99, 235, 0.85)",
      ],
    );
    context.fill(area.path, "evenodd");

    const regionGlow = second - area.regionCompletedSecond;
    if (regionGlow >= 0 && regionGlow < regionGlowSeconds) {
      context.fillStyle = `rgba(255, 255, 255, ${0.55 * (1 - regionGlow / regionGlowSeconds) ** 2})`;
      context.fill(area.path, "evenodd");
    }
  }
};

const drawBorders = (
  context: CanvasRenderingContext2D,
  { areas }: Scene,
  pixel: number,
) => {
  context.strokeStyle = "rgba(190, 212, 255, 0.3)";
  context.lineWidth = 1.1 * pixel;
  areas.forEach((area) => context.stroke(area.path));
};

const dimForFinale = (
  context: CanvasRenderingContext2D,
  { countryPath }: Scene,
  finaleProgress: number,
) => {
  context.fillStyle = `rgba(7, 11, 20, ${0.6 * finaleProgress})`;
  context.fill(countryPath);
};

const drawFinishedTours = (
  context: CanvasRenderingContext2D,
  { timeline, tourPaths }: Scene,
  second: number,
  pixel: number,
  finaleProgress: number,
) => {
  context.strokeStyle = `rgba(255, 214, 64, ${0.42 + 0.3 * finaleProgress})`;
  context.lineWidth = 2.2 * pixel;
  timeline.tours.forEach((tour, index) => {
    if (tour.end <= second) {
      context.stroke(tourPaths[index]);
    }
  });
};

const drawOtherRoutes = (
  context: CanvasRenderingContext2D,
  { otherRoutePaths }: Scene,
  pixel: number,
  finaleProgress: number,
) => {
  const shownRoutes = Math.round(finaleProgress * otherRoutePaths.length);
  context.strokeStyle = "rgba(255, 226, 120, 0.45)";
  context.lineWidth = 2.4 * pixel;
  otherRoutePaths.slice(0, shownRoutes).forEach((path) => context.stroke(path));
};

const drawCurrentTour = (
  context: CanvasRenderingContext2D,
  { timeline }: Scene,
  second: number,
  pixel: number,
) => {
  const { tour: tourIndex } = takeSnapshot(timeline, second);
  if (tourIndex === undefined || second >= lastVisitGlowEnd) {
    return;
  }
  const tour = timeline.tours[tourIndex];
  const { path, head } = partialRoute(
    tour,
    tour.routeMeters * progressOf(tour, second),
  );
  for (const [lineWidth, color] of [
    [34, "rgba(255, 214, 64, 0.12)"],
    [18, "rgba(255, 214, 64, 0.28)"],
    [7, "#fff6d0"],
  ] as const) {
    context.lineWidth = lineWidth * pixel;
    context.strokeStyle = color;
    context.stroke(path);
  }
  if (head && second < timeline.tours.at(-1)!.end) {
    for (const [radius, color] of [
      [34, "rgba(255, 255, 255, 0.25)"],
      [15, "#ffffff"],
    ] as const) {
      context.fillStyle = color;
      context.beginPath();
      context.arc(head.east, head.north, radius * pixel, 0, 2 * Math.PI);
      context.fill();
    }
  }
};

const partialRoute = (
  tour: Activity,
  meters: number,
): { path: Path2D; head: Position | undefined } => {
  const path = new Path2D();
  let head: Position | undefined;
  for (const line of tour.lines) {
    if (line[2] > meters) {
      break;
    }
    for (let i = 0; i < line.length; i += 3) {
      const position = {
        east: line[i] - mapOrigin.east,
        north: line[i + 1] - mapOrigin.north,
      };
      if (i === 0) {
        path.moveTo(position.east, position.north);
        head = position;
        continue;
      }
      const reached = Math.min(
        1,
        (meters - line[i - 1]) / Math.max(1, line[i + 2] - line[i - 1]),
      );
      const previous = head!;
      head = {
        east: previous.east + (position.east - previous.east) * reached,
        north: previous.north + (position.north - previous.north) * reached,
      };
      path.lineTo(head.east, head.north);
      if (reached < 1) {
        return { path, head };
      }
    }
  }
  return { path, head };
};
