import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import mapboxgl, { DataDrivenPropertyValueSpecification, FillLayerSpecification, LayerSpecification, Map, MapMouseEvent } from 'mapbox-gl';
import {
  AttributionControlDirective,
  ControlComponent,
  GeoJSONSourceComponent,
  LayerComponent,
  MapComponent,
  MarkerComponent,
  NavigationControlDirective,
  provideMapboxGL,
  RasterDemSourceComponent,
  VectorSourceComponent,
} from 'ngx-mapbox-gl';
import { mapFiles, statistics } from '../map-data';
import { LanguageService } from '../shared/language';
import { MapStyleName } from '../shared/texts';
import { geoJsonResource } from './geojson-resource';
import { applyLabelLanguage } from './label-language';
import { LoadingCardComponent, LoadingState, LoadingStep } from './loading-card.component';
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
} from './map-appearance';
import { MapMenuComponent } from './map-menu.component';
import { MapView } from './map-view';
import { PlannedRoutes, TodoMunicipality, VisitedMunicipality } from './municipality';
import { MunicipalityCardComponent } from './municipality-card.component';
import { RoutesAccess } from './routes-access';
import { applyRoutesPictures, routesHiddenFromZoom } from './routes-pictures';
import { applyTerrain, canvasSizeOf, smartphoneCameraVerticalFovDegrees, terrainDemSource } from './terrain';
import { applyWaterMapStyle } from './water-map-style';

mapboxgl.workerUrl = new URL('assets/mapbox-gl-csp-worker.js', document.baseURI).href;

const bytesPerMegabyte = 1_000_000;
const positionZoom = 11;
const hintSeenKey = 'hintSeen';
const phoneMediaQuery = '(width < 40rem)';
const cardHeightShareOnPhone = 0.5;

const selectedColor = '#FFD640';
const plannedColor = '#00FF00';
const transparentOpacity = 0.2;
const selectedOpacity = 0.8;

const mapStyleUrls: Record<MapStyleName, string> = {
  streets: 'mapbox://styles/mapbox/outdoors-v12',
  plain: lightStyleUrl,
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
  water: lightStyleUrl,
};

interface LoadedStyle {
  url: string;
  layers: LayerSpecification[];
}

@Component({
  selector: 'app-map-page',
  imports: [
    AttributionControlDirective,
    ControlComponent,
    GeoJSONSourceComponent,
    LayerComponent,
    LoadingCardComponent,
    MapComponent,
    MapMenuComponent,
    MarkerComponent,
    MunicipalityCardComponent,
    NavigationControlDirective,
    RasterDemSourceComponent,
    VectorSourceComponent,
  ],
  providers: [provideMapboxGL({ accessToken: mapboxAccessToken })],
  templateUrl: './map-page.component.html',
  styleUrl: './map-page.component.scss',
  encapsulation: ViewEncapsulation.None,
  host: { '(document:keydown)': 'view.applyShortcut($event)' },
})
export class MapPageComponent {
  protected readonly switzerland = switzerlandBounds;
  protected readonly terrainDemSource = terrainDemSource;
  protected readonly municipalityBorderPaint = municipalityBorderPaint;
  protected readonly tracksPaint = tracksPaint;
  protected readonly routeLineLayout = routeLineLayout;
  protected readonly plannedRoutesPaint = { 'line-color': '#FF0000', 'line-width': 2.5, 'line-opacity': 0.9 };

  protected readonly view = inject(MapView);
  readonly #routesAccess = inject(RoutesAccess);
  protected readonly tracksUrl = this.#routesAccess.tracksUrl;
  protected readonly language = inject(LanguageService);
  protected readonly texts = this.language.texts;

  private readonly menu = viewChild.required(MapMenuComponent);
  readonly #map = signal<Map | undefined>(undefined);
  readonly #zoom = signal(0);
  readonly #canvasSize = signal({ width: 0, height: 0 });
  readonly #loadedStyle = signal<LoadedStyle | undefined>(undefined);
  readonly #municipalitiesDrawn = signal(false);
  #defaultVerticalFovDegrees = 0;

