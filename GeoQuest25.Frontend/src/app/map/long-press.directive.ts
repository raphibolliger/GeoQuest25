import { Directive, output } from '@angular/core';

const longPressMs = 4000;

@Directive({
  selector: '[appLongPress]',
  host: {
    class: 'select-none [-webkit-touch-callout:none]',
    '(pointerdown)': 'start()',
    '(pointerup)': 'cancel()',
    '(pointerleave)': 'cancel()',
    '(pointercancel)': 'cancel()',
    '(contextmenu)': '$event.preventDefault()',
    '(click)': 'swallowClickAfterLongPress($event)',
  },
})
export class LongPressDirective {
  readonly appLongPress = output<void>();

  #timer: ReturnType<typeof setTimeout> | undefined;
  #fired = false;

  protected start(): void {
    this.#fired = false;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#fired = true;
      this.appLongPress.emit();
    }, longPressMs);
  }

  protected cancel(): void {
    clearTimeout(this.#timer);
  }

  protected swallowClickAfterLongPress(event: Event): void {
    if (this.#fired) {
      this.#fired = false;
      event.preventDefault();
    }
  }
}
