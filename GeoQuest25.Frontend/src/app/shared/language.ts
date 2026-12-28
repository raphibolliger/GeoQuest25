import { computed, effect, Injectable, signal } from '@angular/core';
import { formatDate, formatNumber } from './format';
import { Texts } from './texts';
import { germanTexts } from './texts.de';
import { englishTexts } from './texts.en';

export type Language = 'de' | 'en';

export const locales: Readonly<Record<Language, string>> = { de: 'de-CH', en: 'en-US' };

const texts: Readonly<Record<Language, Texts>> = { de: germanTexts, en: englishTexts };

@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly #language = signal<Language>(document.documentElement.lang === 'de' ? 'de' : 'en');

  readonly language = this.#language.asReadonly();
  readonly texts = computed(() => texts[this.language()]);

  constructor() {
    effect(() => {
      document.documentElement.lang = this.language();
    });
  }

  select(language: Language): void {
    localStorage.setItem('language', language);
    this.#language.set(language);
  }

  formatDate(date: string | Date): string {
    return formatDate(date, locales[this.language()]);
  }

  formatNumber(value: number, fractionDigits?: number): string {
    return formatNumber(value, locales[this.language()], fractionDigits);
  }
}
