import React from 'react';

const RELOAD_STORAGE_KEY = 'aehs_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 30_000;

export function isChunkLoadError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : String(error || '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('error loading dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('loading chunk') ||
    lower.includes('chunkloaderror') ||
    lower.includes('unable to preload css')
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function trySingleAutoReload(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_STORAGE_KEY);
    const prev = raw ? Number(raw) : 0;
    if (Number.isFinite(prev) && Date.now() - prev < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

const CHUNK_TIMEOUT_MS = 12_000;

function withChunkTimeout<T>(promise: Promise<T>, timeoutMs = CHUNK_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`ChunkLoadError: timeout after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * Wraps dynamic imports so transient network / Vite dev-server / Cloud Run glitches
 * automatically retry before failing.
 *
 * IMPORTANT (React 19): The React.lazy instance MUST live outside render/useMemo!
 * Creating React.lazy inside useMemo causes an infinite Suspense loop in React 19
 * because hooks from an uncommitted suspended render are discarded on retry,
 * creating a brand-new pending lazy component every time the previous promise resolves.
 * We only replace `currentLazy` inside the terminal error path so ErrorBoundary retries
 * trigger a fresh attempt without ever looping on success.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.FC<React.ComponentProps<T>> {
  const createLazyInstance = () =>
    React.lazy(async () => {
      const delays = [0, 350, 900];
      let lastError: unknown;
      for (let i = 0; i < delays.length; i += 1) {
        if (delays[i] > 0) {
          await wait(delays[i]);
        }
        try {
          return await withChunkTimeout(factory());
        } catch (err) {
          lastError = err;
          if (!isChunkLoadError(err) && i >= 1) {
            break;
          }
        }
      }
      if (isChunkLoadError(lastError) && trySingleAutoReload()) {
        await wait(1500);
      }
      // Reset so a subsequent retry triggered by ErrorBoundary gets a fresh lazy instance
      currentLazy = createLazyInstance();
      throw lastError;
    });

  let currentLazy = createLazyInstance();

  const LazyRetryWrapper: React.FC<React.ComponentProps<T>> = (props) => {
    const LazyComponent = currentLazy as unknown as React.ComponentType<React.ComponentProps<T>>;
    return <LazyComponent {...props} />;
  };

  return LazyRetryWrapper;
}
