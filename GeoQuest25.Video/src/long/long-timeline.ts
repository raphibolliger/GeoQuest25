import type { RegionProgress } from "../timeline";
import { collectRegions } from "../timeline.ts";
import { fitInOneView } from "./long-camera.ts";
import type { LongJourney, Tour, TourVisit } from "./long-journey";

export const pace = {
  municipalitySeconds: 0.25,
  shortestTourSeconds: 1.2,
  cameraMoveSeconds: 0.8,
  lookBackSeconds: 1,
};

const evenShareOfTour = 0.5;

type Stop = { readonly meters: number; readonly second: number };

export type TimedTourVisit = TourVisit & { readonly second: number };

export type TimedTour = Omit<Tour, "visits"> & {
  readonly start: number;
  readonly end: number;
  readonly stops: readonly Stop[];
  readonly visits: readonly TimedTourVisit[];
};

export type Day = {
  readonly index: number;
  readonly number: number;
  readonly date: string;
  readonly start: number;
  readonly arrival: number;
  readonly end: number;
  readonly tours: readonly TimedTour[];
  readonly municipalities: readonly TimedTourVisit[];
};

export type LongTimeline = {
  readonly days: readonly Day[];
  readonly dayCount: number;
  readonly firstVisits: readonly { area: number; second: number }[];
  readonly regions: ReadonlyMap<string, RegionProgress>;
  readonly end: number;
};

export const buildLongTimeline = (journey: LongJourney): LongTimeline => {
  const days: Day[] = [];
  for (const tours of groupTours(journey.tours)) {
    days.push(scheduleDay(tours, days.at(-1)));
  }
  const [firstVisit, ...laterVisits] = days
    .flatMap((day) => day.municipalities)
    .filter((visit) => visit.isNew)
    .map(({ area, second }) => ({ area, second }));
  const firstVisits = [{ ...firstVisit, second: 0 }, ...laterVisits];
  return {
    days,
    dayCount: days.at(-1)!.number,
    firstVisits,
    regions: collectRegions(journey, firstVisits),
    end: days.at(-1)!.end,
  };
};

const groupTours = (tours: readonly Tour[]): Tour[][] => {
  const groups: Tour[][] = [];
  for (const tour of tours) {
    const group = groups.at(-1);
    if (
      group?.every(
        (other) => other.date === tour.date && fitInOneView(other, tour),
      )
    ) {
      group.push(tour);
    } else {
      groups.push([tour]);
    }
  }
  return groups;
};

const scheduleDay = (
  tours: readonly Tour[],
  previous: Day | undefined,
): Day => {
  const { date } = tours[0];
  const start = previous?.end ?? 0;
  const arrival = start + pace.cameraMoveSeconds;
  const timedTours: TimedTour[] = [];
  for (const tour of tours) {
    timedTours.push(scheduleTour(tour, timedTours.at(-1)?.end ?? arrival));
  }
  return {
    index: (previous?.index ?? -1) + 1,
    number: (previous?.number ?? 0) + (previous?.date === date ? 0 : 1),
    date,
    start,
    arrival,
    end: timedTours.at(-1)!.end + pace.lookBackSeconds,
    tours: timedTours,
    municipalities: withoutRepeatedAreas(
      timedTours.flatMap((tour) => tour.visits),
    ),
  };
};

const withoutRepeatedAreas = (
  visits: readonly TimedTourVisit[],
): TimedTourVisit[] => {
  const byArea = new Map<number, TimedTourVisit>();
  for (const visit of visits) {
    if (!byArea.has(visit.area)) {
      byArea.set(visit.area, visit);
    }
  }
  return [...byArea.values()];
};

const scheduleTour = (tour: Tour, start: number): TimedTour => {
  const seconds = Math.max(
    pace.shortestTourSeconds,
    pace.municipalitySeconds * tour.visits.length,
  );
  const stops = scheduleStops(tour, start, seconds);
  return {
    ...tour,
    start,
    end: start + seconds,
    stops,
    visits: tour.visits.map((visit) => ({
      ...visit,
      second: stops.find((stop) => stop.meters >= visit.meters)!.second,
    })),
  };
};

const scheduleStops = (
  { meters, visits }: Tour,
  start: number,
  seconds: number,
): Stop[] => {
  const stopMeters = [
    ...new Set([0, ...visits.map((visit) => visit.meters), meters]),
  ].sort((a, b) => a - b);
  let second = start;
  return stopMeters.map((reached, index) => {
    if (index > 0) {
      const share =
        evenShareOfTour / (stopMeters.length - 1) +
        ((1 - evenShareOfTour) * (reached - stopMeters[index - 1])) / meters;
      second += share * seconds;
    }
    return { meters: reached, second };
  });
};

export const metersAt = ({ stops }: TimedTour, second: number): number => {
  const next = stops.findIndex((stop) => stop.second > second);
  if (next === -1) {
    return stops.at(-1)!.meters;
  }
  if (next === 0) {
    return 0;
  }
  const from = stops[next - 1];
  const to = stops[next];
  return (
    from.meters +
    ((to.meters - from.meters) * (second - from.second)) /
      (to.second - from.second)
  );
};

export const dayAt = ({ days }: LongTimeline, second: number): Day =>
  days.find((day) => second < day.end) ?? days.at(-1)!;
