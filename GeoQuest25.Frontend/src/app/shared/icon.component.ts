import { Component, computed, input } from '@angular/core';
import { IconName, icons } from './icons';

@Component({
  selector: 'app-icon',
  template: `
    <svg class="size-full" [attr.viewBox]="icon().viewBox" fill="currentColor" aria-hidden="true">
      @for (path of icon().paths; track path) {
        <path [attr.d]="path" />
      }
    </svg>
  `,
  host: { class: 'inline-block shrink-0' },
})
export class IconComponent {
  readonly name = input.required<IconName>();

  readonly icon = computed(() => icons[this.name()]);
}
