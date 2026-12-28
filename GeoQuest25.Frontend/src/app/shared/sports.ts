export const sports = ['cycling', 'walking', 'running', 'hiking', 'snowboarding', 'crossCountrySkiing', 'swimming', 'rowing', 'other'] as const;

export type Sport = (typeof sports)[number];

export type ActivitiesBySport = Partial<Record<Sport, number>>;

export interface SportActivities {
  sport: Sport;
  activities: number;
}

export function mostFrequentFirst(activitiesBySport: ActivitiesBySport): SportActivities[] {
  return sports
    .map((sport) => ({ sport, activities: activitiesBySport[sport] ?? 0 }))
    .filter(({ activities }) => activities > 0)
    .sort((a, b) => b.activities - a.activities);
}
