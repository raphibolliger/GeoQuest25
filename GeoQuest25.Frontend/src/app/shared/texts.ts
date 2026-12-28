import type { WorkflowStartResult } from '../map/workflow-dispatch';
import type { Sport } from './sports';

export interface EntryTexts {
  title: string;
  description: string;
}

export type LoadingStepName = 'app' | 'baseMap' | 'municipalities' | 'drawing';
export type MapStyleName = 'streets' | 'plain' | 'satellite' | 'water';
export type OverlayName = 'transparent' | 'terrain' | 'planned' | 'position' | 'tracks';
export type PositionProblem = 'denied' | 'unavailable' | 'timeout';
export type WorkflowStartState = 'idle' | 'starting' | WorkflowStartResult;

export interface Texts {
  pageTitles: { map: string; project: string };
  close: string;
  cancel: string;
  loading: {
    title: string;
    steps: Record<LoadingStepName, string>;
    progress: (loadedMegabytes: string, totalMegabytes: string) => string;
    retry: string;
  };
  menu: {
    open: string;
    aboutProject: string;
    progress: (visited: string, total: string) => string;
    mapStylesTitle: string;
    mapStyles: Record<MapStyleName, EntryTexts>;
    overlaysTitle: string;
    overlays: Record<OverlayName, EntryTexts>;
    moreTitle: string;
    routesPicture: EntryTexts;
    project: EntryTexts;
    updateData: EntryTexts;
    language: string;
  };
  hint: (total: string) => string;
  positionProblems: Record<PositionProblem, string>;
  municipality: {
    canton: (name: string) => string;
    countries: Partial<Record<string, string>>;
    sharedTerritory: (owners: readonly string[]) => string;
    withoutMunicipality: string;
    firstVisit: string;
    latestVisit: string;
    newMunicipalities: (count: number) => string;
    activities: string;
    notVisited: string;
    planned: string;
  };
  sports: Record<Sport, string>;
  routesPicture: { caption: (date: string | undefined) => string; description: string; openOriginal: string };
  routesSecret: { label: string; unknown: string; save: string };
  workflow: {
    title: string;
    start: string;
    retry: string;
    showProgress: string;
    messages: Record<WorkflowStartState, string>;
  };
}
