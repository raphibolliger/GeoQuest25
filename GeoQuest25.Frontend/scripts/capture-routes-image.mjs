import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { cp, mkdtemp, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const builtSite = resolve(process.argv[2] ?? fileURLToPath(new URL('../dist/geo-quest25/browser', import.meta.url)));
const imagePath = join(builtSite, 'assets/routes-map.jpg');
const imageSize = { width: 1920, height: 1080 };
const jpegQuality = 80;
const drawingTimeoutMs = 120_000;
const softwareRenderingArgs = ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'];
const contentTypes = {
  '.css': 'text/css',
  '.geojson': 'application/geo+json',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

let currentStep = '';

async function step(name, action) {
  currentStep = name;
  const startedAt = Date.now();
  const result = await action();
  console.log(`${name}: ${((Date.now() - startedAt) / 1000).toFixed(1)} s`);
  return result;
}

async function copySiteUnlockedBy(secret, siteCopy) {
  await cp(builtSite, siteCopy, { recursive: true });
  const assets = join(siteCopy, 'assets');
  const tracksFile = (await readdir(assets)).find((file) => /^tracks-.+\.pmtiles$/.test(file));
  const secretHash = createHash('sha256').update(secret).digest('hex');
  await rename(join(assets, tracksFile), join(assets, tracksFile.replace(/[0-9a-f]{64}(?=\.pmtiles$)/, secretHash)));
}

async function serveSite(directory) {
  const indexHtml = await readFile(join(directory, 'index.html'), 'utf8');
  const basePath = /<base href="([^"]+)"/.exec(indexHtml)[1];
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const relativePath = decodeURIComponent(pathname.slice(basePath.length)) || 'index.html';
    const file = join(directory, relativePath);
    const fileStats = await stat(file).catch(() => undefined);
    if (!pathname.startsWith(basePath) || !fileStats?.isFile()) {
      response.writeHead(404).end();
      return;
    }
    const headers = { 'Accept-Ranges': 'bytes', 'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream' };
    const requestedRange = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    if (!requestedRange) {
      response.writeHead(200, { ...headers, 'Content-Length': fileStats.size });
      createReadStream(file).pipe(response);
      return;
    }
    const start = Number(requestedRange[1]);
    const end = Math.min(requestedRange[2] ? Number(requestedRange[2]) : Infinity, fileStats.size - 1);
    response.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${fileStats.size}` });
    createReadStream(file, { start, end }).pipe(response);
  });
  await new Promise((listening) => server.listen(0, 'localhost', listening));
  return { server, url: `http://localhost:${server.address().port}${basePath}` };
}

async function captureRoutesImage() {
  const oneTimeSecret = randomBytes(32).toString('hex');
  const siteCopy = await mkdtemp(join(tmpdir(), 'routes-image-'));
  let server;
  let browser;
  try {
    await step('Prepare site copy', () => copySiteUnlockedBy(oneTimeSecret, siteCopy));
    const site = await step('Start local server', () => serveSite(siteCopy));
    server = site.server;
    browser = await step('Start Chrome', () => chromium.launch({ channel: 'chrome', args: softwareRenderingArgs }));
    const page = await browser.newPage({ viewport: imageSize });
    await page.addInitScript((secret) => localStorage.setItem('routesSecret', secret), oneTimeSecret);
    await step('Load app', () => page.goto(`${site.url}?view=image`));
    await step('Draw map with all routes', () => page.waitForSelector('app-root[data-image-ready]', { timeout: drawingTimeoutMs }));
    await step('Save picture', () => page.screenshot({ path: imagePath, type: 'jpeg', quality: jpegQuality }));
    console.log(`Picture size: ${Math.round((await stat(imagePath)).size / 1000)} KB`);
  } finally {
    await browser?.close();
    server?.close();
    await rm(siteCopy, { recursive: true, force: true });
  }
}

try {
  await captureRoutesImage();
} catch (error) {
  console.log(`::warning::No routes picture in this deployment. Failed step: ${currentStep} (${error?.name ?? 'Error'})`);
  process.exitCode = 1;
}
