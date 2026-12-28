import { readdir, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import {
  lightStyleUrl,
  mapboxAccessToken,
  municipalityBorderPaint,
  municipalityOpacity,
  routeLineLayout,
  switzerlandBounds,
  todoColor,
  tracksPaint,
  visitedColor,
} from '../src/app/map/map-appearance.ts';

const projectDirectory = resolve(import.meta.dirname, '..');
const mapboxDirectory = join(projectDirectory, 'node_modules/mapbox-gl/dist');
const siteDirectory = resolve(process.argv[2] ?? join(projectDirectory, 'dist/geo-quest25/browser'));
const imagePath = join(siteDirectory, 'assets/routes-map.jpg');

const imageSize = { width: 1920, height: 1080 };
const jpegQuality = 80;
const drawingTimeoutSeconds = 120;
const softwareRenderingArgs = ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'];

const mapOptions = {
  accessToken: mapboxAccessToken,
  style: lightStyleUrl,
  bounds: switzerlandBounds,
  fitBoundsOptions: { padding: 60 },
  antialias: true,
};
const layers = [
  ...municipalityLayers('visited', visitedColor),
  ...municipalityLayers('todo', todoColor),
  { id: 'tracks', source: 'tracks', 'source-layer': 'tracks', type: 'line', paint: tracksPaint, layout: routeLineLayout },
];

const pageHtml = `<!doctype html>
<html lang="en">
  <head>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans&display=swap" />
    <style>
      #map { position: fixed; inset: 0; }
      #visited-count { position: fixed; top: 40px; left: 40px; padding: 16px 24px; border-radius: 4px; background: white; font: 36px 'Noto Sans', sans-serif; }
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

async function findAssetUrls(siteUrl) {
  const files = await readdir(join(siteDirectory, 'assets'));
  const assetUrl = (kind) => {
    const file = files.find((name) => name.startsWith(`${kind}-`));
    if (!file) {
      throw new Error(`The build contains no ${kind} file.`);
    }
    return new URL(`assets/${file}`, siteUrl).href;
  };
  return { visited: assetUrl('visited'), todo: assetUrl('todo'), tracks: assetUrl('tracks') };
}

async function drawMapInPage({ mapOptions, layers, assetUrls, drawingTimeoutSeconds }) {
  const loadGeoJson = async (url) => (await fetch(url)).json();
  const [visited, todo] = await Promise.all([loadGeoJson(assetUrls.visited), loadGeoJson(assetUrls.todo)]);
  document.querySelector('#visited-count').textContent = `GeoQuest: ${visited.features.length.toLocaleString('de-CH')} Gemeinden`;

  const map = new mapboxgl.Map({ container: 'map', ...mapOptions });
  const mapErrors = [];
  map.on('error', ({ error }) => mapErrors.push(error.message));
  const deadline = new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`The map was not drawn within ${drawingTimeoutSeconds} s. ${mapErrors.join(' ')}`)), drawingTimeoutSeconds * 1000);
  });

  await Promise.race([map.once('load'), deadline]);
  map.addSource('visited', { type: 'geojson', data: visited });
  map.addSource('todo', { type: 'geojson', data: todo });
  map.addSource('tracks', { type: 'vector', url: assetUrls.tracks });
  layers.forEach((layer) => map.addLayer(layer));
  await Promise.race([map.once('idle'), deadline]);

  if (map.queryRenderedFeatures({ layers: ['tracks'] }).length === 0) {
    throw new Error(`The map shows no tracks. ${mapErrors.join(' ')}`);
  }
}

async function captureRoutesImage() {
  const server = await preview({
    root: siteDirectory,
    configFile: false,
    logLevel: 'silent',
    appType: 'mpa',
    build: { outDir: '.' },
    preview: { host: 'localhost', port: 0 },
  });
  const siteUrl = `http://localhost:${server.httpServer.address().port}/`;
  const assetUrls = await findAssetUrls(siteUrl);
  const browser = await chromium.launch({ channel: 'chrome', args: softwareRenderingArgs });
  const page = await browser.newPage({ viewport: imageSize });
  await page.route(siteUrl, (route) => route.fulfill({ contentType: 'text/html', body: pageHtml }));
  await page.goto(siteUrl);
  await page.addStyleTag({ path: join(mapboxDirectory, 'mapbox-gl.css') });
  await page.addScriptTag({ path: join(mapboxDirectory, 'mapbox-gl.js') });
  await page.evaluate(drawMapInPage, { mapOptions, layers, assetUrls, drawingTimeoutSeconds });
  await page.screenshot({ path: imagePath, type: 'jpeg', quality: jpegQuality });
}

try {
  await captureRoutesImage();
  console.log(`Routes picture saved, ${Math.round((await stat(imagePath)).size / 1000)} KB, ${process.uptime().toFixed(1)} s`);
  process.exit(0);
} catch (error) {
  const [reason] = error.message.replaceAll(/[0-9a-f]{64}/g, '***').split('\n');
  console.log(`::warning::No routes picture in this deployment. ${reason}`);
  process.exit(1);
}
