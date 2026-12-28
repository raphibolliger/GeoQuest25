import { readFileSync } from "node:fs";
import { join } from "node:path";
import { boundsOfPicture, viewOf } from "../src/long/long-camera.ts";
import { buildLongTimeline } from "../src/long/long-timeline.ts";

const journeyPath = join(import.meta.dirname, "../public/long-journey.json");
const journey = JSON.parse(readFileSync(journeyPath, "utf8"));
const views = buildLongTimeline(journey).days.map((day) => {
  const view = viewOf(day, journey);
  return { ...boundsOfPicture(view), metersPerPixel: view.metersPerPixel };
});
console.log(JSON.stringify(views));
