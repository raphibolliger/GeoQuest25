import type { Activity, Journey, Sport } from "./journey";
import { liechtensteinCode, regionNames, regionOf } from "./regions.ts";

export const chapters = {
  firstMunicipalityStart: 4,
  journeyStart: 7.5,
  journeyEnd: 64.5,
  finaleStart: 68,
  worldStart: 72.5,
  summaryStart: 77.5,
  end: 90.5,
};

const firstVisitSecond = chapters.firstMunicipalityStart + 0.6;

const slowdownAtBothEnds = 0.6;
const tourWeight = 3;
const otherActivityWeight = 0.1;
const calloutSeconds = 1.7;

export type TimedActivity = Activity & {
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

export type Highlight = {
  readonly date: string;
  readonly title: string;
  readonly text: string;
};

export type Callout = Highlight & {
  readonly start: number;
  readonly end: number;
};

export type Spotlight = Highlight & {
  readonly headline: string;
  readonly area: number;
  readonly start: number;
  readonly end: number;
};

export type Timeline = {
  readonly activities: readonly TimedActivity[];
  readonly tours: readonly TimedActivity[];
  readonly visits: readonly TimedVisit[];
  readonly regions: ReadonlyMap<string, RegionProgress>;
  readonly callouts: readonly Callout[];
  readonly spotlights: readonly Spotlight[];
};

export type Snapshot = {
  readonly visitedCount: number;
  readonly activityCount: number;
  readonly date: string | undefined;
  readonly tour: number | undefined;
  readonly kilometers: number;
  readonly climbMeters: number;
  readonly movingHours: number;
  readonly activitiesBySport: ReadonlyMap<Sport, number>;
};

export const buildTimeline = (journey: Journey): Timeline => {
  const activities = scheduleActivities(journey.activities);
  const tours = activities.filter((activity) => activity.visits.length > 0);
  const visits = scheduleVisits(tours);
  const regions = collectRegions(journey, visits);
  return {
    activities,
    tours,
    visits,
    regions,
    callouts: findCallouts(activities, tours, visits, regions),
    spotlights: findSpotlights(journey, tours, visits),
  };
};

const scheduleActivities = (
  activities: readonly Activity[],
): TimedActivity[] => {
  const weights = activities.map(({ visits }) =>
    visits.length > 0 ? tourWeight + visits.length : otherActivityWeight,
  );
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let weightBefore = 0;
  return activities.map((activity, index) => {
    const start = secondAt(weightBefore / totalWeight);
    weightBefore += weights[index];
    const end = secondAt(Math.min(1, weightBefore / totalWeight));
    return { ...activity, start, end };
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

const scheduleVisits = (tours: readonly TimedActivity[]): TimedVisit[] => {
  const [firstVisit, ...laterVisits] = tours.flatMap((tour, index) =>
    tour.visits.map((visit) => ({
      area: visit.area,
      tour: index,
      second:
        tour.start +
        (tour.end - tour.start) *
          (tour.meters === 0 ? 1 : visit.meters / tour.meters),
    })),
  );
  return [{ ...firstVisit, second: firstVisitSecond }, ...laterVisits];
};

const findSpotlights = (
  { areas }: Journey,
  tours: readonly TimedActivity[],
  visits: readonly TimedVisit[],
): Spotlight[] => {
  const describe = ({ area, tour }: TimedVisit) => ({
    area,
    date: tours[tour].date,
    text: areas[area].name,
  });
  return [
    {
      ...describe(visits[0]),
      title: "Erste Gemeinde",
      headline: "Die erste Gemeinde",
      start: chapters.firstMunicipalityStart,
      end: chapters.journeyStart,
    },
    {
      ...describe(visits.at(-1)!),
      title: "Letzte Gemeinde",
      headline: "Die letzte Gemeinde",
      start: chapters.journeyEnd,
      end: chapters.finaleStart,
    },
  ];
};

export const collectRegions = (
  journey: Pick<Journey, "areas">,
  visits: readonly Pick<TimedVisit, "area" | "second">[],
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
  activities: readonly TimedActivity[],
  tours: readonly TimedActivity[],
  visits: readonly TimedVisit[],
  regions: ReadonlyMap<string, RegionProgress>,
): Callout[] => {
  const recordDay = findRecordDay(activities);
  const longestTour = activities.reduce((longest, activity) =>
    activity.meters > longest.meters ? activity : longest,
  );
  const [firstRegion] = [...regions]
    .map(([region, progress]) => ({ region, second: completionOf(progress) }))
    .filter(({ second }) => second !== undefined)
    .sort((a, b) => a.second! - b.second!);
  const liechtenstein = regions.get(liechtensteinCode);
  const visitAt = (second: number | undefined) => {
    const visit = visits.find((candidate) => candidate.second === second);
    return visit && { start: visit.second, date: tours[visit.tour].date };
  };

  const candidates = [
    firstRegion && {
      ...visitAt(firstRegion.second),
      title: "Erster Kanton komplett",
      text: regionNames[firstRegion.region],
    },
    {
      start: longestTour.start,
      date: longestTour.date,
      title: "Längste Tour",
      text: `${Math.round(longestTour.meters / 1000)} km an einem Tag`,
    },
    {
      start: recordDay.start,
      date: recordDay.date,
      title: "Rekordtag",
      text: `${recordDay.visits} neue Gemeinden`,
    },
    liechtenstein && {
      ...visitAt(completionOf(liechtenstein)),
      title: "Auch komplett",
      text: regionNames[liechtensteinCode],
    },
  ];
  return withoutOverlap(
    candidates.filter((callout) => callout?.start !== undefined) as Omit<
      Callout,
      "end"
    >[],
  );
};

const findRecordDay = (
  activities: readonly TimedActivity[],
): { date: string; start: number; visits: number } => {
  const days = new Map<
    string,
    { date: string; start: number; visits: number }
  >();
  for (const { date, start, visits } of activities) {
    const day = days.get(date);
    days.set(date, {
      date,
      start: day?.visits ? day.start : start,
      visits: (day?.visits ?? 0) + visits.length,
    });
  }
  return [...days.values()].reduce((record, day) =>
    day.visits > record.visits ? day : record,
  );
};

export const visitsByYear = ({
  tours,
}: Timeline): { year: number; visits: number }[] => {
  const firstYear = Number(tours[0].date.slice(0, 4));
  const lastYear = Number(tours.at(-1)!.date.slice(0, 4));
  return Array.from({ length: lastYear - firstYear + 1 }, (_, index) => ({
    year: firstYear + index,
    visits: tours
      .filter((tour) => tour.date.startsWith(`${firstYear + index}-`))
      .reduce((sum, tour) => sum + tour.visits.length, 0),
  }));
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

export const progressOf = (
  { start, end }: TimedActivity,
  second: number,
): number => Math.min(1, Math.max(0, (second - start) / (end - start)));

export const takeSnapshot = (timeline: Timeline, second: number): Snapshot => {
  const { activities, tours, visits } = timeline;
  const started = activities.filter((activity) => activity.start <= second);
  const activitiesBySport = new Map<Sport, number>();
  let meters = 0;
  let climbMeters = 0;
  let movingSeconds = 0;
  for (const activity of started) {
    const progress = progressOf(activity, second);
    meters += activity.meters * progress;
    climbMeters += activity.climbMeters * progress;
    movingSeconds += activity.movingSeconds * progress;
    activitiesBySport.set(
      activity.sport,
      (activitiesBySport.get(activity.sport) ?? 0) + 1,
    );
  }
  const startedTours = tours.filter((tour) => tour.start <= second).length;
  return {
    visitedCount: countUntil(
      visits.map((visit) => visit.second),
      second,
    ),
    activityCount: started.length,
    date: started.at(-1)?.date,
    tour: startedTours === 0 ? undefined : startedTours - 1,
    kilometers: meters / 1000,
    climbMeters,
    movingHours: movingSeconds / 3600,
    activitiesBySport,
  };
};

export const sportsByActivities = (timeline: Timeline): Sport[] => {
  const { activitiesBySport } = takeSnapshot(timeline, chapters.end);
  return [...activitiesBySport.keys()].sort(
    (a, b) => activitiesBySport.get(b)! - activitiesBySport.get(a)!,
  );
};
