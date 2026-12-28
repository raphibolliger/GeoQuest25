import { TestBed } from '@angular/core/testing';
import { MapView } from './map-view';

describe('MapView', () => {
  let view: MapView;

  beforeEach(() => (view = TestBed.inject(MapView)));

  it('starts with the routes for visitors as the only overlay', () => {
    const shown = Object.entries(view.overlays).filter(([, isShown]) => isShown());
    expect(shown.map(([name]) => name)).toEqual(['routes']);
  });

  it.each([
    ['1', 'plain'],
    ['2', 'streets'],
    ['3', 'satellite'],
    ['4', 'water'],
  ])('selects the map style with Ctrl+%s', (key, mapStyle) => {
    view.applyShortcut(new KeyboardEvent('keydown', { key, ctrlKey: true }));
    expect(view.mapStyle()).toBe(mapStyle);
  });

  it('toggles the municipalities with Ctrl+h', () => {
    const shortcut = new KeyboardEvent('keydown', { key: 'h', ctrlKey: true });
    view.applyShortcut(shortcut);
    expect(view.overlays.transparent()).toBe(true);
    view.applyShortcut(shortcut);
    expect(view.overlays.transparent()).toBe(false);
  });

  it('ignores keys without Ctrl', () => {
    view.applyShortcut(new KeyboardEvent('keydown', { key: '3' }));
    expect(view.mapStyle()).toBe('streets');
  });
});
