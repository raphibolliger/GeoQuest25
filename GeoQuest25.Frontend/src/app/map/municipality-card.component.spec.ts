import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LanguageService } from '../shared/language';
import { Municipality, VisitedMunicipality } from './municipality';
import { MunicipalityCardComponent } from './municipality-card.component';

const visited: VisitedMunicipality = {
  name: 'Beispielwil',
  country: 'CH',
  canton: 21,
  firstVisit: '2024-05-04',
  lastVisit: '2025-06-07',
  firstTour: { sport: 'cycling', kilometers: 84.26, newMunicipalities: 12 },
  activities: { running: 3, cycling: 21 },
};

function render(municipality: Municipality, isPlanned = false): ComponentFixture<MunicipalityCardComponent> {
  document.documentElement.lang = 'de';
  const fixture = TestBed.createComponent(MunicipalityCardComponent);
  fixture.componentRef.setInput('municipality', municipality);
  fixture.componentRef.setInput('isPlanned', isPlanned);
  fixture.detectChanges();
  return fixture;
}

function textOf(fixture: ComponentFixture<unknown>): string {
  const texts = document.createTreeWalker(fixture.nativeElement, NodeFilter.SHOW_TEXT);
  let joined = '';
  while (texts.nextNode()) {
    joined += ` ${texts.currentNode.textContent}`;
  }
  return joined.replace(/\s+/g, ' ');
}

describe('MunicipalityCardComponent', () => {
  it('shows the first visit and all activities', () => {
    const text = textOf(render(visited));
    expect(text).toContain('Beispielwil Kanton Tessin');
    expect(text).toContain('Erster Besuch 4. Mai 2024 Velo, 84.3 km 12 neue Gemeinden auf dieser Tour');
    expect(text).toContain('Alle Aktivitäten Velo 21 Joggen 3');
    expect(text).toContain('Letzter Besuch: 7. Juni 2025');
  });

  it('follows the language', () => {
    const fixture = render(visited);
    TestBed.inject(LanguageService).select('en');
    fixture.detectChanges();
    expect(textOf(fixture)).toContain('Canton of Ticino');
    expect(textOf(fixture)).toContain('First visit May 4, 2024 Cycling, 84.3 km');
    localStorage.clear();
  });

  it('leaves out the latest visit when there was only one', () => {
    expect(textOf(render({ ...visited, lastVisit: visited.firstVisit }))).not.toContain('Letzter Besuch');
  });

  it('names the country outside of Switzerland', () => {
    expect(textOf(render({ ...visited, country: 'LI', canton: undefined }))).toContain('Fürstentum Liechtenstein');
  });

  it('explains a shared territory without own activities', () => {
    const text = textOf(render({ ...visited, owners: ['Oberdorf', 'Unterdorf'], activities: {} }));
    expect(text).toContain('Dieses Gebiet gehört Oberdorf und Unterdorf gemeinsam.');
    expect(text).not.toContain('Alle Aktivitäten');
  });

  it('explains an area without a municipality', () => {
    expect(textOf(render({ ...visited, owners: [] }))).toContain('Dieses Gebiet gehört zu keiner Gemeinde.');
  });

  it('shows a municipality that is still to go', () => {
    const text = textOf(render({ name: 'Fernwil', country: 'CH', canton: 1 }, true));
    expect(text).toContain('Noch nicht besucht');
    expect(text).toContain('Eine geplante Route führt hier durch.');
  });
});
