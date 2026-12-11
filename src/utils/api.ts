import { CopyVariant } from '../types/banner';

const PASSCODE_STORAGE_KEY = 'thai_banner_studio_passcode';

export function getSavedPasscode(): string {
  return localStorage.getItem(PASSCODE_STORAGE_KEY) || '';
}

export function savePasscode(passcode: string): void {
  localStorage.setItem(PASSCODE_STORAGE_KEY, passcode);
}

export function clearPasscode(): void {
  localStorage.removeItem(PASSCODE_STORAGE_KEY);
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const passcode = getSavedPasscode();
  const headers = new Headers(options?.headers);
  if (!headers.has('Content-Type') && options?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (passcode) {
    headers.set('X-App-Passcode', passcode);
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function checkAuthStatus(): Promise<{
  required: boolean;
  geminiConfigured: boolean;
}> {
  return apiFetch('/api/auth/verify');
}

export async function verifyPasscode(
  passcode: string,
): Promise<{ ok: boolean }> {
  return apiFetch('/api/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
}

export async function generateBannerCopies(payload: {
  productName: string;
  promotion: string;
  targetAudience?: string;
  brandTone?: string;
  bannerSizeLabel?: string;
}): Promise<{ variants: CopyVariant[] }> {
  return apiFetch('/api/gemini/copy', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function generateBackgroundImage(payload: {
  prompt: string;
  aspectRatio: string;
  provider?: 'cloudflare' | 'gemini';
}): Promise<{ dataUrl: string; mimeType: string; provider?: string }> {
  return apiFetch('/api/gemini/image', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
