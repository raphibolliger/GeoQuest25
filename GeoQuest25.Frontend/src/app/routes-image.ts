const routesImagePath = 'assets/routes-map.jpg';

export interface RoutesImage {
  url: string;
  publishedAt: Date | undefined;
}

export async function findRoutesImage(version: string): Promise<RoutesImage | undefined> {
  const url = new URL(`${routesImagePath}?v=${version}`, document.baseURI).href;
  const response = await fetch(url, { method: 'HEAD' });
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) {
    return undefined;
  }
  const lastModified = response.headers.get('Last-Modified');
  return { url, publishedAt: lastModified ? new Date(lastModified) : undefined };
}
