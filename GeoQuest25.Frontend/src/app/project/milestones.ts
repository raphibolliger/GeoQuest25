import { statistics } from '../map-data';

export function newMunicipalitiesIn(year: number): number {
  return statistics.visitsByYear.find((visits) => visits.year === year)?.municipalities ?? 0;
}

export function newMunicipalitiesUntil(lastYear: number): number {
  return statistics.visitsByYear.filter(({ year }) => year <= lastYear).reduce((sum, { municipalities }) => sum + municipalities, 0);
}
