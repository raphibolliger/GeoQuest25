import { computed, Injectable, resource } from '@angular/core';
import { mapFiles } from '../map-data';
import { areRoutesPicturesPublished } from './routes-pictures';
import { fetchEncryptedDispatchToken, startWorkflow, WorkflowStartResult } from './workflow-dispatch';

const storageKey = 'routesSecret';
const tracksFileMagic = 'PMTiles';

interface ProtectedFiles {
  tracksUrl: string;
  plannedRoutesUrl: string;
}

@Injectable({ providedIn: 'root' })
export class RoutesAccess {
  readonly #protectedFilesResource = resource({ loader: findProtectedFiles });
  readonly #protectedFiles = computed(() => (this.#protectedFilesResource.hasValue() ? this.#protectedFilesResource.value() : undefined));
  readonly tracksUrl = computed(() => this.#protectedFiles()?.tracksUrl);
  readonly plannedRoutesUrl = computed(() => this.#protectedFiles()?.plannedRoutesUrl);
  readonly state = computed(() => {
    if (this.#protectedFilesResource.isLoading()) {
      return 'checking';
    }
    return this.#protectedFiles() ? 'unlocked' : 'locked';
  });

  readonly #picturesPublished = resource({
    params: () => (this.state() === 'locked' ? {} : undefined),
    loader: areRoutesPicturesPublished,
  });
  readonly offersPictures = computed(() => this.state() === 'locked' && this.#picturesPublished.hasValue() && this.#picturesPublished.value());

  readonly #workflowStartAvailable = resource({
    params: () => (this.#protectedFiles() ? (localStorage.getItem(storageKey) ?? undefined) : undefined),
    loader: async ({ params: routesSecret }) => (await fetchEncryptedDispatchToken(routesSecret)) !== undefined,
  });
  readonly canStartWorkflow = computed(() => this.#workflowStartAvailable.hasValue() && this.#workflowStartAvailable.value());

  async unlock(secret: string): Promise<boolean> {
    const protectedFiles = secret ? await probeSecret(secret).catch(() => undefined) : undefined;
    if (!protectedFiles) {
      return false;
    }
    localStorage.setItem(storageKey, secret);
    this.#protectedFilesResource.set(protectedFiles);
    return true;
  }

  async startWorkflow(): Promise<WorkflowStartResult> {
    const routesSecret = localStorage.getItem(storageKey);
    return routesSecret ? startWorkflow(routesSecret) : 'token-missing';
  }
}

async function findProtectedFiles(): Promise<ProtectedFiles | undefined> {
  const secretFromUrl = new URLSearchParams(window.location.search).get('routes');
  const candidates = new Set([secretFromUrl, localStorage.getItem(storageKey)].filter((secret) => secret !== null));

  for (const secret of candidates) {
    const protectedFiles = await probeSecret(secret);
    if (protectedFiles) {
      localStorage.setItem(storageKey, secret);
      return protectedFiles;
    }
  }

  localStorage.removeItem(storageKey);
  return undefined;
}

async function probeSecret(secret: string): Promise<ProtectedFiles | undefined> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  const protectedFiles = {
    tracksUrl: new URL(`assets/${mapFiles.tracksFilePrefix}-${hash}.pmtiles`, document.baseURI).href,
    plannedRoutesUrl: new URL(`assets/${mapFiles.plannedRoutesFilePrefix}-${hash}.geojson`, document.baseURI).href,
  };
  const response = await fetch(protectedFiles.tracksUrl, { headers: { Range: `bytes=0-${tracksFileMagic.length - 1}` } });
  if (!response.ok) {
    return undefined;
  }
  const firstBytes = (await response.bytes()).slice(0, tracksFileMagic.length);
  return new TextDecoder().decode(firstBytes) === tracksFileMagic ? protectedFiles : undefined;
}
