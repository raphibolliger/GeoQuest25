export type Sport =
  | "cycling"
  | "walking"
  | "running"
  | "hiking"
  | "snowboarding"
  | "skiing"
  | "crossCountrySkiing"
  | "swimming"
  | "rowing";

export type Area = {
  readonly name: string;
  readonly country: "CH" | "LI" | "DE" | "IT";
  readonly canton: number | null;
  readonly isMunicipality: boolean;
  readonly rings: readonly number[][];
};

export type Visit = {
  readonly area: number;
  readonly meters: number;
};

export type Activity = {
  readonly date: string;
  readonly sport: Sport;
  readonly recordedMeters: number;
  readonly routeMeters: number;
  readonly climbMeters: number;
  readonly movingSeconds: number;
  readonly lines: readonly number[][];
  readonly visits: readonly Visit[];
};

export type Journey = {
  readonly areas: readonly Area[];
  readonly activities: readonly Activity[];
};
