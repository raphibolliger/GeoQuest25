import type { Activity, Area, Visit } from "../journey";

export type TourVisit = Visit & { readonly isNew: boolean };

export type Tour = Pick<Activity, "date" | "sport" | "meters" | "lines"> & {
  readonly visits: readonly TourVisit[];
};

export type LongJourney = {
  readonly areas: readonly Area[];
  readonly tours: readonly Tour[];
};
