import { Component, inject, input, output } from '@angular/core';
import { LanguageService } from '../shared/language';
import { LoadingStepName } from '../shared/texts';

export type LoadingState = 'pending' | 'active' | 'done' | 'failed';

export interface LoadingStep {
  name: LoadingStepName;
  state: LoadingState;
  progress?: { loadedMegabytes: number; totalMegabytes: number; percent: number };
}

@Component({
  selector: 'app-loading-card',
  templateUrl: './loading-card.component.html',
  host: { class: 'fixed inset-0 grid place-items-center p-4 pointer-events-none' },
})
export class LoadingCardComponent {
  readonly steps = input.required<LoadingStep[]>();
  readonly retry = output<void>();

  protected readonly language = inject(LanguageService);
  protected readonly texts = this.language.texts;
}
