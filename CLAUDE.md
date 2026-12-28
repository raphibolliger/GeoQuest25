# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Three independent sub-projects, no shared tooling at the root:

- **`GeoQuest25.Frontend/`** — Angular 22 website with a full-screen Mapbox map of all Swiss municipalities (start page) and a page about the project (`/projekt`), in German and English.
- **`GeoQuest25.Processing/`** — .NET 9 console app that ingests Swiss-boundary shape files plus the author's personal GPX activity exports and emits the GeoJSON assets consumed by the frontend.
- **`GeoQuest25.Video/`** — Remotion project for the video of the map filling up, see "Video". Runs only locally and is not part of the deployment.

Deployment runs via `.github/workflows/run-processing.yml` ("Process and Deploy", on push to `main` or manual dispatch, live at https://geoquest.raphibolliger.ch, the old address https://raphibolliger.github.io/GeoQuest25/ redirects there): the workflow runs the Processing pipeline on the runner, builds the frontend with the freshly generated assets and deploys to GitHub Pages. **The generated GeoJSON assets and `src/app/map-data.ts` are never committed** — they are gitignored and only exist locally (after a local pipeline run) or inside a workflow run.

## Frontend (`GeoQuest25.Frontend/`)

Commands (run from `GeoQuest25.Frontend/`):

- `npm start` — dev server at `http://localhost:4200`.
- `npm run build` — production build into `dist/geo-quest25/`, followed by `scripts/write-pages.mjs` (`postbuild`), see "Addresses and page metadata". Never call `ng build` directly for a deployment.
- `npm test` — Vitest unit tests (jsdom).
- `npm run capture-routes-images` — draws the pictures of all routes from the generated assets (needs Google Chrome), see "Routes for visitors". Without it the menu entry "Alle Routen" does not appear.

Stack & conventions:

- **Angular 22 with zoneless change detection** (`provideZonelessChangeDetection()` in `app.config.ts`). Reactivity is built on signals — `signal`, `computed`, `linkedSignal`, `effect`, `resource`, `httpResource`, `toSignal`. Don't introduce `NgZone`-dependent patterns or `async` pipes for state; follow the existing signal-based pattern.
- **Strict TypeScript** plus `strictTemplates`, `strictInputAccessModifiers`, `noPropertyAccessFromIndexSignature`, etc. — assume strict everything.
- **Standalone components only.** There is no NgModule. `app.component.ts` is only the shell; the code lives in three folders:
  - `src/app/map/` — the map page. `map-page.component.ts` wires the Mapbox layers, `MapView` (`map-view.ts`) holds what is switched on in the menu, `RoutesAccess` (`routes-access.ts`) everything around the routes secret.
  - `src/app/project/` — the project page with its texts.
  - `src/app/shared/` — languages, texts, icons, sports, cantons.
- **The map is loaded with `@defer`** the first time the start page is open, so that `/projekt` loads neither Mapbox nor the municipalities. Afterwards it stays mounted and is only hidden (`invisible` + `inert`) on the project page, so going back does not load it again. The dev server with HMR loads deferred parts eagerly; check lazy loading with a production build.
- **`viewChild()` must be `private readonly`, not `#private`** (Angular error NG1053).
- **Mapbox via `ngx-mapbox-gl`.** The token is provided in `map-page.component.ts` via `provideMapboxGL`. The map renders two GeoJSON sources (`visited`, `todo`) loaded over HTTP from `src/assets/` and styled by reactive `FillPaint` expressions, plus a `tracks` vector source (PMTiles, off by default) that draws all done-activity GPX paths as lines. Mapbox GL JS (v3.21+) detects the `.pmtiles` extension natively and loads the file via HTTP range requests — no extra library needed. The planned routes are a third GeoJSON source drawn in red. Like the tracks they are only visible with the routes secret, see "Recorded and planned routes are gated by a secret".
- **Layer order does not depend on loading order.** Two invisible layers separate the groups: municipality layers are added with `before="routes-start"`, all kinds of routes with `before="routes-end"`, and the selected municipality (white) lies above both, since dense routes would otherwise cover it. Without it, routes switched on before the municipalities had loaded ended up below the fills.
- **`mapboxgl.workerUrl` is deliberately overridden in `map-page.component.ts`** to load the map worker from `assets/mapbox-gl-csp-worker.js` (copied from `node_modules` via the `assets` config in `angular.json`). Without this, the Vite dev server mangles the inlined worker blob and the PMTiles tile-provider plugin fails to load inside the worker (`__vite__injectQuery is not defined`) — tracks then silently don't render under `npm start`. Don't remove it.
- **Styling:** Tailwind v4 (via `@tailwindcss/postcss`) with the theme colors `night`, `panel`, `muted` and `gold` in `styles.scss` (same colors as the video), SCSS for component styles. Prettier with an Angular HTML parser override.
- **No fonts or icons from Google.** Inter comes from `@fontsource-variable/inter`, the icons are single SVG paths in `shared/icons.ts` (from Material Symbols, Apache 2.0). A new icon needs its path added there.
- **Tests:** `src/test-setup.ts` hands jsdom's `localStorage` to the tests, since newer Node versions bring an empty one of their own.

### Map page: menu, municipality card, hint

- **Everything is operated from one menu** (`map-menu.component`, button at the top left): map style, then project page and language, then overlays. The only other button on the map is the link "Über das Projekt" next to it. Entries use the `[appMenuEntry]` component inside a native `label` with radio or checkbox, a link or a button. Keyboard shortcuts: `Ctrl+1` plain, `Ctrl+2` streets (Mapbox Outdoors), `Ctrl+3` satellite, `Ctrl+4` water, `Ctrl+H` transparent, `Escape` closes the menu.
- **Clicking a municipality** opens `municipality-card.component` (right on desktop, bottom on a phone): first visit with sport, distance and new municipalities of that tour, number of activities per sport, last visit. All of it comes from the GeoJSON properties, which `MapDataExporter.cs` writes; `municipality.ts` is the counterpart, so change both together. The selection works by name; the names are unique in the data.
- **On phones** (`width < 40rem`) the map moves up if the card would cover the clicked municipality, and the zoom buttons are hidden.
- **The hint** at the bottom is shown until the first click on the map (`localStorage` `hintSeen`).
- **"Mein Standort"** asks for the position only when it is switched on, flies there and opens the municipality.
- **Place names follow the language** (`label-language.ts`): Mapbox styles are written for `name_en`, the names are switched on every `style.load` and language change.

### Languages

- German and English. The inline script in `index.html` sets `<html lang>` before anything is drawn: the stored choice (`localStorage` `language`), otherwise German for a German browser and English for all others. `LanguageService` starts from there and stores a choice only once the visitor makes one.
- All texts live in `shared/texts.de.ts` / `texts.en.ts` and `project/project-texts.de.ts` / `project-texts.en.ts`, typed by a shared interface, so a missing translation fails the build. Figures about the activities are never typed into texts; they come from `statistics` in `map-data.ts`.

### Project page

`/projekt`: first the author's story behind the project (`idea`), then the video without any text around it, the photos, figures, sports, questions and answers, sources. The video is embedded from YouTube (`youtube-nocookie.com`) and connects there only after a click. Its id is `youTubeId` in `project-page.component.ts`; a new version of the video on YouTube gets a new id. `public/video-preview.jpg` is the title frame of the video and shows no routes.

The photos (`photo-show.component.ts`) change on their own every 5 seconds, without captions, in an order that is mixed anew on every visit (`photo-order.ts`): two photos with neighbouring numbers never follow each other, since they usually show the same tour. The next one is loaded in advance, and the change waits for it. With reduced motion the show starts paused. Rules for the files in `public/photos/`:

- WebP, 1600 × 1200 (portrait 900 × 1200), numbered from `01.webp` in the order they were taken. After adding or removing one, adapt `photoCount`.
- **No metadata** (place, time, camera) and no readable number plates, because the repository is public. Never commit an original.

### Addresses and page metadata

- The site does not know its address: the workflow asks GitHub Pages (`actions/configure-pages`) and passes the path as `--base-href` and the full address as `SITE_URL`. After a change of the address in the Pages settings it only needs a new deployment. Never write an absolute path like `/assets/…` or `/GeoQuest25/` in the code.
- `scripts/write-pages.mjs` writes title, description and Open Graph tags into the built `index.html` and a second one into `projekt/index.html`, because GitHub Pages knows no rewriting and link previews run no JavaScript. A new page needs an entry there and a route in `app.routes.ts`.

### 3D terrain

The terrain (menu entry "3D-Gelände", `terrain.ts`) is tuned for realism, not drama:

- **Elevation model:** `terrain-dem` comes from [Mapterhorn](https://mapterhorn.com) (`tiles.mapterhorn.com`, Terrarium-encoded WebP, 512 px), which serves swisstopo's swissALTI3D for Switzerland. Cliffs and ridges are much sharper than with `mapbox-terrain-dem-v1`, which smooths the Alps into blobs. The tiles are ~10× larger (~170 KB vs ~17 KB), but are only fetched while 3D is on. `maxzoom` is deliberately **14**: higher zooms add no visible detail, and beyond the border Mapterhorn's coverage thins out (e.g. around Como only up to z14), so a higher `maxzoom` would request missing tiles there.
- **No exaggeration (`1`).** The original 2.5 made every mountain 2.5× too tall.
- **Wider field of view while 3D is on.** Mapbox has a fixed vertical FOV of ~37°, which on a phone in portrait is only ~17° horizontally, like a telephoto lens. The FOV is derived from the diagonal of a smartphone main camera (84°) and the canvas size, clamped to Mapbox's internal maximum of 60° vertical (≈30° horizontal on a phone in portrait, ≈71° on a 4:3 desktop window). The default is restored when 3D is switched off. Mapbox has no public API for this; it is set via `map.transform.fov`, so check it after Mapbox upgrades.
- **Terrain survives style switches:** `setStyle` drops the terrain, so it is re-applied on `style.load`. That event fires after `styledata`, which is when ngx-mapbox-gl re-adds its sources.
- **Attribution:** Mapbox does not credit terrain-only sources, so "© Mapterhorn" is added via a custom `mglAttribution` control (the default control is disabled).

Not achievable with Mapbox GL: a true eye-level view. The camera cannot pitch beyond 85° (never horizontal or upwards), and Mapbox keeps it a zoom-dependent minimum height above the terrain (hundreds of metres at typical zooms). That would need a different engine (e.g. Cesium, as in map.geo.admin.ch 3D).

### Water map style (H2O)

The fourth map style ("Gewässer" in the menu, `Ctrl+4`, `water` in the code, called H2O here) is an aid for planning routes along rivers. It is **not** a style of its own: it uses the same `light-v11` URL as the plain style ("Schlicht") and restyles it at runtime (`water-map-style.ts`) — lakes and rivers blue, rivers wider by class, roads and place names faded, POI labels hidden. Municipalities, tracks, planned routes and 3D are untouched.

- **Switching between plain and H2O does not reload the style** (same URL, so no `style.load` and no re-processing of the municipality GeoJSON). On every `style.load` the component snapshots the freshly loaded layers (`#loadedStyle`); the effect then sets either the water values or the snapshot's original values, so going back to the plain style restores it exactly. The effect only runs when the loaded style *and* the selected style are `light-v11` — while switching from another style, the old style is left alone until the light style has loaded.
- **Major rivers at overview zooms come from Natural Earth.** Mapbox Streets v8 has no river lines below zoom 7 (and the light style shows them only from 8), so at a Europe overview only seas, lakes and estuaries would be visible. `public/rivers-europe.geojson` (committed, ~1 MB, ~300 KB gzipped, only fetched while H2O is on) holds the Natural Earth 1:10m `rivers_lake_centerlines` plus the `rivers_europe` supplement (public domain), clipped to lon −25…45 / lat 34…72, only `River`/`Canal` (lake centerlines and intermittent rivers dropped), simplified with `ogr2ogr -simplify 0.0015` and rounded to 3 decimals (~100 m, below a pixel up to zoom 10). Each feature keeps `name`, `min_zoom` and `min_label` — Natural Earth's own suggested zooms — and is shown one zoom level earlier than suggested (`naturalEarthZoomHead`), since the faded base map leaves room: Rhine, Seine, Danube from zoom 3, Loire, Rhône, Po, Garonne from 4, Aare, Saône from 5, Reuss, Limmat from 6. Line width steps by `min_zoom`. The lines fade out between zoom 7.5 and 8.5, where the more precise Mapbox rivers take over.
- **River names use a second, smoothed source.** The same file is added again with GeoJSON `tolerance: 8`: on the detailed geometry, meandering rivers like the Seine never get a line label. The label layer sits above road labels but below place labels, so towns keep priority.
- **Streams come from swisstopo, not Mapbox.** Mapbox Streets v8 only contains streams from zoom 13 on. From zoom 11 (fading in until 12) a raster overlay of the official swissTLM3D water network is added (`wmts.geo.admin.ch`, layer `ch.swisstopo.swisstlm3d-gewaessernetz`, free, attribution "© swisstopo" via the raster source). It shows every stream, piped sections dashed, but only inside Switzerland (`bounds`), and is inserted below the first symbol layer so labels and municipalities stay on top. Below zoom 12 it is deliberately hidden: every stream has the same line weight, so at overview zooms Aare and Reuss drown in the network — there the Mapbox rivers (wider by class) read much better.

### GeoJSON assets are generated, gitignored and cache-busted with GUIDs

A pipeline run writes one `visited-<guid>.geojson`, one `todo-<guid>.geojson`, one `planned-<guid>-<hash>.geojson` (the planned routes as lines) and one `tracks-<guid>-<hash>.pmtiles` into `src/assets/` (deleting any previous ones) and generates `src/app/map-data.ts`: `mapFiles` with the URLs and the sizes in bytes that the loading indicator needs, and `statistics` with all figures of the project page. **The file is generated and gitignored; never edit it by hand.** Without a local pipeline run neither the build nor the tests work.

### Loading indicator

On a slow connection, a card in the middle of the screen shows the loading steps: App, Base map, Municipalities (percentage and MB), Drawing. A static copy of the card in both languages sits inside `<app-root>` in `index.html`, so it is visible while the JS bundle is still downloading (Angular replaces it on bootstrap; its Tailwind classes end up in the inlined critical CSS). The component's card (`loading-card.component`) disappears once the map fires `idle` with both municipality sources added. If the download fails, the step turns red and offers a Retry button.

The municipality GeoJSON is loaded via `geoJsonResource` (`map/geojson-resource.ts`), not `httpResource`: it counts the **decoded** bytes of the fetch stream itself and divides by the size the pipeline wrote. The browser's own progress numbers can't be used, because GitHub Pages serves the files gzipped (`Content-Length` is the compressed size, ~6.4 of 24.3 MB), and Safari's XHR progress counts decoded bytes against that compressed total. A `Range` probe for the full size doesn't work either: with gzip accepted, GitHub Pages answers with ranges of the gzipped representation. Resource values are read via `hasValue()` guards, since `value()` throws when a resource is in the error state.

### Recorded and planned routes are gated by a secret (capability URL)

Only the author may see the recorded and the planned routes. Both filenames end with the SHA-256 hex hash of a secret (`Gpx:RoutesSecret` user secret locally, `GPX_ROUTES_SECRET` repo secret in CI). The frontend only knows the prefixes `tracks-<guid>` and `planned-<guid>` (`mapFiles`); it derives the hash from the `?routes=<secret>` query param at runtime and probes the resulting URL of the tracks (first bytes must match the `PMTiles` magic — a plain status check would be fooled by SPA-fallback responses). Only when the probe succeeds do the menu entries "Geplante Routen" and "Aufgezeichnete Routen" appear. The names of the municipalities on a planned route are in the protected file too (`municipalities`); never write them into the public `todo` file. Without the secret the file URL cannot be constructed, and GitHub Pages does not list directory contents. Access with the secret: `<address of the site>/?routes=<secret>`.

A secret that passed the probe is persisted in `localStorage` (`routesSecret`), so subsequent visits work without the query param. The query param takes precedence over the stored value; if no candidate passes the probe (e.g. after a secret rotation), the stored value is removed again. The secret can also be entered in the app itself: holding the logo at the top of the menu for 4 s opens a small dialog (`LongPressDirective`); a secret that passes the probe is stored the same way and switches the tracks on, a wrong one is reported. The assets are **not checked in**; for local development you must run the Processing pipeline once to produce them, otherwise the map 404s on load.

### Starting the workflow from the app

Authorized devices get the menu entry "Daten aktualisieren" that starts "Process and Deploy" via the GitHub API (`workflow-dispatch.ts`). There is no backend: the fine-grained GitHub token is shipped as an encrypted static file.

- **Build:** if `GitHub:DispatchToken` is set (repo secret `GH_DISPATCH_TOKEN` in CI), `DispatchTokenExporter.cs` writes `src/assets/dispatch-<HMAC-SHA256(routes secret, "dispatch")>.json` (gitignored). The token is encrypted with AES-256-GCM, the key comes from the routes secret via PBKDF2-SHA256 (600 000 iterations, random salt and IV per build). Without the token no file is written and the entry does not appear.
- **The key must never be the plain SHA-256 of the routes secret**: that hash is public as part of the tracks file name.
- **App:** the entry appears once the routes secret is proven and the file exists. The token is fetched and decrypted on every start, only in memory; never store or log it. `workflow-dispatch.spec.ts` decrypts a file written by the C# exporter, so a format change on either side breaks the test.
- **Whoever knows the routes secret can start, cancel and delete workflow runs.** Its strength is the only protection against offline guessing, so it must stay a long random value. To rotate the token, replace `GH_DISPATCH_TOKEN` and deploy again.

### Routes for visitors

Visitors without the routes secret cannot load the tracks. They get pictures of them instead, drawn anew for every deployment into `src/assets/` and never committed:

- `routes-overview.webp` and `routes-detail.webp`: transparent, only the routes. They lie over the map from the start (`routes-pictures.ts`) and can be switched off with the menu entry "Alle Routen": the overview up to zoom 8, then the detail, which fades out between zoom 10.5 and 11. Closer than that, a note asks to zoom out.
- `routes-map.jpg`: 1920 × 1080 with the map below it, for link previews only (Open Graph tags of `write-pages.mjs`).

**The inaccuracy has to be in the file.** A zoom limit alone protects nothing, since everybody can download the file. The rules for the two overlays:

- **Resolution:** `zoom` in `routesPictures` (`map-appearance.ts`) decides how exact they are: zoom 9 means about 105 m per pixel. Do not raise it without asking the author.
- **One opaque color**, so that the pictures do not tell how often a place was visited.
- **Pictures, not coarse vector lines:** lines would keep the start and end point of every activity.

How they are made and shown:

- **Capture:** the workflow step "Capture routes images" runs `scripts/capture-routes-images.mjs` between the pipeline and the Angular build, which then copies the pictures like all other assets. The step has `continue-on-error`: if it fails, that deployment has no pictures and the app hides the menu entry.
- **Own page instead of the app:** the script serves the assets with `vite preview` and draws on a small page of its own with Mapbox GL. It needs no routes secret, and the app needs no special mode for it. If a map shows no tracks or a picture is empty, nothing is written at all. Mapbox draws nothing without a valid access token, not even its own empty style.
- **Shared look:** Mapbox token, light style URL, colors and line styles used by both the app and the script live in `src/app/map/map-appearance.ts`. The script imports that file directly (Node strips the types), so it may only contain syntax that disappears without types, and it must not import anything. This is also why `package.json` says `"type": "module"`.
- **Log:** error messages can contain request URLs. The script therefore replaces every 64-digit hash (the secret part of the protected file names) with `***` before printing, in addition to the masks from the pipeline. Keep it that way.
- **`vite` is pinned** to the version `@angular/build` uses, so that only one copy gets installed. Raise it together with Angular.
- **Software rendering:** the runner has no GPU, and Chrome's automatic fallback to software WebGL is deprecated, hence the explicit SwiftShader flags. The device scale factor stays 1, otherwise the pictures get more exact than intended.
- **Attribution:** the Mapbox logo and the attribution line must stay visible in `routes-map.jpg`.
- **Display:** only devices without an accepted secret get the entry (`RoutesAccess.offersPictures`); authorized devices see the exact routes instead. The app checks the content type first, because dev servers answer unknown paths with `index.html`. The URL carries the GUID of the tracks prefix (`?v=<guid>`), since GitHub Pages lets browsers cache files for 10 minutes.
- **Loaded last:** the pictures are added once the municipalities are drawn. The loading indicator waits for everything on the map, so they would otherwise prolong it, and they compete with the municipalities for a slow connection.
- **Style switches:** `mgl-image-source` of ngx-mapbox-gl does not come back after `setStyle`, unlike its other sources. That is why `applyRoutesPictures` adds the pictures itself after every `style.load`.

### Home screen app (standalone, iOS)

`public/manifest.webmanifest` (`display: standalone`) plus the `apple-mobile-web-app-*` meta tags in `index.html` make the app open full-screen from the iPhone home screen instead of as a Safari tab. With `viewport-fit=cover` the map runs under the home indicator (and the notch in landscape); every fixed overlay and the Mapbox control corners in `styles.scss` are therefore offset by `env(safe-area-inset-*)`. New overlays must do the same.

The status bar style is deliberately `default` (opaque), **not** `black-translucent`. With `black-translucent`, iOS 26 has a WebKit regression in home screen apps: the web view starts under the status bar but its height is still reduced by the status bar height, leaving an unpaintable band of exactly that height at the bottom of the screen (even `position: fixed; inset: 0` stops above it). See WebKit bug 301108 / Apple Developer Forums thread 800798.

The manifest deliberately has **no `start_url`**: it then defaults to the URL the app was added from. A home screen app on iOS gets its own `localStorage`, separate from Safari, and has no address bar — so the routes secret gets into it either by adding it from `…/?routes=<secret>` or via the long-press dialog on the logo in the menu. `localStorage` also belongs to one address: after a move to another domain every device needs the secret again, and the home screen app must be added anew. There is no service worker (no offline use; the map needs the network anyway).

Icons and favicons live in `public/` (copied as-is by the `assets` glob in `angular.json`). The logo is the Swiss canton map (dissolved from the swissBOUNDARIES3D shape file) on a neutral grey background — done cantons blue, Valais and Ticino white as "still to go", light grey borders — with four hand-drawn sport pictograms in the corners (cycling, running, snowboard, cross-country skiing; one shared line style, round caps, filled head). The maskable icon and the favicon leave the pictograms out; `icons/logo.svg` is the vector master, the PNGs (`apple-touch-icon.png` 180 px opaque, `icon-192/512.png` with rounded transparent corners, `icon-maskable-512.png` full bleed with the content inside the 80 % safe zone) are renders of it.

## Processing (`GeoQuest25.Processing/`)

Commands (run from `GeoQuest25.Processing/`):

- `dotnet run --project GeoQuest25.Processing` — runs the full pipeline.
- `dotnet run --project GeoQuest25.Processing -- video-data` — writes only the data for the video, see "Video".
- `dotnet build` — compile only.

What it does (`GeoQuest25.Processing/Program.cs`):

1. Reads `swissBOUNDARIES3D_1_5_TLM_HOHEITSGEBIET.shp` (Swiss municipalities, EPSG:2056 / CH1903+ LV95), reprojects to WGS84, and drops features whose `GEM_FLAECH == SEE_FLAECH` (lakes).
2. Downloads two folders of `.gpx` files from Dropbox — "done" activities and "planned" activities. Done activities are selected by **content, not by filename**: every file with at least one track point with coordinates counts. Filenames follow the HealthFit app language (since late November 2026 "Gehen outdoor" instead of "Outdoor Walking"), and the GPX `<type>` is missing for some sports (e.g. snowboarding) and identical for indoor and outdoor. Indoor and strength workouts have track points without coordinates, so they drop out on their own; the log shows how many. Single points more than `TrackGaps.MaxPointGapMeters` (5 km) away from both neighbours are GPS outliers (seen in open water swims) and are removed before the municipality matching. All Dropbox downloads go through `DropboxDownloader.cs`: it lists the folder (`files/list_folder`) and downloads each file individually and in parallel (`files/download`) into a flat temp directory. It deliberately does **not** use `files/download_zip` — that endpoint truncates its stream server-side once the zip crosses ~4 GB (32-bit zip limit), producing a corrupt archive; the done-activities folder crossed that threshold in mid-2026.
   Dates are always in Swiss time (`GpxFilesReader.cs`), since the runner in CI works in UTC and activities shortly after midnight would otherwise count for the previous day.
3. For each municipality, checks in parallel whether any GPX track point falls inside its polygon. Splits into `visited` / `todo`; visited ones get the details of `VisitHistory.cs` (first tour, last visit, activities by sport), todo ones only name and canton. Exact numbers and dates per municipality are public on purpose; the recorded and planned routes are not.
4. Two "Comunanza" shared-territory polygons count as visited when either co-owning municipality has been visited (`SharedTerritories.cs`), with the visits of their owners.
   `Activities/` (sports, distance, ascent, lift rides, visit history) is shared by the map and the video, so that both show the same figures.
5. Exports the GPX paths as lines (`TrackExporter.cs`), one `MultiLineString` feature per activity, simplified with Douglas-Peucker (~5 m, 5 decimal places):
   - **Done activities → `ExportPmTiles`**: split wherever consecutive points are more than `MaxPointGapMeters` (5 km) apart, then piped through **tippecanoe** into a `.pmtiles`. The threshold is deliberately high so it only catches genuine "paused the recording and resumed far away" jumps — a train ride between two stations, which would otherwise be drawn as a straight line across the countryside — while ordinary GPS drop-outs (short tunnels, lost signal) keep their connecting line. At 5 km only ~8 activities split; an earlier 200 m threshold was far too granular (~150 activities, cutting tunnels and ski lifts). tippecanoe must be on PATH: `brew install tippecanoe` locally; the workflow builds it from source (cached).
   - **Planned routes → `ExportPlannedRoutes`**: plain GeoJSON, and **never split**. They come from a route planner, so they are continuous by construction and sampled far more sparsely (median ~27 m, up to ~650 m on straight stretches) — applying the 200 m threshold shredded them into dozens of fragments.
6. Walks up from CWD looking for `GeoQuest25.Frontend`, deletes the existing generated assets under `src/assets/`, writes new ones with fresh GUIDs and generates `src/app/map-data.ts` (`MapDataExporter.cs`).

The shape file (public swisstopo data that rarely changes) is checked into the repo under `GeoQuest25.Processing/shapefiles/` and resolved relative to the repo root, so it is available both locally and after checkout in CI.

### Running in CI

`.github/workflows/run-processing.yml` ("Process and Deploy", push to `main` or manual `workflow_dispatch`) runs the pipeline on a GitHub runner with the Dropbox credentials from the repo secrets `DROPBOX_APP_KEY`, `DROPBOX_APP_SECRET` and `DROPBOX_REFRESH_TOKEN` (plus `GPX_ROUTES_SECRET` and the optional `GH_DISPATCH_TOKEN`), then captures the routes images, builds the frontend and deploys everything in the same job. Nothing is committed back to the repo.

The repo is public, so logs and artifacts must not reveal the names of the protected files (`tracks-…`, `planned-…`, `dispatch-…`):

- **Logs:** before writing the files, the pipeline registers the secret parts of these names via `::add-mask::` (`WorkflowLog.cs`). GitHub then shows `***` instead in this and every later step, including the file list of the upload action. A mask only works for output after it, so register new protected names before anything can print them, and do not print them at all.
- **Artifact:** the Pages artifact contains the whole site. The job `delete-artifact` removes it after every run, also after a failed one. It is a job of its own, so that only it gets `actions: write` and not the job that runs `npm install`.

### Dropbox configuration

The GPX folders come from Dropbox. On the author's machine the locally synced Dropbox folders (under `/Users/raphi/Library/CloudStorage/Dropbox-YARXGmbH/...`) are read directly — no download, no credentials needed; only when a folder is not on disk (i.e. in CI) is it downloaded via the Dropbox API. Authentication uses the Dropbox OAuth refresh-token flow (works unattended in CI, since Dropbox access tokens are short-lived). Configuration comes from **user secrets** locally (`UserSecretsId` is `geoquest25-processing`) and from **environment variables** (`Dropbox__AppKey` etc.) in GitHub Actions:

- `Dropbox:AppKey`, `Dropbox:AppSecret`, `Dropbox:RefreshToken` — required, from the Dropbox app in the developer portal.

The two Dropbox folder paths (done activities: `/Apps/HealthFitExporter`, planned activities: `/01 Privat/10 Projekte/06_GeoQuest/03 GpxTours`) are hardcoded in `Program.cs`.

Set locally via `dotnet user-secrets set "Dropbox:AppKey" "..."` (run from `GeoQuest25.Processing/GeoQuest25.Processing/`).

`ShapeFileReader.TransformCoordinate` converts LV95 → WGS84 using the official swisstopo approximation formulas ("Näherungslösung", polynomial, ~1 m accuracy across Switzerland, ~2.3 m at the very western edge near Geneva) — no ProjNET, no datum-shift parameters needed. If higher accuracy is ever required, the reference is the swisstopo REFRAME service (`geodesy.geo.admin.ch/reframe/lv95towgs84`).

It rounds the result to **5 decimal places (~1 m)**, which is the precision the transformation actually has; full double precision tripled the GeoJSON size (visited: 16.9 MB → 5.5 MB gzipped) for digits that are pure noise. Rounding is deterministic, so shared borders of neighbouring municipalities stay bit-identical — no gaps. Note this does *not* reduce the vertex count (1.15 M in `visited`, ~1.2 s of Mapbox processing on load); only topology-preserving simplification (e.g. via TopoJSON) would help there.

## Video (`GeoQuest25.Video/`)

A video of about 90 seconds (3840 × 2160, 60 fps, German texts) that marks all municipalities one after the other along the recorded routes. Built with [Remotion](https://www.remotion.dev) (free for individuals and small teams).

Commands (run from `GeoQuest25.Video/`):

- `npm run dev` — Remotion Studio with preview and render button.
- `npm run render` — renders the video into `out/`.
- `npm run download-relief` — fetches the relief image from swisstopo.
- `npm run lint` / `npm test` — ESLint and type check / tests of the timing.

**Before the first preview**, create the three files in `public/`: the journey data via `video-data` (see Processing), the relief via `npm run download-relief` and the music as `music.wav`, copied there by hand (only the author has the file). The whole `public/` folder and `out/` are gitignored: `journey.json` contains the recorded routes, so **neither the data, the rendered video nor a music file may ever be committed** to this public repo.

- **Journey data** (`Processing/Video/VideoDataExporter.cs`): the areas and all recorded activities in their order, in Swiss coordinates (LV95), so that the video needs no map projection. An activity that reached new municipalities (a "tour") also lists them with the meter at which each one was entered. All numbers in the video come from this file; none are typed by hand.
- **The municipality matching uses the same WGS84 polygons as the app**, not the more precise LV95 originals. Orbe was only touched by three points right at its border and would be missing otherwise. Where polygons overlap (the app's polygons have no holes), the smaller one, the enclave, wins.
- **Lift rides are left out** (`LiftRides.cs`): for snowboarding, every climb of more than 30 m between two turning points counts as a lift. These sections are neither drawn nor counted: distance, ascent and time in the video are all without lifts. A municipality that was only crossed on a lift still counts, as in the app.
- **The numbers count all activities**, not only the tours: distance, ascent, time and the sports. They must add up to the same totals in the map scene and in both final pictures, so all of them come from `takeSnapshot` in `timeline.ts`. Only the tours are drawn while the map fills up; all other routes appear in the finale.
- **"Downhill Skiing" counts as snowboarding** (`Sports.cs`): the author has no skis, the sport was only set wrong in the recording app.
- **Unknown sports fail the video export** on purpose, so that a new sport gets a name and an icon (`sports.ts`) instead of being missing silently. The map shows them as "Andere" instead, so that a new sport never stops a deployment; add it to `Sports.cs` and `shared/sports.ts` then.
- **Timing** (`timeline.ts`, pure and tested): each tour gets time according to its number of new municipalities, the other activities pass by quickly in between, with a slow start and end. The chapter times are in `chapters`.
- **Drawing:** everything is a function of the frame number. The map is drawn on a canvas (`draw-map.ts`) without Mapbox, since loading tiles would make rendering slow and not repeatable.
- **First and last municipality** (`MunicipalitySpotlight.tsx`): both get a close-up with name and date. The spotlights come from `timeline.ts`; the camera, the golden area and the flags in the final picture follow from them. The first one is shown before the journey starts, so its visit is moved there.
- **Final picture** (`YearsOverview.tsx`): a timeline with the new municipalities of every year and the highlights that the video shows on the way, as flags at their exact date. A flag moves up a level when it would cover an earlier one.
- **The Studio must not edit the code:** interactive editing is switched off in `remotion.config.ts`. Otherwise an arrow key moves the selected layer instead of the playhead and writes that into the source.
- **Music** (`Soundtrack.tsx`): composed for this video and exactly as long (90.5 s). It plays uncut from the first frame and calms down at 77.5 s, when the final picture appears. It is written for the current chapter times, so changing them needs new music.
- **Attribution:** "© swisstopo" must stay visible in the final picture.

### Long version (only on this branch, private)

`GeoQuest25Long` shows every tour that brought a new municipality, day by day, with all municipalities of the day (23 minutes, 30 fps, no music). It shows the exact routes, so it is only for the author: **neither the video nor its data may ever be uploaded or committed**, and this branch is not merged into `main`.

1. The files of the short video must be in `public/` (see above).
2. `dotnet run --project GeoQuest25.Processing -- long-video-data` (from `GeoQuest25.Processing/`) writes `public/long-journey.json`.
3. `npm run cut-long-relief` (needs `uv`) cuts one relief picture per view into `public/long-relief/`. Run it again after every change of the data or the camera. It loads the relief of the whole country in fixed tiles (`out/relief-tiles/`, 145 MB), so that the requests to swisstopo do not reveal any tour.
4. `npm run render-long` renders the video into `out/` (about 30 minutes, 2 GB).

## Cross-cutting notes

- This is a personal hobby project; there is no test coverage on the Processing side.
- The Mapbox access token is committed in `map/map-appearance.ts`. It's a public-scope token for this app and is expected to be there.
