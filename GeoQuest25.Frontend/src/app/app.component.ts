import { Component, computed, effect, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Location } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { LoadingCardComponent, LoadingStep } from './map/loading-card.component';
import { MapPageComponent } from './map/map-page.component';
import { LanguageService } from './shared/language';

const appLoading: LoadingStep[] = [
  { name: 'app', state: 'active' },
  { name: 'baseMap', state: 'pending' },
  { name: 'municipalities', state: 'pending' },
  { name: 'drawing', state: 'pending' },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LoadingCardComponent, MapPageComponent],
  template: `
    @defer (when mapWasOpened()) {
      <app-map-page [class.invisible]="!isMapOpen()" [attr.inert]="isMapOpen() ? null : ''" />
    } @placeholder {
      @if (isMapOpen()) {
        <app-loading-card [steps]="appLoading" />
      }
    } @error {
      <app-loading-card [steps]="appFailed" (retry)="reloadPage()" />
    }
    <router-outlet />
  `,
})
export class AppComponent {
  protected readonly appLoading = appLoading;
  protected readonly appFailed = appLoading.map((step): LoadingStep => (step.name === 'app' ? { ...step, state: 'failed' } : step));

  readonly #url = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: inject(Location).path() },
  );
  protected readonly isMapOpen = computed(() => ['', '/'].includes(this.#url().split(/[?#]/)[0]));
  protected readonly mapWasOpened = linkedSignal<boolean, boolean>({
    source: this.isMapOpen,
    computation: (isMapOpen, previous) => isMapOpen || (previous?.value ?? false),
  });

  constructor() {
    const title = inject(Title);
    const texts = inject(LanguageService).texts;
    effect(() => {
      const { map, project } = texts().pageTitles;
      title.setTitle(this.isMapOpen() ? map : project);
    });
  }

  protected reloadPage(): void {
    window.location.reload();
  }
}
