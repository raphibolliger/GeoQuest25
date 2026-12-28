import { ActivitiesBySport, Sport } from '../shared/sports';

interface Area {
  name: string;
  country: string;
  canton?: number;
  owners?: string[];
}

export interface VisitedMunicipality extends Area {
  firstVisit: string;
  lastVisit: string;
  firstTour: { sport: Sport; kilometers: number; newMunicipalities: number };
  activities: ActivitiesBySport;
}

export type TodoMunicipality = Area;

export type Municipality = VisitedMunicipality | TodoMunicipality;

export interface PlannedRoutes extends GeoJSON.FeatureCollection {
  municipalities: string[];
}

export type MunicipalityCollection<Properties extends Municipality> = GeoJSON.FeatureCollection<GeoJSON.Geometry, Properties>;

export function isVisited(municipality: Municipality): municipality is VisitedMunicipality {
  return 'firstVisit' in municipality;
}
