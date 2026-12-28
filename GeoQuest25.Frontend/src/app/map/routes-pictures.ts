import { Map, RasterLayerSpecification } from 'mapbox-gl';
import { mapFiles } from '../map-data';
import { routesPictures, switzerlandBounds, tracksPaint } from './map-appearance';

export const routesHiddenFromZoom = 11;

const opacity = tracksPaint['line-opacity'];
const [west, south, east, north] = switzerlandBounds;
const corners: [[number, number], [number, number], [number, number], [number, number]] = [
  [west, north],
  [east, north],
  [east, south],
  [west, south],
];

const layers: { id: string; fileName: string; paint: RasterLayerSpecification['paint'] }[] = [
  {
    id: 'routes-overview',
    fileName: routesPictures.overview.fileName,
    paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 7.75, opacity, 8, 0] },
  },
  {
    id: 'routes-detail',
    fileName: routesPictures.detail.fileName,
    paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 7.5, 0, 7.75, opacity, 10.5, opacity, routesHiddenFromZoom, 0] },
  },
];

export async function areRoutesPicturesPublished(): Promise<boolean> {
  const response = await fetch(pictureUrl(routesPictures.overview.fileName), { method: 'HEAD' });
  return response.ok && response.headers.get('Content-Type')?.startsWith('image/') === true;
}

export function applyRoutesPictures(map: Map, areShown: boolean): void {
  for (const { id, fileName, paint } of layers) {
    const isOnMap = map.getSource(id) !== undefined;
    if (areShown && !isOnMap) {
      map.addSource(id, { type: 'image', url: pictureUrl(fileName), coordinates: corners });
      map.addLayer({ id, source: id, type: 'raster', maxzoom: routesHiddenFromZoom, paint }, 'routes-end');
    } else if (!areShown && isOnMap) {
      map.removeLayer(id);
      map.removeSource(id);
    }
  }
}

function pictureUrl(fileName: string): string {
  return new URL(`assets/${fileName}?v=${mapFiles.tracksFilePrefix}`, document.baseURI).href;
}
