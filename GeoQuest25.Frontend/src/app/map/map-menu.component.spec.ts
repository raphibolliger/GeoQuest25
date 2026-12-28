import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MapMenuComponent } from './map-menu.component';
import { MapView } from './map-view';
import { RoutesAccess } from './routes-access';

describe('MapMenuComponent', () => {
  let fixture: ComponentFixture<MapMenuComponent>;
  const state = signal<RoutesAccess['state'] extends () => infer State ? State : never>('locked');
  const canStartWorkflow = signal(false);
  const offersPictures = signal(true);

  beforeEach(async () => {
    document.documentElement.lang = 'de';
    state.set('locked');
    canStartWorkflow.set(false);
    offersPictures.set(true);
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: RoutesAccess, useValue: { state, canStartWorkflow, offersPictures } }] });
    fixture = TestBed.createComponent(MapMenuComponent);
    await fixture.whenStable();
  });

  function entry(title: string): HTMLElement | undefined {
    return [...fixture.nativeElement.querySelectorAll('[appMenuEntry], label, a, button')].find((element) => element.textContent.includes(title));
  }

  const menu = () => fixture.nativeElement.querySelector('#map-menu') as HTMLElement;

  it('opens with the button and closes with Escape', async () => {
    expect(menu().hasAttribute('inert')).toBe(true);
    fixture.nativeElement.querySelector('[aria-controls="map-menu"]').click();
    await fixture.whenStable();
    expect(menu().hasAttribute('inert')).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(menu().hasAttribute('inert')).toBe(true);
  });

  it('links to the project next to the closed menu', () => {
    const link = entry('Über das Projekt')!;
    expect(link.getAttribute('href')).toBe('/projekt');
    expect(menu().contains(link)).toBe(false);
  });

  it('selects one map style and switches overlays', async () => {
    const view = TestBed.inject(MapView);
    entry('Satellit')!.click();
    entry('3D-Gelände')!.click();
    await fixture.whenStable();
    expect(view.mapStyle()).toBe('satellite');
    expect(view.overlays.terrain()).toBe(true);
    entry('3D-Gelände')!.click();
    expect(view.overlays.terrain()).toBe(false);
  });

  it('offers visitors the pictures of the routes only', async () => {
    expect(entry('Alle Routen')).toBeDefined();
    expect(entry('Geplante Routen')).toBeUndefined();
    expect(entry('Aufgezeichnete Routen')).toBeUndefined();
    expect(entry('Daten aktualisieren')).toBeUndefined();
    offersPictures.set(false);
    await fixture.whenStable();
    expect(entry('Alle Routen')).toBeUndefined();
  });

  it('offers authorized devices the routes and the update', async () => {
    state.set('unlocked');
    offersPictures.set(false);
    canStartWorkflow.set(true);
    await fixture.whenStable();
    expect(entry('Alle Routen')).toBeUndefined();
    expect(entry('Geplante Routen')).toBeDefined();
    expect(entry('Aufgezeichnete Routen')).toBeDefined();
    expect(entry('Daten aktualisieren')).toBeDefined();
  });
});
