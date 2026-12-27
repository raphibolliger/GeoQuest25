import { areTracksDrawn, isImageView } from './image-view';

function mapWith({ layer, sourceLoaded, drawnFeatures }: { layer: boolean; sourceLoaded: boolean; drawnFeatures: number }) {
  return {
    getLayer: () => (layer ? { id: 'tracks-line' } : undefined),
    isSourceLoaded: () => sourceLoaded,
    queryRenderedFeatures: () => Array.from({ length: drawnFeatures }, () => ({})),
  } as unknown as Parameters<typeof areTracksDrawn>[0];
}

describe('image view', () => {
  it('is only active with ?view=image', () => {
    expect(isImageView('?view=image')).toBe(true);
    expect(isImageView('?view=other')).toBe(false);
    expect(isImageView('')).toBe(false);
  });

  it('is ready once the tracks are drawn', () => {
    expect(areTracksDrawn(mapWith({ layer: true, sourceLoaded: true, drawnFeatures: 1 }))).toBe(true);
  });

  it('is not ready without tracks', () => {
    expect(areTracksDrawn(mapWith({ layer: false, sourceLoaded: true, drawnFeatures: 1 }))).toBe(false);
    expect(areTracksDrawn(mapWith({ layer: true, sourceLoaded: false, drawnFeatures: 1 }))).toBe(false);
    expect(areTracksDrawn(mapWith({ layer: true, sourceLoaded: true, drawnFeatures: 0 }))).toBe(false);
  });
});
