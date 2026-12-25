import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

let initialized = false;

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

/**
 * Initialise les intégrations natives Android (Capacitor) sans impact sur le navigateur web :
 * - Redirection automatique des appels `/api/*` vers `VITE_API_BASE_URL` lorsque l'APK embarque `dist/`.
 * - Couleur de la barre d'état Android.
 * - Gestion du bouton retour matériel Android.
 */
export function initNativeAndroid(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (!Capacitor.isNativePlatform()) {
    return;
  }

  const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (rawApiBase) {
    const apiBase = rawApiBase.replace(/\/+$/, '');
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      if (typeof input === 'string' && input.startsWith('/api/')) {
        return nativeFetch(`${apiBase}${input}`, init);
      }
      if (input instanceof URL && input.pathname.startsWith('/api/') && input.origin === window.location.origin) {
        return nativeFetch(`${apiBase}${input.pathname}${input.search}`, init);
      }
      if (typeof Request !== 'undefined' && input instanceof Request) {
        try {
          const parsed = new URL(input.url);
          if (parsed.pathname.startsWith('/api/') && parsed.origin === window.location.origin) {
            return nativeFetch(new Request(`${apiBase}${parsed.pathname}${parsed.search}`, input), init);
          }
        } catch {
          // Ignore invalid Request URLs and fall through to native fetch
        }
      }
      return nativeFetch(input, init);
    };
  }

  if (isNativeAndroid()) {
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#0F4C81' }).catch(() => {});
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});

    CapApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack && window.history.length > 1) {
        window.history.back();
      } else {
        CapApp.exitApp().catch(() => {});
      }
    }).catch(() => {});
  }
}
