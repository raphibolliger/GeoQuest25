import assert from "node:assert/strict";
import { test } from "node:test";
import type { Activity, Area, Journey } from "./journey.ts";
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

const activity = (
  date: string,
  areas: number[],
  routeMeters = 10_000,
): Activity => ({
  date,
  sport: "cycling",
  recordedMeters: routeMeters + 1000,
  routeMeters,
  climbMeters: 100,
  movingSeconds: 1800,
  lines: [],
  visits: areas.map((index, position) => ({
    area: index,
    meters: (routeMeters * (position + 1)) / (areas.length + 1),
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
  activities: [
    activity("2017-04-06", [2, 3]),
    { ...activity("2018-05-01", []), sport: "swimming" },
    activity("2020-01-01", [4]),
    activity("2020-01-01", [0]),
    activity("2024-01-01", [1], 50_000),
    { ...activity("2026-01-01", [5]), sport: "skiing" },
  ],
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

test("shows the activities one after the other between title and finale", () => {
  assert.ok(
    Math.abs(timeline.activities[0].start - chapters.journeyStart) < 1e-9,
  );
  assert.ok(
    Math.abs(timeline.activities.at(-1)!.end - chapters.journeyEnd) < 1e-9,
  );
  timeline.activities
    .slice(1)
    .forEach((next, index) =>
      assert.equal(next.start, timeline.activities[index].end),
    );
});

test("counts nothing before the first tour and everything after the last one", () => {
  assert.equal(takeSnapshot(timeline, 0).visitedCount, 0);
  const finished = takeSnapshot(timeline, chapters.finaleStart);
  assert.equal(finished.visitedCount, journey.areas.length);
  assert.equal(finished.date, "2026-01-01");
});

test("counts all activities, also those without a new area", () => {
  const finished = takeSnapshot(timeline, chapters.finaleStart);
  assert.equal(finished.activityCount, journey.activities.length);
  assert.equal(finished.kilometers, 106);
  assert.deepEqual(
    [...finished.activitiesBySport],
    [
      ["cycling", 4],
      ["swimming", 1],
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
