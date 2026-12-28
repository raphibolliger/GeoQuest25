import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { statistics } from '../map-data';
import { LanguageService } from '../shared/language';
import { ProjectPageComponent } from './project-page.component';

describe('ProjectPageComponent', () => {
  it.each([
    ['de', ['Wie alles begann', 'Aktivitäten nach Sportart', 'Fragen und Antworten', 'Quellen']],
    ['en', ['How it all began', 'Activities by sport', 'Questions and answers', 'Sources']],
  ] as const)('shows the project in %s', async (language, titles) => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.inject(LanguageService).select(language);
    const fixture = TestBed.createComponent(ProjectPageComponent);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    expect([...page.querySelectorAll('h1, h2')].map((title) => title.textContent)).toEqual(titles);
    expect(page.querySelectorAll('details')).toHaveLength(6);
    expect(page.querySelector('dd')?.textContent).toBe(TestBed.inject(LanguageService).formatNumber(statistics.visitedAreas));
    localStorage.clear();
  });
});
