import { findRoutesImage } from './routes-image';

const lastModified = 'Sun, 27 Dec 2026 10:28:12 GMT';

function stubFetch(response: Response) {
  const fetchStub = vi.fn((_url: string, _init?: RequestInit) => Promise.resolve(response));
  vi.stubGlobal('fetch', fetchStub);
  return fetchStub;
}

describe('routes image', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is found with its version and publishing date', async () => {
    const fetchStub = stubFetch(new Response(null, { headers: { 'Content-Type': 'image/jpeg', 'Last-Modified': lastModified } }));
    const image = await findRoutesImage('example-version');
    expect(image?.url).toMatch(/\/assets\/routes-map\.jpg\?v=example-version$/);
    expect(image?.publishedAt).toEqual(new Date(lastModified));
    expect(fetchStub).toHaveBeenCalledWith(image?.url, { method: 'HEAD' });
  });

  it('is found without a publishing date', async () => {
    stubFetch(new Response(null, { headers: { 'Content-Type': 'image/jpeg' } }));
    expect(await findRoutesImage('example-version')).toEqual({ url: expect.any(String), publishedAt: undefined });
  });

  it('is missing when the file does not exist', async () => {
    stubFetch(new Response(null, { status: 404 }));
    expect(await findRoutesImage('example-version')).toBeUndefined();
  });

  it('is missing when the server answers with the index page', async () => {
    stubFetch(new Response(null, { headers: { 'Content-Type': 'text/html' } }));
    expect(await findRoutesImage('example-version')).toBeUndefined();
  });
});
