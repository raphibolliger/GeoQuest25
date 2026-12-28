import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const siteDirectory = resolve(import.meta.dirname, '../dist/geo-quest25/browser');
const siteUrl = (process.env.SITE_URL || 'https://geoquest.raphibolliger.ch').replace(/^http:/, 'https:').replace(/\/$/, '');

const mapPage = {
  directory: '',
  title: 'GeoQuest: Sportlich in jeder Gemeinde der Schweiz',
  description: 'Alle Gemeinden der Schweiz und Liechtensteins, beim Sport besucht. Die Karte zeigt zu jeder Gemeinde den ersten Besuch und alle Aktivitäten.',
};
const projectPage = {
  directory: 'projekt',
  title: 'Das Projekt | GeoQuest',
  description: 'Warum ich beim Sport jede Gemeinde der Schweiz und Liechtensteins besucht habe: die Geschichte dahinter, das Video, Zahlen und Antworten.',
};

function metadataTags({ directory, title, description }) {
  return `<meta name="description" content="${description}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${siteUrl}/${directory}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${siteUrl}/assets/routes-map.jpg">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1920">
    <meta property="og:image:height" content="1080">
    <meta property="og:image:alt" content="Karte der Schweiz mit allen aufgezeichneten Routen">
    <meta name="twitter:card" content="summary_large_image">`;
}

function replaceOnce(text, pattern, replacement) {
  if (!pattern.test(text)) {
    throw new Error(`The built index.html does not contain ${pattern}.`);
  }
  return text.replace(pattern, () => replacement);
}

function describePage(indexHtml, page) {
  return replaceOnce(indexHtml, /<title>.*?<\/title>/, `<title>${page.title}</title>\n    ${metadataTags(page)}`);
}

const indexPath = join(siteDirectory, 'index.html');
const indexHtml = await readFile(indexPath, 'utf8');
const projectHtml = replaceOnce(indexHtml, /<app-root>.*<\/app-root>/s, '<app-root></app-root>');

await mkdir(join(siteDirectory, projectPage.directory), { recursive: true });
await Promise.all([
  writeFile(indexPath, describePage(indexHtml, mapPage)),
  writeFile(join(siteDirectory, projectPage.directory, 'index.html'), describePage(projectHtml, projectPage)),
]);
console.log(`Pages written for ${siteUrl}`);
