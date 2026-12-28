import { Component, input } from '@angular/core';
import { IconComponent } from '../shared/icon.component';
import { IconName } from '../shared/icons';
import { EntryTexts } from '../shared/texts';

@Component({
  selector: '[appMenuEntry]',
  imports: [IconComponent],
  template: `
    <app-icon class="size-6 text-muted group-has-checked:text-gold" [name]="icon()" />
    <span class="grid min-w-0 flex-1 text-[0.9375rem] leading-snug">
      <span class="font-medium">{{ appMenuEntry().title }}</span>
      <span class="text-[0.8125rem] text-muted">{{ appMenuEntry().description }}</span>
    </span>
    <ng-content />
  `,
  host: {
    class:
      'group flex w-full cursor-pointer items-center gap-3.5 rounded-xl px-3 py-2 text-left hover:bg-white/10 has-focus-visible:outline-2 has-focus-visible:outline-gold focus-visible:outline-2 focus-visible:outline-gold',
  },
})
export class MenuEntryComponent {
  readonly appMenuEntry = input.required<EntryTexts>();
  readonly icon = input.required<IconName>();
}
