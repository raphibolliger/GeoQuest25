import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { LanguageService } from '../shared/language';
import { WorkflowStartState } from '../shared/texts';
import { RoutesAccess } from './routes-access';
import { workflowRunsUrl } from './workflow-dispatch';

@Component({
  selector: 'app-workflow-dialog',
  template: `
    <dialog #dialog class="dialog" aria-labelledby="workflow-dialog-title">
      <div class="grid gap-3">
        <h2 id="workflow-dialog-title" class="font-semibold">{{ texts().title }}</h2>
        <div role="status" [class.text-red-300]="failed()" [class.text-gold]="state() === 'started'">{{ texts().messages[state()] }}</div>
        @if (state() === 'started') {
          <a class="underline" [href]="workflowRunsUrl" target="_blank" rel="noopener noreferrer">{{ texts().showProgress }}</a>
        }
        <div class="flex justify-end gap-2">
          <button type="button" class="button-secondary" (click)="dialog.close()">{{ language.texts().close }}</button>
          @if (state() !== 'started') {
            <button type="button" class="button-primary" [disabled]="state() === 'starting'" (click)="start()">{{ failed() ? texts().retry : texts().start }}</button>
          }
        </div>
      </div>
    </dialog>
  `,
})
export class WorkflowDialogComponent {
  protected readonly workflowRunsUrl = workflowRunsUrl;
  protected readonly language = inject(LanguageService);
  protected readonly texts = computed(() => this.language.texts().workflow);
  protected readonly state = signal<WorkflowStartState>('idle');
  protected readonly failed = computed(() => !['idle', 'starting', 'started'].includes(this.state()));

  readonly #routesAccess = inject(RoutesAccess);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    if (this.state() !== 'starting') {
      this.state.set('idle');
    }
    this.dialog().nativeElement.showModal();
  }

  protected async start(): Promise<void> {
    if (this.state() !== 'starting') {
      this.state.set('starting');
      this.state.set(await this.#routesAccess.startWorkflow());
    }
  }
}
