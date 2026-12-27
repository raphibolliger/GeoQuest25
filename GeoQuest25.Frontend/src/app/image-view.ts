import { LngLatBoundsLike, Map } from 'mapbox-gl';

export const switzerlandBounds: LngLatBoundsLike = [5.956, 45.818, 10.492, 47.808];
export const switzerlandPaddingPixels = 60;
export const tracksLayerId = 'tracks-line';

const tracksSourceId = 'tracks';

export function isImageView(search: string): boolean {
  return new URLSearchParams(search).get('view') === 'image';
}

export function areTracksDrawn(map: Pick<Map, 'getLayer' | 'isSourceLoaded' | 'queryRenderedFeatures'>): boolean {
  return Boolean(map.getLayer(tracksLayerId)) && map.isSourceLoaded(tracksSourceId) && map.queryRenderedFeatures({ layers: [tracksLayerId] }).length > 0;
}
