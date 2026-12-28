import { Injectable, resource, signal, WritableSignal } from '@angular/core';
import { MapStyleName, OverlayName } from '../shared/texts';
import { locate } from './position';

const mapStyleShortcuts: Partial<Record<string, MapStyleName>> = { 1: 'plain', 2: 'streets', 3: 'satellite', 4: 'water' };
const transparentShortcut = 'h';

@Injectable({ providedIn: 'root' })
export class MapView {
  readonly mapStyle = signal<MapStyleName>('streets');
  readonly overlays: Readonly<Record<OverlayName, WritableSignal<boolean>>> = {
    routes: signal(false),
    transparent: signal(false),
    terrain: signal(false),
    planned: signal(false),
    position: signal(false),
    tracks: signal(false),
  };

  readonly position = resource({
    params: () => (this.overlays.position() ? {} : undefined),
    loader: locate,
  });

  applyShortcut(event: KeyboardEvent): void {
    if (!event.ctrlKey) {
      return;
    }
    const mapStyle = mapStyleShortcuts[event.key];
    if (mapStyle) {
      this.mapStyle.set(mapStyle);
    } else if (event.key === transparentShortcut) {
      this.overlays.transparent.update((transparent) => !transparent);
    }
  }
}
