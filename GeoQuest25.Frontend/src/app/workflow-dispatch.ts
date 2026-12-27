const workflowUrl = 'https://api.github.com/repos/raphibolliger/GeoQuest25/actions/workflows/run-processing.yml';
export const workflowRunsUrl = 'https://github.com/raphibolliger/GeoQuest25/actions/workflows/run-processing.yml';

const fileNamePurpose = 'dispatch';

export interface EncryptedDispatchToken {
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

export type WorkflowStartResult = 'started' | 'token-missing' | 'token-undecryptable' | 'token-rejected' | 'forbidden' | 'workflow-not-found' | 'connection-failed' | 'failed';

export async function startWorkflow(routesSecret: string): Promise<WorkflowStartResult> {
  let encryptedToken: EncryptedDispatchToken | undefined;
  try {
    encryptedToken = await fetchEncryptedDispatchToken(routesSecret);
  } catch {
    return 'connection-failed';
  }
  if (!encryptedToken) {
    return 'token-missing';
  }

  let token: string;
  try {
    token = await decryptDispatchToken(encryptedToken, routesSecret);
  } catch {
    return 'token-undecryptable';
  }

  try {
    const response = await fetch(`${workflowUrl}/dispatches`, {
      method: 'POST',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
      body: JSON.stringify({ ref: 'main' }),
    });
    return workflowStartResult(response);
  } catch {
    return 'connection-failed';
  }
}

export async function fetchEncryptedDispatchToken(routesSecret: string): Promise<EncryptedDispatchToken | undefined> {
  const url = new URL(`assets/${await dispatchTokenFileName(routesSecret)}`, document.baseURI).href;
  const response = await fetch(url, { cache: 'no-cache' });
  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(`Loading the dispatch token failed with status ${response.status}`);
  }
  const content: unknown = await response.json().catch(() => undefined);
  return isEncryptedDispatchToken(content) ? content : undefined;
}

export async function dispatchTokenFileName(routesSecret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(routesSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hmac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(fileNamePurpose));
  const hex = Array.from(new Uint8Array(hmac))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `dispatch-${hex}.json`;
}

export async function decryptDispatchToken(encryptedToken: EncryptedDispatchToken, routesSecret: string): Promise<string> {
  const secretKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(routesSecret), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: bytesFromBase64(encryptedToken.salt), iterations: encryptedToken.iterations },
    secretKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytesFromBase64(encryptedToken.iv) }, key, bytesFromBase64(encryptedToken.ciphertext));
  return new TextDecoder().decode(plaintext);
}

function workflowStartResult(response: Response): WorkflowStartResult {
  if (response.ok) {
    return 'started';
  }
  switch (response.status) {
    case 401:
      return 'token-rejected';
    case 403:
    case 429:
      return 'forbidden';
    case 404:
      return 'workflow-not-found';
    default:
      return 'failed';
  }
}

function isEncryptedDispatchToken(content: unknown): content is EncryptedDispatchToken {
  if (!content || typeof content !== 'object') {
    return false;
  }
  const { iterations, salt, iv, ciphertext } = content as Partial<EncryptedDispatchToken>;
  return typeof iterations === 'number' && typeof salt === 'string' && typeof iv === 'string' && typeof ciphertext === 'string';
}

function bytesFromBase64(base64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}
