import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { statistics } from '../map-data';
import { LanguageService } from '../shared/language';
import { newMunicipalitiesUntil } from './milestones';
import { ProjectPageComponent } from './project-page.component';

describe('ProjectPageComponent', () => {
  it.each([
    ['de', 'Fragen und Antworten'],
    ['en', 'Questions and answers'],
  ] as const)('shows the project in %s', async (language, questionsTitle) => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.inject(LanguageService).select(language);
    const fixture = TestBed.createComponent(ProjectPageComponent);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.textContent).toContain(questionsTitle);
    expect(page.querySelectorAll('details')).toHaveLength(11);
    expect(page.querySelectorAll('figure li')).toHaveLength(statistics.visitsByYear.length);
    expect(page.querySelector('dd')?.textContent).toBe(TestBed.inject(LanguageService).formatNumber(statistics.visitedAreas));
    localStorage.clear();
  });

  it('counts every visited municipality in exactly one year', () => {
    expect(newMunicipalitiesUntil(statistics.visitsByYear.at(-1)!.year)).toBe(statistics.visitedAreas);
  });
});
