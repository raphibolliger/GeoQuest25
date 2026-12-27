import { DatePipe } from '@angular/common';
import { Component, computed, input, resource } from '@angular/core';
import { findRoutesImage } from './routes-image';

@Component({
  selector: 'app-routes-image',
  imports: [DatePipe],
  templateUrl: './routes-image.component.html',
})
export class RoutesImageComponent {
  readonly version = input.required<string>();

  readonly #imageResource = resource({
    params: () => this.version(),
    loader: ({ params: version }) => findRoutesImage(version),
  });
  readonly image = computed(() => (this.#imageResource.hasValue() ? this.#imageResource.value() : undefined));
}
