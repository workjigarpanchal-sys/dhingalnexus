import DOMPurify from 'dompurify';
import type { CookieConsentState } from '../types.ts';

// Keep CSRF & optional embedded-frame session token strictly in React/JS memory — never in localStorage or sessionStorage
let inMemoryCsrfToken: string | null = null;
let inMemorySessionToken: string | null = null;
let ephemeralSessionId: string | null = null;

export function setInMemoryCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

export function getInMemoryCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export function setInMemorySessionToken(token: string | null): void {
  inMemorySessionToken = token;
}

export function getInMemorySessionToken(): string | null {
  return inMemorySessionToken;
}

function getOrCreateAnalyticsSessionId(): string {
  if (ephemeralSessionId) return ephemeralSessionId;
  const randomBytes = new Uint8Array(8);
  window.crypto.getRandomValues(randomBytes);
  ephemeralSessionId =
    'dn_' +
    Array.from(randomBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  return ephemeralSessionId;
}

export function getCookieConsent(): CookieConsentState {
  try {
    const raw = window.localStorage.getItem('dn_cookie_consent');
    if (raw === 'analytics' || raw === 'essential') {
      return raw;
    }
  } catch {
    // Ignore storage access restriction
  }
  return 'undecided';
}

export function saveCookieConsent(choice: 'analytics' | 'essential'): void {
  try {
    window.localStorage.setItem('dn_cookie_consent', choice);
  } catch {
    // Ignore storage access restriction
  }
}

export function sanitizeHtmlClient(dirtyHtml: string): string {
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'p',
      'br',
      'hr',
      'ul',
      'ol',
      'li',
      'strong',
      'b',
      'em',
      'i',
      'blockquote',
      'code',
      'pre',
      'a',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ],
    ALLOWED_ATTR: ['href', 'title', 'target', 'rel'],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/)/i,
  });
}

export function safeExternalHref(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { skipCsrf?: boolean } = {}
): Promise<{ ok: boolean; status: number; data: T | null; error: string | null }> {
  const method = (options.method || 'GET').toUpperCase();
  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');
  headers.set('X-Frame-Context', isEmbedded ? 'embedded' : 'top');

  if (inMemorySessionToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemorySessionToken}`);
  }

  if (!options.skipCsrf && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && inMemoryCsrfToken) {
    headers.set('X-CSRF-Token', inMemoryCsrfToken);
  }

  try {
    const response = await fetch(path, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });

    const contentType = response.headers.get('content-type') || '';
    let payload: unknown = null;
    if (contentType.includes('application/json')) {
      payload = await response.json();
    }

    if (!response.ok) {
      const errMsg =
        payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string'
          ? (payload as { error: string }).error
          : `Request failed (${response.status}).`;
      return { ok: false, status: response.status, data: null, error: errMsg };
    }

    return { ok: true, status: response.status, data: payload as T, error: null };
  } catch {
    return { ok: false, status: 0, data: null, error: 'Network connection failed. Please retry.' };
  }
}

export async function trackPageView(params: {
  path: string;
  pageTitle: string;
  eventType: 'pageview' | 'career_view' | 'service_view' | 'blog_view';
  consent: CookieConsentState;
}): Promise<void> {
  // Privacy-first: do not transmit visitor telemetry unless analytics consent is explicitly granted
  if (params.consent !== 'analytics') {
    return;
  }

  try {
    await fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        sessionId: getOrCreateAnalyticsSessionId(),
        path: params.path,
        pageTitle: params.pageTitle,
        referrer: document.referrer || 'Direct',
        eventType: params.eventType,
        consentGranted: true,
      }),
    });
  } catch {
    // Non-blocking analytics
  }
}

export function evaluatePasswordStrength(password: string): {
  score: number;
  checks: Array<{ label: string; passed: boolean }>;
} {
  const checks = [
    { label: 'At least 12 characters', passed: password.length >= 12 },
    { label: 'Uppercase letter (A-Z)', passed: /[A-Z]/.test(password) },
    { label: 'Lowercase letter (a-z)', passed: /[a-z]/.test(password) },
    { label: 'Number (0-9)', passed: /[0-9]/.test(password) },
    { label: 'Special symbol (!@#$...)', passed: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.passed).length;
  return { score, checks };
}
