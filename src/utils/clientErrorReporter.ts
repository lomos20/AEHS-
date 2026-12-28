const BUILD_VERSION =
  (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_APP_VERSION) ||
  'aehs-web-2026.12';

const RECENT_ERROR_FINGERPRINTS = new Map<string, number>();
let windowErrorCount = 0;
let windowResetAt = 0;
let handlersInstalled = false;

export function sanitizeClientErrorText(raw: string, maxLen = 280): string {
  return String(raw || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b(?:\+?\d[\d\s\-().]{6,}\d)\b/g, '[tel]')
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [token]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeClientErrorRoute(rawRoute?: string): string {
  const path = String(rawRoute || (typeof window !== 'undefined' ? window.location.pathname : '/'))
    .split('?')[0]
    .split('#')[0]
    .trim();
  return (path || '/').slice(0, 120);
}

function shouldIgnoreNoise(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('resizeobserver loop') ||
    lower.includes('vite') && lower.includes('websocket') ||
    lower.includes('script error.')
  );
}

export async function reportClientError(params: {
  message: string;
  stack?: string;
  route?: string;
  source?: 'error_boundary' | 'window_error' | 'unhandled_rejection';
}): Promise<void> {
  if (typeof fetch === 'undefined') return;
  const cleanMessage = sanitizeClientErrorText(params.message, 320);
  if (!cleanMessage || shouldIgnoreNoise(cleanMessage)) return;

  const now = Date.now();
  if (now > windowResetAt) {
    windowResetAt = now + 60_000;
    windowErrorCount = 0;
  }
  if (windowErrorCount >= 5) return;

  const fingerprint = `${cleanMessage.slice(0, 90)}::${sanitizeClientErrorRoute(params.route)}`;
  const prevTs = RECENT_ERROR_FINGERPRINTS.get(fingerprint) || 0;
  if (now - prevTs < 15_000) return;
  RECENT_ERROR_FINGERPRINTS.set(fingerprint, now);
  windowErrorCount += 1;

  try {
    await fetch('/api/client-errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        message: cleanMessage,
        stack: params.stack ? sanitizeClientErrorText(params.stack, 700) : undefined,
        route: sanitizeClientErrorRoute(params.route),
        buildVersion: BUILD_VERSION,
        source: params.source || 'error_boundary',
      }),
    });
  } catch {
    // Silent failure when offline or rate-limited
  }
}

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined' || handlersInstalled) return;
  handlersInstalled = true;

  window.addEventListener('error', (event) => {
    void reportClientError({
      message: event.message || event.error?.message || 'Window error',
      stack: event.error?.stack,
      route: window.location.pathname,
      source: 'window_error',
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg =
      typeof reason === 'string'
        ? reason
        : reason instanceof Error
        ? reason.message
        : 'Unhandled promise rejection';
    const stack = reason instanceof Error ? reason.stack : undefined;
    void reportClientError({
      message: msg,
      stack,
      route: window.location.pathname,
      source: 'unhandled_rejection',
    });
  });
}
