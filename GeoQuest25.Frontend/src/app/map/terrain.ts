import { Map } from 'mapbox-gl';

export const terrainDemSource = {
  id: 'terrain-dem',
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  attribution: '<a href="https://mapterhorn.com/attribution">© Mapterhorn</a>',
};

const smartphoneCameraDiagonalFovDegrees = 84;
const mapboxMaxVerticalFovDegrees = 60;

export interface CanvasSize {
  width: number;
  height: number;
}

export function applyTerrain(map: Map, showTerrain: boolean): void {
  map.setTerrain(showTerrain ? { source: terrainDemSource.id, exaggeration: 1 } : null);
}

export function canvasSizeOf(map: Map): CanvasSize {
  const canvas = map.getCanvas();
  return { width: canvas.clientWidth, height: canvas.clientHeight };
}

export function smartphoneCameraVerticalFovDegrees({ width, height }: CanvasSize): number {
  const halfDiagonalTan = Math.tan((smartphoneCameraDiagonalFovDegrees * Math.PI) / 360);
  const halfVerticalTan = (halfDiagonalTan * height) / Math.hypot(width, height);
  return Math.min((Math.atan(halfVerticalTan) * 360) / Math.PI, mapboxMaxVerticalFovDegrees);
}
