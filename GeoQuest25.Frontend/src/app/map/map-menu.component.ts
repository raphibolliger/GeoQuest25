import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { statistics } from '../map-data';
import { IconComponent } from '../shared/icon.component';
import { IconName } from '../shared/icons';
import { LanguageSwitchComponent } from '../shared/language-switch.component';
import { LanguageService } from '../shared/language';
import { MapStyleName, OverlayName } from '../shared/texts';
import { LongPressDirective } from './long-press.directive';
import { MapView } from './map-view';
import { MenuEntryComponent } from './menu-entry.component';
import { RoutesAccess } from './routes-access';
import { RoutesSecretDialogComponent } from './routes-secret-dialog.component';
import { WorkflowDialogComponent } from './workflow-dialog.component';

const mapStyles: { name: MapStyleName; icon: IconName }[] = [
  { name: 'streets', icon: 'streetMap' },
  { name: 'plain', icon: 'plainMap' },
  { name: 'satellite', icon: 'satellite' },
  { name: 'water', icon: 'water' },
];

const publicOverlays: { name: OverlayName; icon: IconName }[] = [
  { name: 'transparent', icon: 'transparent' },
  { name: 'terrain', icon: 'terrain' },
  { name: 'position', icon: 'position' },
];

const routesPicturesOverlay: { name: OverlayName; icon: IconName } = { name: 'routes', icon: 'tracks' };

const protectedOverlays: { name: OverlayName; icon: IconName }[] = [
  { name: 'planned', icon: 'planned' },
  { name: 'tracks', icon: 'tracks' },
];

@Component({
  selector: 'app-map-menu',
  imports: [RouterLink, IconComponent, LanguageSwitchComponent, LongPressDirective, MenuEntryComponent, RoutesSecretDialogComponent, WorkflowDialogComponent],
  templateUrl: './map-menu.component.html',
  host: { '(document:keydown.escape)': 'closeUnlessDialogIsOpen()' },
})
export class MapMenuComponent {
  protected readonly mapStyles = mapStyles;
  protected readonly routesAccess = inject(RoutesAccess);
  protected readonly view = inject(MapView);
  protected readonly language = inject(LanguageService);
  protected readonly texts = this.language.texts;
  protected readonly progress = computed(() => this.texts().menu.progress(this.language.formatNumber(statistics.visitedAreas), this.language.formatNumber(statistics.areas)));
  protected readonly overlays = computed(() => {
    if (this.routesAccess.state() === 'unlocked') {
      return [...publicOverlays, ...protectedOverlays];
    }
    return this.routesAccess.offersPictures() ? [routesPicturesOverlay, ...publicOverlays] : publicOverlays;
  });
  readonly isOpen = signal(false);

  private readonly openButton = viewChild.required<ElementRef<HTMLButtonElement>>('openButton');
  private readonly closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');

  open(): void {
    this.isOpen.set(true);
    setTimeout(() => this.closeButton().nativeElement.focus({ preventScroll: true }));
  }

  close(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
      this.openButton().nativeElement.focus({ preventScroll: true });
    }
  }

  protected closeUnlessDialogIsOpen(): void {
    if (!document.querySelector('dialog[open]')) {
      this.close();
    }
  }
}
