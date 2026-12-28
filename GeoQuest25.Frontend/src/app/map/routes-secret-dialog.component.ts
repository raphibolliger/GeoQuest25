import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { LanguageService } from '../shared/language';
import { MapView } from './map-view';
import { RoutesAccess } from './routes-access';

@Component({
  selector: 'app-routes-secret-dialog',
  template: `
    <dialog #dialog class="dialog">
      <form class="grid gap-3" (submit)="submit($event, secret.value)">
        <label for="routes-secret" class="font-semibold">{{ texts().routesSecret.label }}</label>
        <input
          #secret
          id="routes-secret"
          type="text"
          class="rounded-lg border border-white/30 bg-night px-3 py-2 text-base"
          [class.border-red-400]="rejected()"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          (input)="rejected.set(false)"
        />
        @if (rejected()) {
          <div class="text-sm text-red-300" role="alert">{{ texts().routesSecret.unknown }}</div>
        }
        <div class="flex justify-end gap-2">
          <button type="button" class="button-secondary" (click)="dialog.close()">{{ texts().cancel }}</button>
          <button type="submit" class="button-primary">{{ texts().routesSecret.save }}</button>
        </div>
      </form>
    </dialog>
  `,
})
export class RoutesSecretDialogComponent {
  protected readonly texts = inject(LanguageService).texts;
  protected readonly rejected = signal(false);

  readonly #routesAccess = inject(RoutesAccess);
  readonly #view = inject(MapView);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.rejected.set(false);
    this.dialog().nativeElement.showModal();
  }

  protected async submit(event: Event, secret: string): Promise<void> {
    event.preventDefault();
    if (await this.#routesAccess.unlock(secret.trim())) {
      this.#view.overlays.tracks.set(true);
      this.dialog().nativeElement.close();
    } else {
      this.rejected.set(true);
    }
  }
}
