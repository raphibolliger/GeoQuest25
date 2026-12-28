import { Component, computed, effect, input, signal } from '@angular/core';
import { IconComponent } from '../shared/icon.component';
import { mixPhotos } from './photo-order';
import { ProjectTexts } from './project-texts';

export const photoCount = 23;
export const millisecondsPerPhoto = 5000;

@Component({
  selector: 'app-photo-show',
  imports: [IconComponent],
  template: `
    <div class="relative aspect-4/3 overflow-hidden rounded-2xl bg-panel" role="group" [attr.aria-label]="texts().title">
      @for (photo of photos(); track photo.position) {
        <div class="absolute inset-0 overflow-hidden transition-opacity duration-1000 motion-reduce:transition-none" [class.opacity-0]="photo.isNext">
          <img loading="lazy" alt="" class="absolute size-full scale-125 object-cover blur-2xl" [src]="photo.url" />
          <img loading="lazy" alt="" class="absolute size-full object-contain" [src]="photo.url" (load)="onLoad(photo.position)" />
        </div>
      }
      <div class="absolute inset-x-3 bottom-3 flex gap-2">
        <button type="button" [class]="buttonClass" [attr.aria-label]="texts().previous" (click)="showPrevious()">
          <app-icon class="size-6" name="previous" />
        </button>
        <button type="button" [class]="buttonClass" [attr.aria-label]="texts().next" (click)="showNext()">
          <app-icon class="size-6" name="next" />
        </button>
        <button type="button" class="ml-auto" [class]="buttonClass" [attr.aria-label]="isRunning() ? texts().pause : texts().play" (click)="isRunning.set(!isRunning())">
          <app-icon class="size-6" [name]="isRunning() ? 'pause' : 'play'" />
        </button>
      </div>
    </div>
  `,
})
export class PhotoShowComponent {
  readonly texts = input.required<ProjectTexts['photos']>();

  protected readonly buttonClass = 'grid size-11 cursor-pointer place-items-center rounded-full bg-night/60 hover:bg-night focus-visible:outline-2 focus-visible:outline-gold';
  protected readonly isRunning = signal(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  readonly #order = mixPhotos(photoCount);
  readonly #position = signal(0);
  readonly #lastLoadedPosition = signal(-1);
  readonly #hasLoadedPhoto = computed(() => this.#lastLoadedPosition() >= 0);

  protected readonly photos = computed(() => {
    const current = this.#position();
    const positions = this.#hasLoadedPhoto() ? [current - 1, current, current + 1] : [current, current + 1];
    return positions.map((position) => ({ position, url: this.#photoUrl(position), isNext: position > current }));
  });

  constructor() {
    effect((onCleanup) => {
      const next = this.#position() + 1;
      if (this.isRunning() && this.#lastLoadedPosition() >= next) {
        const timer = setTimeout(() => this.showNext(), millisecondsPerPhoto);
        onCleanup(() => clearTimeout(timer));
      }
    });
  }

  protected showPrevious(): void {
    this.#position.update((position) => position - 1);
  }

  protected showNext(): void {
    this.#position.update((position) => position + 1);
  }

  protected onLoad(position: number): void {
    this.#lastLoadedPosition.update((lastPosition) => Math.max(lastPosition, position));
  }

  #photoUrl(position: number): string {
    const number = this.#order.at(position % photoCount);
    return `photos/${String(number).padStart(2, '0')}.webp`;
  }
}
