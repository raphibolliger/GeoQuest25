import { Map } from 'mapbox-gl';
import { mapFiles } from '../map-data';
import { applyRoutesPictures, areRoutesPicturesPublished } from './routes-pictures';

function createMap() {
  const sources: Record<string, { url: string }> = {};
  const layerIds: string[] = [];
  const map = {
    getSource: (id: string) => sources[id],
    addSource: (id: string, source: { url: string }) => (sources[id] = source),
    removeSource: (id: string) => delete sources[id],
    addLayer: ({ id }: { id: string }) => layerIds.push(id),
    removeLayer: (id: string) => layerIds.splice(layerIds.indexOf(id), 1),
  };
  return { map: map as unknown as Map, sources, layerIds };
}

describe('routes pictures', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['published', new Response(null, { headers: { 'Content-Type': 'image/webp' } }), true],
    ['missing', new Response(null, { status: 404 }), false],
    ['answered with the index page', new Response(null, { headers: { 'Content-Type': 'text/html' } }), false],
  ])('knows when they are %s', async (_, response, expected) => {
    vi.stubGlobal('fetch', () => Promise.resolve(response));
    expect(await areRoutesPicturesPublished()).toBe(expected);
  });

  it('are added once and removed again', () => {
    const { map, sources, layerIds } = createMap();
    applyRoutesPictures(map, true);
    applyRoutesPictures(map, true);
    expect(layerIds).toEqual(['routes-overview', 'routes-detail']);
    expect(sources['routes-detail'].url).toMatch(new RegExp(`/assets/routes-detail\\.webp\\?v=${mapFiles.tracksFilePrefix}$`));
    applyRoutesPictures(map, false);
    expect(layerIds).toEqual([]);
    expect(sources).toEqual({});
  });
});
