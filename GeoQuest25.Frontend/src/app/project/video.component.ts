import { Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { IconComponent } from '../shared/icon.component';
import { ProjectTexts } from './project-texts';

@Component({
  selector: 'app-video',
  imports: [IconComponent],
  template: `
    <div class="relative aspect-video overflow-hidden rounded-2xl bg-panel">
      @if (playerUrl(); as url) {
        <iframe class="size-full" [src]="url" [title]="texts().title" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
      } @else {
        <img src="video-preview.jpg" width="1280" height="720" alt="" class="size-full object-cover" />
        @if (youTubeId()) {
          <button
            type="button"
            class="absolute inset-0 grid cursor-pointer place-items-center focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-gold"
            [attr.aria-label]="texts().play"
            (click)="isPlaying.set(true)"
          >
            <span class="grid size-20 place-items-center rounded-full bg-gold text-night shadow-2xl"><app-icon name="play" class="size-12" /></span>
          </button>
        } @else {
          <p class="absolute top-3 right-3 rounded-full bg-gold px-3 py-1 text-sm font-semibold text-night sm:top-5 sm:right-5 sm:text-base">{{ texts().comingSoon }}</p>
        }
      }
    </div>
    @if (youTubeId() && !isPlaying()) {
      <p class="mt-2 text-sm text-muted">{{ texts().connectionNote }}</p>
    }
  `,
})
export class VideoComponent {
  readonly texts = input.required<ProjectTexts['video']>();
  readonly youTubeId = input.required<string | undefined>();

  protected readonly isPlaying = signal(false);
  protected readonly playerUrl = computed(() => {
    const id = this.youTubeId();
    return id && this.isPlaying() ? this.#sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`) : undefined;
  });

  readonly #sanitizer = inject(DomSanitizer);
}
