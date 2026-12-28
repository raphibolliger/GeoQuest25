import { Component, computed, inject, resource } from '@angular/core';
import { mapFiles } from '../map-data';
import { LanguageService } from '../shared/language';
import { MenuEntryComponent } from './menu-entry.component';
import { findRoutesImage } from './routes-image';

@Component({
  selector: 'app-routes-image',
  imports: [MenuEntryComponent],
  templateUrl: './routes-image.component.html',
})
export class RoutesImageComponent {
  protected readonly language = inject(LanguageService);
  protected readonly texts = this.language.texts;

  readonly #imageResource = resource({ loader: () => findRoutesImage(mapFiles.tracksFilePrefix) });
  protected readonly image = computed(() => (this.#imageResource.hasValue() ? this.#imageResource.value() : undefined));
  protected readonly caption = computed(() => {
    const publishedAt = this.image()?.publishedAt;
    return this.texts().routesPicture.caption(publishedAt && this.language.formatDate(publishedAt));
  });
}
