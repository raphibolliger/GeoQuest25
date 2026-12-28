import { interpolate, interpolateColors } from "remotion";
import type { Camera } from "../camera";
import { partialRoute } from "../draw-map";
import type { Bounds } from "../scene";
import { mapOrigin, reliefBounds } from "../scene";
import { colors } from "../theme";
import type { Label } from "./labels";
import { boundsOfPicture, overlap } from "./long-camera";
import type { DayScene, LongScene } from "./long-scene";
import { metersAt } from "./long-timeline";

const newGlowSeconds = 1.2;
const repeatedGlowSeconds = 0.8;
const fadeOutSeconds = 0.3;
const reliefFadeInSeconds = 0.3;
const activeLabelSeconds = 1.1;

export const drawDay = (
  context: CanvasRenderingContext2D,
  scene: LongScene,
  dayScene: DayScene,
  camera: Camera,
  second: number,
) => {
  const { width, height } = context.canvas;
  const pixel = camera.metersPerPixel;
  const { arrival, end } = dayScene.day;
  const closeness = interpolate(
    second,
    [arrival, arrival + reliefFadeInSeconds, end - fadeOutSeconds, end],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const inPicture = <Shape extends { readonly bounds: Bounds }>(
    shapes: readonly Shape[],
  ) => {
    const pictureBounds = boundsOfPicture(camera);
    return shapes.filter((shape) => overlap(shape.bounds, pictureBounds));
  };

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

  const areas = inPicture(scene.areas);
  for (const area of areas) {
    context.fillStyle =
      area.firstVisitSecond <= second ? "rgba(37, 99, 235, 0.85)" : "#2a3347";
    context.fill(area.path, "evenodd");
  }
  drawGlowingAreas(context, scene, dayScene, second);
  drawRelief(context, scene.countryRelief, reliefBounds, 1 - closeness);
  drawRelief(context, dayScene.relief, dayScene.reliefBounds, closeness);
  context.strokeStyle = "rgba(190, 212, 255, 0.35)";
  context.lineWidth = 1.6 * pixel;
  areas.forEach((area) => context.stroke(area.path));

  drawOutlinesOfDay(context, scene, dayScene, second, pixel, closeness);
  context.strokeStyle = "rgba(255, 214, 64, 0.3)";
  context.lineWidth = 3 * pixel;
  inPicture(scene.tourRoutes)
    .filter((tour) => tour.end < dayScene.day.start)
    .forEach((tour) => context.stroke(tour.path));
  drawToursOfDay(context, dayScene, second, pixel);

  context.setTransform(1, 0, 0, 1, 0, 0);
  if (second >= arrival) {
    drawLabels(context, dayScene.labels, second, end);
  }
};

const drawRelief = (
  context: CanvasRenderingContext2D,
  relief: HTMLCanvasElement,
  { west, south, east, north }: Bounds,
  opacity: number,
) => {
  if (opacity === 0) {
    return;
  }
  context.save();
  context.globalAlpha = opacity;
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

const drawGlowingAreas = (
  context: CanvasRenderingContext2D,
  { areas }: LongScene,
  { day }: DayScene,
  second: number,
) => {
  for (const visit of day.tours.flatMap((tour) => tour.visits)) {
    const glow = second - visit.second;
    const glowSeconds = visit.isNew ? newGlowSeconds : repeatedGlowSeconds;
    if (glow < 0 || glow >= glowSeconds) {
      continue;
    }
    context.fillStyle = visit.isNew
      ? interpolateColors(
          glow,
          [0, 0.4 * glowSeconds, 0.75 * glowSeconds, glowSeconds],
          [
            "rgba(255, 214, 64, 0.95)",
            "rgba(255, 214, 64, 0.85)",
            "rgba(120, 175, 255, 0.8)",
            "rgba(120, 175, 255, 0)",
          ],
        )
      : interpolateColors(
          glow,
          [0, glowSeconds],
          ["rgba(205, 222, 255, 0.6)", "rgba(205, 222, 255, 0)"],
        );
    context.fill(areas[visit.area].path, "evenodd");
  }
};

const drawOutlinesOfDay = (
  context: CanvasRenderingContext2D,
  { areas }: LongScene,
  { day }: DayScene,
  second: number,
  pixel: number,
  opacity: number,
) => {
  const reached = day.municipalities.filter((visit) => visit.second <= second);
  context.save();
  context.globalAlpha = opacity;
  for (const { area, isNew } of [
    ...reached.filter((visit) => !visit.isNew),
    ...reached.filter((visit) => visit.isNew),
  ]) {
    context.strokeStyle = isNew ? colors.gold : "rgba(225, 235, 255, 0.75)";
    context.lineWidth = (isNew ? 5 : 3) * pixel;
    context.stroke(areas[area].path);
  }
  context.restore();
};

const drawToursOfDay = (
  context: CanvasRenderingContext2D,
  { day }: DayScene,
  second: number,
  pixel: number,
) => {
  for (const tour of day.tours) {
    if (tour.start > second) {
      break;
    }
    const { path, head } = partialRoute(tour, metersAt(tour, second));
    for (const [lineWidth, color] of [
      [30, "rgba(7, 11, 20, 0.25)"],
      [18, "rgba(255, 214, 64, 0.35)"],
      [8, "#fff6d0"],
    ] as const) {
      context.lineWidth = lineWidth * pixel;
      context.strokeStyle = color;
      context.stroke(path);
    }
    if (head && second < tour.end) {
      for (const [radius, color] of [
        [36, "rgba(255, 255, 255, 0.3)"],
        [17, "#ffffff"],
      ] as const) {
        context.fillStyle = color;
        context.beginPath();
        context.arc(head.east, head.north, radius * pixel, 0, 2 * Math.PI);
        context.fill();
      }
    }
  }
};

const drawLabels = (
  context: CanvasRenderingContext2D,
  labels: readonly Label[],
  second: number,
  dayEnd: number,
) => {
  context.textAlign = "center";
  context.textBaseline = "middle";
  const isActive = (label: Label) => second < label.second + activeLabelSeconds;
  const shown = labels.filter((label) => label.second <= second);
  for (const label of [
    ...shown.filter((candidate) => !isActive(candidate)),
    ...shown.filter(isActive),
  ]) {
    const end = label.staysUntilDayEnds
      ? dayEnd
      : label.second + activeLabelSeconds;
    context.globalAlpha = interpolate(
      second,
      [label.second, label.second + 0.12, end - 0.25, end],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
    context.fillStyle = isActive(label)
      ? "rgba(7, 11, 20, 0.88)"
      : "rgba(7, 11, 20, 0.45)";
    context.beginPath();
    context.roundRect(
      label.x - label.width / 2,
      label.y - label.height / 2,
      label.width,
      label.height,
      14,
    );
    context.fill();
    context.font = label.font;
    context.fillStyle = label.isNew ? colors.gold : colors.mutedText;
    context.fillText(label.text, label.x, label.y + 3);
  }
  context.globalAlpha = 1;
};
