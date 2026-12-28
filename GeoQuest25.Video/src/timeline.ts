import type { Journey, Sport, Tour } from "./journey";
import { liechtensteinCode, regionNames, regionOf } from "./regions.ts";

export const chapters = {
  journeyStart: 4,
  journeyEnd: 61,
  finaleStart: 64.5,
  worldStart: 69,
  summaryStart: 74,
  end: 82,
};

const slowdownAtBothEnds = 0.6;
const tourWeight = 3;
const calloutSeconds = 1.7;

export type TimedTour = Tour & {
  readonly start: number;
  readonly end: number;
};

export type TimedVisit = {
  readonly area: number;
  readonly tour: number;
  readonly second: number;
};

export type RegionProgress = {
  readonly total: number;
  readonly visitSeconds: readonly number[];
};

export type Callout = {
  readonly start: number;
  readonly end: number;
  readonly title: string;
  readonly text: string;
};

export type Timeline = {
  readonly tours: readonly TimedTour[];
  readonly visits: readonly TimedVisit[];
  readonly regions: ReadonlyMap<string, RegionProgress>;
  readonly callouts: readonly Callout[];
};

export type Snapshot = {
  readonly visitedCount: number;
  readonly startedTours: number;
  readonly currentTour: number | undefined;
  readonly currentMeters: number;
  readonly meters: number;
  readonly climbMeters: number;
  readonly movingSeconds: number;
  readonly toursBySport: ReadonlyMap<Sport, number>;
};

export const buildTimeline = (journey: Journey): Timeline => {
  const tours = scheduleTours(journey.tours);
  const visits = tours.flatMap((tour, index) =>
    tour.visits.map((visit) => ({
      area: visit.area,
      tour: index,
      second:
        tour.start +
        (tour.end - tour.start) *
          (tour.meters === 0 ? 1 : visit.meters / tour.meters),
    })),
  );
  const regions = collectRegions(journey, visits);
  return { tours, visits, regions, callouts: findCallouts(tours, regions) };
};

const scheduleTours = (tours: readonly Tour[]): TimedTour[] => {
  const weights = tours.map((tour) => tourWeight + tour.visits.length);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let weightBefore = 0;
  return tours.map((tour, index) => {
    const start = secondAt(weightBefore / totalWeight);
    weightBefore += weights[index];
    return { ...tour, start, end: secondAt(weightBefore / totalWeight) };
  });
};

const secondAt = (progress: number): number => {
  const slowAtBothEnds = 0.5 - Math.sin(Math.asin(1 - 2 * progress) / 3);
  const eased = progress + slowdownAtBothEnds * (slowAtBothEnds - progress);
  return (
    chapters.journeyStart +
    eased * (chapters.journeyEnd - chapters.journeyStart)
  );
};

const collectRegions = (
  journey: Journey,
  visits: readonly TimedVisit[],
): Map<string, RegionProgress> => {
  const totals = new Map<string, number>();
  for (const area of journey.areas) {
    const region = regionOf(area);
    if (region) {
      totals.set(region, (totals.get(region) ?? 0) + 1);
    }
  }
  return new Map(
    [...totals].map(([region, total]) => [
      region,
      {
        total,
        visitSeconds: visits
          .filter((visit) => regionOf(journey.areas[visit.area]) === region)
          .map((visit) => visit.second),
      },
    ]),
  );
};

export const completionOf = (region: RegionProgress): number | undefined =>
  region.visitSeconds.length === region.total
    ? region.visitSeconds[region.total - 1]
    : undefined;

const findCallouts = (
  tours: readonly TimedTour[],
  regions: ReadonlyMap<string, RegionProgress>,
): Callout[] => {
  const recordDay = findRecordDay(tours);
  const longestTour = tours.reduce((longest, tour) =>
    tour.meters > longest.meters ? tour : longest,
  );
  const [firstRegion] = [...regions]
    .map(([region, progress]) => ({ region, second: completionOf(progress) }))
    .filter(({ second }) => second !== undefined)
    .sort((a, b) => a.second! - b.second!);
  const liechtenstein = regions.get(liechtensteinCode);

  const candidates = [
    firstRegion && {
      start: firstRegion.second!,
      title: "Erster Kanton komplett",
      text: regionNames[firstRegion.region],
    },
    {
      start: longestTour.start,
      title: "Längste Tour",
      text: `${Math.round(longestTour.meters / 1000)} km an einem Tag`,
    },
    {
      start: recordDay.start,
      title: "Rekordtag",
      text: `${recordDay.visits} neue Gemeinden`,
    },
    liechtenstein && {
      start: completionOf(liechtenstein) ?? Infinity,
      title: "Auch komplett",
      text: regionNames[liechtensteinCode],
    },
  ];
  return withoutOverlap(
    candidates.filter(
      (callout) => callout !== undefined && callout.start < Infinity,
    ) as Omit<Callout, "end">[],
  );
};

const findRecordDay = (
  tours: readonly TimedTour[],
): { start: number; visits: number } => {
  const days = new Map<string, { start: number; visits: number }>();
  for (const tour of tours) {
    const day = days.get(tour.date) ?? { start: tour.start, visits: 0 };
    days.set(tour.date, {
      start: day.start,
      visits: day.visits + tour.visits.length,
    });
  }
  return [...days.values()].reduce((record, day) =>
    day.visits > record.visits ? day : record,
  );
};

const withoutOverlap = (callouts: Omit<Callout, "end">[]): Callout[] => {
  let previousEnd = 0;
  return [...callouts]
    .sort((a, b) => a.start - b.start)
    .map((callout) => {
      const start = Math.max(callout.start, previousEnd);
      previousEnd = start + calloutSeconds;
      return { ...callout, start, end: previousEnd };
    });
};

export const countUntil = (
  sortedSeconds: readonly number[],
  second: number,
): number => {
  let low = 0;
  let high = sortedSeconds.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sortedSeconds[middle] <= second) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
};

export const takeSnapshot = (timeline: Timeline, second: number): Snapshot => {
  const { tours, visits } = timeline;
  const started = tours.filter((tour) => tour.start <= second);
  const toursBySport = new Map<Sport, number>();
  let meters = 0;
  let climbMeters = 0;
  let movingSeconds = 0;
  let currentMeters = 0;
  for (const tour of started) {
    const progress = Math.min(
      1,
      (second - tour.start) / (tour.end - tour.start),
    );
    currentMeters = tour.meters * progress;
    meters += currentMeters;
    climbMeters += tour.climbMeters * progress;
    movingSeconds += tour.movingSeconds * progress;
    toursBySport.set(tour.sport, (toursBySport.get(tour.sport) ?? 0) + 1);
  }
  return {
    visitedCount: countUntil(
      visits.map((visit) => visit.second),
      second,
    ),
    startedTours: started.length,
    currentTour: started.length === 0 ? undefined : started.length - 1,
    currentMeters,
    meters,
    climbMeters,
    movingSeconds,
    toursBySport,
  };
};

export const sportsByTours = (timeline: Timeline): Sport[] => {
  const { toursBySport } = takeSnapshot(timeline, chapters.end);
  return [...toursBySport.keys()].sort(
    (a, b) => toursBySport.get(b)! - toursBySport.get(a)!,
  );
};
