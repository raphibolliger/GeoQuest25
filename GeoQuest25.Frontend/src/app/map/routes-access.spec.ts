import { TestBed } from '@angular/core/testing';
import { mapFiles } from '../map-data';
import { RoutesAccess } from './routes-access';

const secret = 'example-routes-secret';
const secretHash = '0d80e04872488f53fb49cba68517f5525548ccf0fb581ad8d84a253e08e97c8a';
const storageKey = 'routesSecret';

function stubPublishedTracks(): void {
  const tracksPath = `/assets/${mapFiles.tracksFilePrefix}-${secretHash}.pmtiles`;
  vi.stubGlobal('fetch', (url: string) => Promise.resolve(new Response(url.endsWith(tracksPath) ? 'PMTiles' : '<!doctype html>')));
}

async function createAccess(): Promise<RoutesAccess> {
  const access = TestBed.inject(RoutesAccess);
  await vi.waitFor(() => expect(access.state()).not.toBe('checking'));
  return access;
}

describe('RoutesAccess', () => {
  beforeEach(stubPublishedTracks);

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('is locked without a secret', async () => {
    const access = await createAccess();
    expect(access.state()).toBe('locked');
    expect(access.tracksUrl()).toBeUndefined();
    expect(access.plannedRoutesUrl()).toBeUndefined();
  });

  it('offers the pictures only while it is locked', async () => {
    vi.stubGlobal('fetch', (url: string) =>
      Promise.resolve(
        url.includes('routes-overview') ? new Response(null, { headers: { 'Content-Type': 'image/webp' } }) : new Response(url.includes(secretHash) ? 'PMTiles' : ''),
      ),
    );
    const access = await createAccess();
    await vi.waitFor(() => expect(access.offersPictures()).toBe(true));
    await access.unlock(secret);
    expect(access.offersPictures()).toBe(false);
  });

  it('unlocks with the secret of the address and remembers it', async () => {
    window.history.replaceState(null, '', `/?routes=${secret}`);
    const access = await createAccess();
    expect(access.state()).toBe('unlocked');
    expect(localStorage.getItem(storageKey)).toBe(secret);
  });

  it('unlocks with the remembered secret', async () => {
    localStorage.setItem(storageKey, secret);
    expect((await createAccess()).state()).toBe('unlocked');
  });

  it('forgets a secret that no longer works', async () => {
    localStorage.setItem(storageKey, 'old-secret');
    expect((await createAccess()).state()).toBe('locked');
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it('unlocks with an entered secret only if it is correct', async () => {
    const access = await createAccess();
    expect(await access.unlock('')).toBe(false);
    expect(await access.unlock('wrong')).toBe(false);
    expect(access.state()).toBe('locked');
    expect(await access.unlock(secret)).toBe(true);
    expect(access.state()).toBe('unlocked');
    expect(access.plannedRoutesUrl()).toMatch(new RegExp(`/assets/${mapFiles.plannedRoutesFilePrefix}-${secretHash}\\.geojson$`));
    expect(localStorage.getItem(storageKey)).toBe(secret);
  });
});
