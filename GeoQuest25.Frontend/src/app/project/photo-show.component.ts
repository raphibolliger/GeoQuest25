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
      <button
        type="button"
        class="absolute right-3 bottom-3 grid size-11 cursor-pointer place-items-center rounded-full bg-night/60 hover:bg-night focus-visible:outline-2 focus-visible:outline-gold"
        [attr.aria-label]="isRunning() ? texts().pause : texts().play"
        (click)="isRunning.set(!isRunning())"
      >
        <app-icon class="size-6" [name]="isRunning() ? 'pause' : 'play'" />
      </button>
    </div>
  `,
})
export class PhotoShowComponent {
  readonly texts = input.required<ProjectTexts['photos']>();

  protected readonly isRunning = signal(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  readonly #order = mixPhotos(photoCount);
  readonly #position = signal(0);
  readonly #lastLoadedPosition = signal(-1);

  protected readonly photos = computed(() => {
    const current = this.#position();
    return [current - 1, current, current + 1].filter((position) => position >= 0).map((position) => ({ position, url: this.#photoUrl(position), isNext: position > current }));
  });

  constructor() {
    effect((onCleanup) => {
      const next = this.#position() + 1;
      if (this.isRunning() && this.#lastLoadedPosition() >= next) {
        const timer = setTimeout(() => this.#position.set(next), millisecondsPerPhoto);
        onCleanup(() => clearTimeout(timer));
      }
    });
  }

  protected onLoad(position: number): void {
    this.#lastLoadedPosition.update((lastPosition) => Math.max(lastPosition, position));
  }

  #photoUrl(position: number): string {
    const number = this.#order[position % photoCount];
    return `photos/${String(number).padStart(2, '0')}.webp`;
  }
}
