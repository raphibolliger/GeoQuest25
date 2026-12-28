import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LongPressDirective } from './long-press.directive';

@Component({
  imports: [LongPressDirective],
  template: `<label (appLongPress)="longPresses = longPresses + 1"><input type="checkbox" /></label>`,
})
class HostComponent {
  longPresses = 0;
}

describe('LongPressDirective', () => {
  let host: HostComponent;
  let label: HTMLLabelElement;
  let checkbox: HTMLInputElement;

  beforeEach(() => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    host = fixture.componentInstance;
    label = fixture.nativeElement.querySelector('label');
    checkbox = fixture.nativeElement.querySelector('input');
  });

  afterEach(() => vi.useRealTimers());

  function press(milliseconds: number): void {
    label.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(milliseconds);
    label.dispatchEvent(new Event('pointerup'));
    label.click();
  }

  it('fires after four seconds and does not toggle', () => {
    press(4000);
    expect(host.longPresses).toBe(1);
    expect(checkbox.checked).toBe(false);
  });

  it('keeps toggling on a short press', () => {
    press(200);
    vi.advanceTimersByTime(10_000);
    expect(host.longPresses).toBe(0);
    expect(checkbox.checked).toBe(true);
  });

  it('toggles again after a long press', () => {
    press(4000);
    press(200);
    expect(checkbox.checked).toBe(true);
  });
});
