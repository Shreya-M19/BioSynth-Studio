// @ts-ignore - shared isomorphic ES module
import { handleBrowserApi } from './browser_engine.js';

let cachedBrowserMode: boolean | null = null;

export async function isBrowserEngineMode(): Promise<boolean> {
  if (cachedBrowserMode !== null) return cachedBrowserMode;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
    cachedBrowserMode = true;
    return true;
  }
  try {
    const res = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    const ctype = res.headers.get('content-type') || '';
    cachedBrowserMode = !(res.ok && ctype.includes('application/json'));
  } catch {
    cachedBrowserMode = true;
  }
  return cachedBrowserMode;
}

export async function apiGet<T = any>(path: string): Promise<T> {
  if (await isBrowserEngineMode()) {
    return handleBrowserApi('GET', path) as Promise<T>;
  }
  const res = await fetch(path);
  if (!res.ok) throw new Error(`GET ${path} failed (${res.status})`);
  return res.json() as Promise<T>;
}

export async function apiPost<T = any>(path: string, body: Record<string, any> = {}): Promise<T> {
  if (await isBrowserEngineMode()) {
    return handleBrowserApi('POST', path, body) as Promise<T>;
  }
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed (${res.status})`);
  return res.json() as Promise<T>;
}

export function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
