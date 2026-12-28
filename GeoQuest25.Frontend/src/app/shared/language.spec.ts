import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language';

function createService(documentLanguage: string): LanguageService {
  document.documentElement.lang = documentLanguage;
  return TestBed.inject(LanguageService);
}

describe('LanguageService', () => {
  afterEach(() => localStorage.clear());

  it.each([
    ['de', 'de', 'Schliessen'],
    ['en', 'en', 'Close'],
  ])('starts with the language of the document: %s', (documentLanguage, language, close) => {
    const service = createService(documentLanguage);
    expect(service.language()).toBe(language);
    expect(service.texts().close).toBe(close);
  });

  it('remembers the selected language', () => {
    const service = createService('en');
    service.select('de');
    TestBed.tick();
    expect(service.texts().close).toBe('Schliessen');
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem('language')).toBe('de');
  });

  it('stores nothing as long as nothing is selected', () => {
    createService('en');
    TestBed.tick();
    expect(localStorage.getItem('language')).toBeNull();
  });

  it('formats dates and numbers for the language', () => {
    const service = createService('de');
    expect(service.formatDate('2026-12-27')).toBe('27. Dezember 2026');
    expect(service.formatNumber(2.14, 1)).toBe('2.1');
    service.select('en');
    expect(service.formatDate('2026-12-27')).toBe('December 27, 2026');
    expect(service.formatNumber(2137)).toBe('2,137');
  });
});
