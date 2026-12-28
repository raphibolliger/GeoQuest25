import { computed, Injectable, resource } from '@angular/core';
import { mapFiles } from '../map-data';
import { fetchEncryptedDispatchToken, startWorkflow, WorkflowStartResult } from './workflow-dispatch';

const storageKey = 'routesSecret';
const tracksFileMagic = 'PMTiles';

@Injectable({ providedIn: 'root' })
export class RoutesAccess {
  readonly #tracksUrlResource = resource({ loader: findTracksUrl });
  readonly tracksUrl = computed(() => (this.#tracksUrlResource.hasValue() ? this.#tracksUrlResource.value() : undefined));
  readonly state = computed(() => {
    if (this.#tracksUrlResource.isLoading()) {
      return 'checking';
    }
    return this.tracksUrl() ? 'unlocked' : 'locked';
  });

  readonly #workflowStartAvailable = resource({
    params: () => (this.tracksUrl() ? (localStorage.getItem(storageKey) ?? undefined) : undefined),
    loader: async ({ params: routesSecret }) => (await fetchEncryptedDispatchToken(routesSecret)) !== undefined,
  });
  readonly canStartWorkflow = computed(() => this.#workflowStartAvailable.hasValue() && this.#workflowStartAvailable.value());

  async unlock(secret: string): Promise<boolean> {
    const url = secret ? await probeTracksUrl(secret).catch(() => undefined) : undefined;
    if (!url) {
      return false;
    }
    localStorage.setItem(storageKey, secret);
    this.#tracksUrlResource.set(url);
    return true;
  }

  async startWorkflow(): Promise<WorkflowStartResult> {
    const routesSecret = localStorage.getItem(storageKey);
    return routesSecret ? startWorkflow(routesSecret) : 'token-missing';
  }
}

async function findTracksUrl(): Promise<string | undefined> {
  const secretFromUrl = new URLSearchParams(window.location.search).get('routes');
  const candidates = new Set([secretFromUrl, localStorage.getItem(storageKey)].filter((secret) => secret !== null));

  for (const secret of candidates) {
    const url = await probeTracksUrl(secret);
    if (url) {
      localStorage.setItem(storageKey, secret);
      return url;
    }
  }

  localStorage.removeItem(storageKey);
  return undefined;
}

async function probeTracksUrl(secret: string): Promise<string | undefined> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  const url = new URL(`assets/${mapFiles.tracksFilePrefix}-${hash}.pmtiles`, document.baseURI).href;
  const response = await fetch(url, { headers: { Range: `bytes=0-${tracksFileMagic.length - 1}` } });
  if (!response.ok) {
    return undefined;
  }
  const firstBytes = (await response.bytes()).slice(0, tracksFileMagic.length);
  return new TextDecoder().decode(firstBytes) === tracksFileMagic ? url : undefined;
}
