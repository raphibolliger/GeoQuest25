import { Component, inject } from '@angular/core';
import { Language, LanguageService } from './language';

const options: { language: Language; label: string }[] = [
  { language: 'de', label: 'Deutsch' },
  { language: 'en', label: 'English' },
];

@Component({
  selector: 'app-language-switch',
  template: `
    <div class="flex rounded-full bg-white/10 p-1 text-sm" role="group" [attr.aria-label]="language.texts().menu.language">
      @for (option of options; track option.language) {
        <button
          type="button"
          class="cursor-pointer rounded-full px-3 py-1.5 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-night"
          [attr.lang]="option.language"
          [attr.aria-pressed]="option.language === language.language()"
          (click)="language.select(option.language)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
})
export class LanguageSwitchComponent {
  protected readonly options = options;
  protected readonly language = inject(LanguageService);
}
