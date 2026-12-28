import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import {
  lightStyleUrl,
  mapboxAccessToken,
  municipalityBorderPaint,
  municipalityOpacity,
  routeLineLayout,
  routesPictures,
  switzerlandBounds,
  todoColor,
  tracksPaint,
  visitedColor,
} from '../src/app/map/map-appearance.ts';

const projectDirectory = resolve(import.meta.dirname, '..');
const mapboxDirectory = join(projectDirectory, 'node_modules/mapbox-gl/dist');
const assetsDirectory = resolve(process.argv[2] ?? join(projectDirectory, 'src/assets'));

const mapFileName = 'routes-map.jpg';
const mapSize = { width: 1920, height: 1080 };
const jpegQuality = 80;
const losslessWebpQuality = 1;
const mapboxTileSize = 512;
const drawingTimeoutSeconds = 120;
const softwareRenderingArgs = ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'];

const emptyStyle = { version: 8, sources: {}, layers: [] };
const tracksLayer = { id: 'tracks', source: 'tracks', 'source-layer': 'tracks', type: 'line', paint: tracksPaint, layout: routeLineLayout };

const pageHtml = `<!doctype html>
<html lang="en">
  <head>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans&display=swap" />
    <style>
      #map { position: fixed; inset: 0; }
      #visited-count { position: fixed; top: 40px; left: 40px; padding: 16px 24px; border-radius: 4px; background: white; font: 36px 'Noto Sans', sans-serif; }
      #visited-count:empty { display: none; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <div id="visited-count"></div>
  </body>
</html>`;

function municipalityLayers(source, color) {
  return [
    { id: source, source, type: 'fill', paint: { 'fill-color': color, 'fill-opacity': municipalityOpacity } },
    { id: `${source}-border`, source, type: 'line', paint: municipalityBorderPaint },
  ];
}

async function findAssets() {
  const files = await readdir(assetsDirectory);
  const find = (kind) => {
    const file = files.find((name) => name.startsWith(`${kind}-`));
    if (!file) {
      throw new Error(`There is no ${kind} file. Run the processing pipeline first.`);
    }
    return file;
  };
  return { visited: find('visited'), todo: find('todo'), tracks: find('tracks') };
}

async function openPage(browser, siteUrl, size) {
  const page = await browser.newPage({ viewport: size });
  await page.route(siteUrl, (route) => route.fulfill({ contentType: 'text/html', body: pageHtml }));
  await page.goto(siteUrl);
  await page.addStyleTag({ path: join(mapboxDirectory, 'mapbox-gl.css') });
  await page.addScriptTag({ path: join(mapboxDirectory, 'mapbox-gl.js') });
  return page;
}

async function drawMapInPage({ mapboxAccessToken, mapOptions, sources, layers, drawingTimeoutSeconds }) {
  const map = new mapboxgl.Map({ container: 'map', accessToken: mapboxAccessToken, antialias: true, ...mapOptions });
  const mapErrors = [];
  map.on('error', ({ error }) => mapErrors.push(error.message));
  const deadline = new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`The map was not drawn within ${drawingTimeoutSeconds} s. ${mapErrors.join(' ')}`)), drawingTimeoutSeconds * 1000);
  });

  await Promise.race([map.once('load'), deadline]);
  Object.entries(sources).forEach(([id, source]) => map.addSource(id, source));
  layers.forEach((layer) => map.addLayer(layer));
  await Promise.race([map.once('idle'), deadline]);

  if (map.queryRenderedFeatures({ layers: ['tracks'] }).length === 0) {
    throw new Error(`The map shows no tracks. ${mapErrors.join(' ')}`);
  }
}

function encodeSingleColorWebpInPage({ color, quality }) {
  const map = document.querySelector('canvas.mapboxgl-canvas');
  const picture = Object.assign(document.createElement('canvas'), { width: map.width, height: map.height });
  const context = picture.getContext('2d');
  context.drawImage(map, 0, 0);
  if (!context.getImageData(0, 0, picture.width, picture.height).data.some((value) => value > 0)) {
    throw new Error('The picture of the routes is empty.');
  }
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = color;
  context.fillRect(0, 0, picture.width, picture.height);
  return picture.toDataURL('image/webp', quality).split(',')[1];
}

