import assert from "node:assert/strict";
import { test } from "node:test";
import type { Area, Journey, Tour } from "./journey.ts";
import {
  buildTimeline,
  chapters,
  completionOf,
  takeSnapshot,
} from "./timeline.ts";

const area = (name: string, canton: number | null = 1): Area => ({
  name,
  country: canton === null ? "LI" : "CH",
  canton,
  isMunicipality: true,
  rings: [],
});

const tour = (date: string, areas: number[], meters = 10_000): Tour => ({
  date,
  sport: "cycling",
  meters,
  climbMeters: 100,
  movingSeconds: 1800,
  lines: [],
  visits: areas.map((index, position) => ({
    area: index,
    meters: (meters * (position + 1)) / (areas.length + 1),
  })),
});

const journey: Journey = {
  areas: [
    area("A"),
    area("B"),
    area("C", 2),
    area("D", 2),
    area("E", null),
    area("F"),
  ],
  tours: [
    tour("2017-04-06", [2, 3]),
    tour("2020-01-01", [4]),
    tour("2020-01-01", [0]),
    tour("2024-01-01", [1], 50_000),
    { ...tour("2026-01-01", [5]), sport: "skiing" },
  ],
  otherRoutes: [],
  total: {
    firstYear: 2017,
    activities: 9,
    activitiesBySport: [],
    kilometers: 123,
  },
};
const timeline = buildTimeline(journey);

test("marks every area exactly once and in the recorded order", () => {
  assert.deepEqual(
    timeline.visits.map((visit) => visit.area),
    [2, 3, 4, 0, 1, 5],
  );
  const seconds = timeline.visits.map((visit) => visit.second);
  assert.deepEqual(
    seconds,
    [...seconds].sort((a, b) => a - b),
  );
});

test("shows the tours one after the other between title and finale", () => {
  assert.ok(Math.abs(timeline.tours[0].start - chapters.journeyStart) < 1e-9);
  assert.ok(Math.abs(timeline.tours.at(-1)!.end - chapters.journeyEnd) < 1e-9);
  timeline.tours
    .slice(1)
    .forEach((next, index) =>
      assert.equal(next.start, timeline.tours[index].end),
    );
});

test("counts nothing before the first tour and everything after the last one", () => {
  assert.equal(takeSnapshot(timeline, 0).visitedCount, 0);
  const finished = takeSnapshot(timeline, chapters.finaleStart);
  assert.equal(finished.visitedCount, journey.areas.length);
  assert.equal(finished.startedTours, journey.tours.length);
  assert.equal(finished.meters, 90_000);
  assert.deepEqual(
    [...finished.toursBySport],
    [
      ["cycling", 4],
      ["skiing", 1],
    ],
  );
});

test("knows when a region is complete", () => {
  assert.equal(
    completionOf(timeline.regions.get("BE")!),
    timeline.visits[1].second,
  );
  assert.equal(completionOf({ total: 2, visitSeconds: [5] }), undefined);
});

test("shows the highlights one at a time", () => {
  const { callouts } = timeline;
  assert.deepEqual(
    callouts.map((callout) => callout.title).sort(),
    [
      "Auch komplett",
      "Erster Kanton komplett",
      "Längste Tour",
      "Rekordtag",
    ].sort(),
  );
  callouts
    .slice(1)
    .forEach((callout, index) =>
      assert.ok(callout.start >= callouts[index].end),
    );
});