  readonly #visitedResource = geoJsonResource<VisitedMunicipality>(mapFiles.visited);
  readonly #todoResource = geoJsonResource<TodoMunicipality>(mapFiles.todo);
  readonly #plannedRoutesResource = httpResource<PlannedRoutes>(() => (this.view.overlays.planned() ? this.#routesAccess.plannedRoutesUrl() : undefined));
  protected readonly visited = computed(() => (this.#visitedResource.hasValue() ? this.#visitedResource.value() : undefined));
  protected readonly todo = computed(() => (this.#todoResource.hasValue() ? this.#todoResource.value() : undefined));
  protected readonly plannedRoutes = computed(() => (this.#plannedRoutesResource.hasValue() ? this.#plannedRoutesResource.value() : undefined));
  protected readonly plannedMunicipalities = computed(() => this.plannedRoutes()?.municipalities ?? []);

  protected readonly mapStyleUrl = computed(() => mapStyleUrls[this.view.mapStyle()]);
  protected readonly pointsAtMunicipality = signal(false);

  readonly #selectedName = signal<string | undefined>(undefined);
  protected readonly selectedMunicipality = computed(() => {
    const name = this.#selectedName();
    const features = [...(this.visited()?.features ?? []), ...(this.todo()?.features ?? [])];
    return name === undefined ? undefined : features.find(({ properties }) => properties.name === name)?.properties;
  });

  readonly #hintSeen = signal(localStorage.getItem(hintSeenKey) !== null);
  readonly #hint = computed(() => (this.#municipalitiesDrawn() && !this.#hintSeen() ? this.texts().hint(this.language.formatNumber(statistics.areas)) : undefined));

  readonly #showsRoutesPictures = computed(() => this.#municipalitiesDrawn() && this.view.overlays.routes() && this.#routesAccess.offersPictures());
  readonly #routesNote = computed(() =>
    this.#showsRoutesPictures() && this.#zoom() >= routesHiddenFromZoom && !this.selectedMunicipality() ? this.texts().routesHidden : undefined,
  );
  protected readonly note = computed(() => this.#hint() ?? this.#routesNote());

  readonly #locatedPosition = computed(() => (this.view.position.hasValue() ? this.view.position.value() : undefined));
  protected readonly position = computed(() => {
    const located = this.#locatedPosition();
    return located && 'coordinates' in located ? located.coordinates : undefined;
  });
  protected readonly positionProblem = computed(() => {
    const located = this.#locatedPosition();
    return located && 'problem' in located ? this.texts().positionProblems[located.problem] : undefined;
  });

  readonly #municipalitiesLoadingState = computed<LoadingState>(() => {
    if (this.#visitedResource.error() || this.#todoResource.error()) {
      return 'failed';
    }
    return this.visited() && this.todo() ? 'done' : 'active';
  });
  readonly #municipalitiesLoadingProgress = computed(() => {
    const totalBytes = this.#visitedResource.totalBytes + this.#todoResource.totalBytes;
    const loadedBytes = Math.min(this.#visitedResource.loadedBytes() + this.#todoResource.loadedBytes(), totalBytes);
    return {
      loadedMegabytes: loadedBytes / bytesPerMegabyte,
      totalMegabytes: totalBytes / bytesPerMegabyte,
      percent: Math.floor((loadedBytes / totalBytes) * 100),
    };
  });
  protected readonly loadingSteps = computed<LoadingStep[] | undefined>(() => {
    if (this.#municipalitiesDrawn()) {
      return undefined;
    }
    const baseMapLoaded = this.#map() !== undefined;
    const municipalitiesState = this.#municipalitiesLoadingState();
    return [
      { name: 'app', state: 'done' },
      { name: 'baseMap', state: baseMapLoaded ? 'done' : 'active' },
      {
        name: 'municipalities',
        state: municipalitiesState,
        progress: municipalitiesState === 'active' ? this.#municipalitiesLoadingProgress() : undefined,
      },
      { name: 'drawing', state: baseMapLoaded && municipalitiesState === 'done' ? 'active' : 'pending' },
    ];
  });

  protected readonly visitedPaint = computed(() => this.#municipalityPaint(visitedColor));
  protected readonly todoPaint = computed(() =>
    this.#municipalityPaint([
      'case',
      ['in', ['get', 'name'], ['literal', this.plannedMunicipalities()]],
      plannedColor,
      this.view.overlays.transparent() ? 'transparent' : todoColor,
    ]),
  );

  constructor() {
    effect(() => {
      const map = this.#map();
      const showTerrain = this.view.overlays.terrain();
      if (map) {
        applyTerrain(map, showTerrain);
        if (!showTerrain && map.getPitch() > 0) {
          map.easeTo({ pitch: 0, bearing: 0 });
        }
      }
    });

    effect(() => {
      const map = this.#map();
      const canvasSize = this.#canvasSize();
      if (map && canvasSize.width > 0 && canvasSize.height > 0) {
        map.transform.fov = this.view.overlays.terrain() ? smartphoneCameraVerticalFovDegrees(canvasSize) : this.#defaultVerticalFovDegrees;
        map.triggerRepaint();
      }
    });

    effect(() => {
      const map = this.#map();
      const loadedStyle = this.#loadedStyle();
      if (map && loadedStyle?.url === lightStyleUrl && this.mapStyleUrl() === lightStyleUrl) {
        applyWaterMapStyle(map, loadedStyle.layers, this.view.mapStyle() === 'water');
      }
    });

    effect(() => {
      const map = this.#map();
      const loadedStyle = this.#loadedStyle();
      if (map && loadedStyle?.url === this.mapStyleUrl()) {
        applyLabelLanguage(map, loadedStyle.layers, this.language.language());
      }
    });

    effect(() => {
      const map = this.#map();
      const areShown = this.#showsRoutesPictures();
      if (map && this.#loadedStyle()?.url === this.mapStyleUrl()) {
        applyRoutesPictures(map, areShown);
      }
    });

    effect(() => {
      const map = this.#map();
      const position = this.position();
      if (map && position) {
        untracked(() => this.#showMunicipalityAt(map, position));
      }
    });
  }

  protected onLoad(map: Map): void {
    this.#defaultVerticalFovDegrees = map.transform.fov;
    map.on('style.load', () => {
      applyTerrain(map, this.view.overlays.terrain());
      this.#rememberLoadedStyle(map);
    });
    this.#rememberLoadedStyle(map);
    map.on('zoom', () => this.#zoom.set(map.getZoom()));
    this.#zoom.set(map.getZoom());
    this.#canvasSize.set(canvasSizeOf(map));
    this.#map.set(map);
  }

  protected onResize(): void {
    const map = this.#map();
    if (map) {
      this.#canvasSize.set(canvasSizeOf(map));
    }
  }

  protected onIdle(): void {
    const map = this.#map();
    if (map?.getSource('visited') && map.getSource('todo')) {
      this.#municipalitiesDrawn.set(true);
    }
  }

  protected retryLoading(): void {
    [this.#visitedResource, this.#todoResource].filter((resource) => resource.error()).forEach((resource) => resource.reload());
  }

  protected dismissHint(): void {
    if (this.#hint()) {
      localStorage.setItem(hintSeenKey, 'true');
      this.#hintSeen.set(true);
    }
  }

  protected onMunicipalityClick({ features, point, target: map }: MapMouseEvent): void {
    const name = features?.[0]?.properties?.['name'];
    this.#selectedName.update((selectedName) => (selectedName === name ? undefined : name));

    const visibleHeight = canvasSizeOf(map).height * (1 - cardHeightShareOnPhone);
    if (this.#selectedName() && isPhone() && point.y > visibleHeight) {
      map.panBy([0, point.y - visibleHeight / 2]);
    }
  }

  protected closeMunicipality(): void {
    this.#selectedName.set(undefined);
  }

  #municipalityPaint(color: DataDrivenPropertyValueSpecification<string>): FillLayerSpecification['paint'] {
    const isSelected = ['==', ['get', 'name'], this.#selectedName() ?? ''] as const;
    const opacity = this.view.overlays.transparent() ? transparentOpacity : municipalityOpacity;
    return {
      'fill-color': ['case', isSelected, selectedColor, color],
      'fill-opacity': ['case', isSelected, selectedOpacity, opacity],
    } as FillLayerSpecification['paint'];
  }

  #rememberLoadedStyle(map: Map): void {
    this.#loadedStyle.set({ url: this.mapStyleUrl(), layers: map.getStyle().layers });
  }

  #showMunicipalityAt(map: Map, position: [number, number]): void {
    if (isPhone()) {
      this.menu().close();
    }
    map.flyTo({ center: position, zoom: Math.max(map.getZoom(), positionZoom) });
    map.once('idle', () => {
      const [municipality] = map.queryRenderedFeatures(map.project(position), { layers: ['visited', 'todo'] });
      this.#selectedName.set(municipality?.properties?.['name']);
    });
  }
}

function isPhone(): boolean {
  return window.matchMedia(phoneMediaQuery).matches;
}
