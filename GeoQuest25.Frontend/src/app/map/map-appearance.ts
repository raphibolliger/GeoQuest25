export const mapboxAccessToken = 'pk.eyJ1IjoicmFwaGlib2xsaWdlciIsImEiOiJjbG1hOXF6d3cwOGtmM2ZzZzVqbHdlYzdpIn0.1ig4AVATbPkclRMLN-B_WQ';
export const lightStyleUrl = 'mapbox://styles/mapbox/light-v11';

export const switzerlandBounds: [west: number, south: number, east: number, north: number] = [5.956, 45.818, 10.492, 47.808];

export const visitedColor = '#0000FF';
export const todoColor = '#FFFFFF';
export const municipalityOpacity = 0.5;
export const municipalityBorderPaint: { 'line-color': string; 'line-width': ['interpolate', ['linear'], ['zoom'], ...number[]] } = {
  'line-color': '#0A1440',
  'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.15, 7, 0.4, 9, 1, 12, 1.5],
};

export const tracksPaint = { 'line-color': '#FFD500', 'line-width': 2.5, 'line-opacity': 0.85 };
export const routeLineLayout = { 'line-cap': 'round', 'line-join': 'round' } as const;