async function captureMap(browser, siteUrl, assets) {
  const visited = JSON.parse(await readFile(join(assetsDirectory, assets.visited), 'utf8'));
  const page = await openPage(browser, siteUrl, mapSize);
  await page.evaluate(
    (text) => {
      document.querySelector('#visited-count').textContent = text;
    },
    `GeoQuest: ${visited.features.length.toLocaleString('de-CH')} Gemeinden`,
  );
  await page.evaluate(drawMapInPage, {
    mapboxAccessToken,
    mapOptions: { style: lightStyleUrl, bounds: switzerlandBounds, fitBoundsOptions: { padding: 60 } },
    sources: {
      visited: { type: 'geojson', data: siteUrl + assets.visited },
      todo: { type: 'geojson', data: siteUrl + assets.todo },
      tracks: { type: 'vector', url: siteUrl + assets.tracks },
    },
    layers: [...municipalityLayers('visited', visitedColor), ...municipalityLayers('todo', todoColor), tracksLayer],
    drawingTimeoutSeconds,
  });
  return { fileName: mapFileName, content: await page.screenshot({ type: 'jpeg', quality: jpegQuality }) };
}

async function captureOverlay(browser, siteUrl, assets, { fileName, zoom, lineWidth }) {
  const page = await openPage(browser, siteUrl, overlaySize(zoom));
  await page.evaluate(drawMapInPage, {
    mapboxAccessToken,
    mapOptions: { style: emptyStyle, bounds: switzerlandBounds, projection: 'mercator', attributionControl: false, preserveDrawingBuffer: true },
    sources: { tracks: { type: 'vector', url: siteUrl + assets.tracks } },
    layers: [{ ...tracksLayer, paint: { 'line-color': tracksPaint['line-color'], 'line-width': lineWidth } }],
    drawingTimeoutSeconds,
  });
  const webp = await page.evaluate(encodeSingleColorWebpInPage, { color: tracksPaint['line-color'], quality: losslessWebpQuality });
  return { fileName, content: Buffer.from(webp, 'base64') };
}

function overlaySize(zoom) {
  const [west, south, east, north] = switzerlandBounds;
  const worldSize = mapboxTileSize * 2 ** zoom;
  return {
    width: Math.round(((east - west) / 360) * worldSize),
    height: Math.round(((mercatorLatitude(north) - mercatorLatitude(south)) / (2 * Math.PI)) * worldSize),
  };
}

function mercatorLatitude(degrees) {
  return Math.log(Math.tan(Math.PI / 4 + (degrees * Math.PI) / 360));
}

async function captureRoutesImages() {
  const assets = await findAssets();
  const server = await preview({
    root: assetsDirectory,
    configFile: false,
    logLevel: 'silent',
    appType: 'mpa',
    build: { outDir: '.' },
    preview: { host: 'localhost', port: 0 },
  });
  const siteUrl = `http://localhost:${server.httpServer.address().port}/`;
  const browser = await chromium.launch({ channel: 'chrome', args: softwareRenderingArgs });
  const images = await Promise.all([captureMap(browser, siteUrl, assets), ...Object.values(routesPictures).map((picture) => captureOverlay(browser, siteUrl, assets, picture))]);
  await Promise.all(images.map(({ fileName, content }) => writeFile(join(assetsDirectory, fileName), content)));
  return images;
}

try {
  const images = await captureRoutesImages();
  console.log(`Routes images saved in ${process.uptime().toFixed(1)} s`);
  images.forEach(({ fileName, content }) => console.log(`${fileName}: ${Math.round(content.length / 1000)} KB`));
  process.exit(0);
} catch (error) {
  const [reason] = error.message.replaceAll(/[0-9a-f]{64}/g, '***').split('\n');
  console.log(`::warning::No routes images in this deployment. ${reason}`);
  process.exit(1);
}
