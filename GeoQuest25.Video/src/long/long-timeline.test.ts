import assert from "node:assert/strict";
import { test } from "node:test";
import type { Area } from "../journey";
import type { LongJourney, Tour } from "./long-journey";
import { buildLongTimeline, dayAt, metersAt, pace } from "./long-timeline.ts";

const area = (name: string): Area => ({
  name,
  country: "CH",
  canton: 19,
  isMunicipality: true,
  rings: [],
});

const tour = (
  date: string,
  meters: number,
  visits: readonly (readonly [number, number, boolean])[],
): Tour => ({
  date,
  sport: "cycling",
  meters,
  lines: [],
  visits: visits.map(([visited, at, isNew]) => ({
    area: visited,
    meters: at,
    isNew,
  })),
});

const journey: LongJourney = {
  areas: ["A", "B", "C", "D"].map(area),
  tours: [
    tour("2020-01-01", 1000, [
      [0, 0, true],
      [1, 900, true],
    ]),
    tour("2020-02-01", 5000, [
      [0, 0, false],
      [2, 2500, true],
    ]),
    tour("2020-02-01", 3000, [
      [2, 0, false],
      [3, 100, true],
    ]),
  ],
};

const timeline = buildLongTimeline(journey);

test("tours on the same date share a day and follow each other", () => {
  assert.deepEqual(
    timeline.days.map((day) => day.tours.length),
    [1, 2],
  );
  const [first, second] = timeline.days[1].tours;
  assert.equal(second.start, first.end);
});

test("tours on the same date but far apart get their own view", () => {
  const near = { ...journey.tours[1], lines: [[0, 0, 0, 9000, 0, 9000]] };
  const far = { ...near, lines: [[200_000, 0, 0, 209_000, 0, 9000]] };
  const { days, dayCount } = buildLongTimeline({
    ...journey,
    tours: [journey.tours[0], near, far],
  });
  assert.deepEqual(
    days.map((day) => [day.index, day.number]),
    [
      [0, 1],
      [1, 2],
      [2, 2],
    ],
  );
  assert.equal(dayCount, 2);
});

test("days follow each other without a gap", () => {
  const [first, second] = timeline.days;
  assert.equal(first.start, 0);
  assert.equal(second.start, first.end);
  assert.equal(second.arrival, second.start + pace.cameraMoveSeconds);
  assert.equal(timeline.end, second.end);
});

test("a tour gets time for each municipality, but never less than the minimum", () => {
  const manyVisits = Array.from(
    { length: 20 },
    (_, index) => [index, index * 10, true] as const,
  );
  const { days } = buildLongTimeline({
    areas: manyVisits.map(([index]) => area(`${index}`)),
    tours: [
      tour("2020-01-01", 1000, manyVisits),
      tour("2020-01-02", 1000, [[0, 0, false]]),
    ],
  });
  const seconds = days.map(({ tours: [{ start, end }] }) => end - start);
  assert.ok(Math.abs(seconds[0] - 20 * pace.municipalitySeconds) < 1e-9);
  assert.ok(Math.abs(seconds[1] - pace.shortestTourSeconds) < 1e-9);
});

test("the route reaches each municipality in the second it lights up", () => {
  for (const { tours } of timeline.days) {
    for (const timedTour of tours) {
      for (const visit of timedTour.visits) {
        assert.ok(
          Math.abs(metersAt(timedTour, visit.second) - visit.meters) < 1e-6,
        );
      }
      assert.ok(
        Math.abs(metersAt(timedTour, timedTour.end) - timedTour.meters) < 1e-6,
      );
      assert.equal(metersAt(timedTour, timedTour.start - 1), 0);
    }
  }
});

test("a municipality is listed once per day, with its first visit", () => {
  assert.deepEqual(
    timeline.days[1].municipalities.map(({ area: visited, isNew }) => [
      visited,
      isNew,
    ]),
    [
      [0, false],
      [2, true],
      [3, true],
    ],
  );
});

test("every new municipality counts once and the first one from the start", () => {
  assert.deepEqual(
    timeline.firstVisits.map((visit) => visit.area),
    [0, 1, 2, 3],
  );
  assert.equal(timeline.firstVisits[0].second, 0);
  assert.equal(timeline.regions.get("AG")?.visitSeconds.length, 4);
});

test("an activity without distance lights up its municipality at the start", () => {
  const { days } = buildLongTimeline({
    areas: [area("A")],
    tours: [tour("2020-01-01", 0, [[0, 0, true]])],
  });
  const [{ start, visits }] = days[0].tours;
  assert.equal(visits[0].second, start);
  assert.equal(metersAt(days[0].tours[0], start + 0.5), 0);
});

test("the last day stays after the end", () => {
  assert.equal(dayAt(timeline, 0).index, 0);
  assert.equal(dayAt(timeline, timeline.end + 10).index, 1);
});
