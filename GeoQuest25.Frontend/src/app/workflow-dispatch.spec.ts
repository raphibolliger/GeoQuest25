import { decryptDispatchToken, dispatchTokenFileName, startWorkflow } from './workflow-dispatch';

const routesSecret = 'example-routes-secret';
const dispatchToken = 'example-dispatch-token';
const fileWrittenByProcessing = {
  name: 'dispatch-079f65ffcb770845208fff4610ea1f8d4fcd6a49263f07ac813e974d4c665715.json',
  content: {
    iterations: 600000,
    salt: '2Fg/dNGfcgNIumq6qUyemg==',
    iv: 'tf6Xcf2gIAXw4kwj',
    ciphertext: 'N8Qr1DLhMzR2atTjmuhsHODyGfGqa68U6lPHhqbr/c80fzK//ZE=',
  },
};

const encryptedTokenResponse = () => new Response(JSON.stringify(fileWrittenByProcessing.content));

function stubFetch(tokenFile: () => Response, gitHub: () => Response) {
  const fetchStub = vi.fn((url: string, _init?: RequestInit) => Promise.resolve().then(() => (url.startsWith('https://api.github.com/') ? gitHub() : tokenFile())));
  vi.stubGlobal('fetch', fetchStub);
  return fetchStub;
}

describe('workflow dispatch', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('derives the file name the processing pipeline writes', async () => {
    expect(await dispatchTokenFileName(routesSecret)).toBe(fileWrittenByProcessing.name);
  });

  it('decrypts the token the processing pipeline encrypted', async () => {
    expect(await decryptDispatchToken(fileWrittenByProcessing.content, routesSecret)).toBe(dispatchToken);
  });

  it('does not decrypt with another secret', async () => {
    await expect(decryptDispatchToken(fileWrittenByProcessing.content, 'other-secret')).rejects.toThrow();
  });

  it('starts the workflow on main and stores nothing', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const fetchStub = stubFetch(encryptedTokenResponse, () => new Response(null, { status: 204 }));

    expect(await startWorkflow(routesSecret)).toBe('started');

    const [url, init] = fetchStub.mock.calls[1];
    expect(url).toBe('https://api.github.com/repos/raphibolliger/GeoQuest25/actions/workflows/run-processing.yml/dispatches');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({ Authorization: `Bearer ${dispatchToken}` });
    expect(init?.body).toBe('{"ref":"main"}');
    expect(setItem).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'token-rejected'],
    [403, 'forbidden'],
    [404, 'workflow-not-found'],
    [422, 'failed'],
    [429, 'forbidden'],
    [500, 'failed'],
  ])('maps GitHub status %i to %s', async (status, result) => {
    stubFetch(encryptedTokenResponse, () => new Response(null, { status }));
    expect(await startWorkflow(routesSecret)).toBe(result);
  });

  it('reports an unreachable GitHub', async () => {
    stubFetch(encryptedTokenResponse, () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await startWorkflow(routesSecret)).toBe('connection-failed');
  });

  it.each([
    ['a missing file', () => new Response(null, { status: 404 })],
    ['the index.html fallback of the dev server', () => new Response('<!doctype html>')],
  ])('treats %s as a missing token without calling GitHub', async (_description, tokenFile) => {
    const fetchStub = stubFetch(tokenFile, () => new Response(null, { status: 204 }));
    expect(await startWorkflow(routesSecret)).toBe('token-missing');
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it('reports a damaged file without calling GitHub', async () => {
    const damaged = { ...fileWrittenByProcessing.content, iv: 'AAAAAAAAAAAAAAAA' };
    const fetchStub = stubFetch(
      () => new Response(JSON.stringify(damaged)),
      () => new Response(null, { status: 204 }),
    );
    expect(await startWorkflow(routesSecret)).toBe('token-undecryptable');
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });
});
