import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ZoomIn, ChevronRight, AlertCircle, Loader2, ExternalLink } from 'lucide-react';

interface GoogleBooksViewerInstance {
  load: (
    identifier: string | string[],
    notFoundCallback?: () => void,
    successCallback?: () => void
  ) => void;
  nextPage?: () => void;
  zoomIn?: () => void;
}

interface GoogleBooksNamespace {
  books?: {
    load: (opts?: { language?: string }) => void;
    setOnLoadCallback: (cb: () => void) => void;
    DefaultViewer: new (el: HTMLElement) => GoogleBooksViewerInstance;
  };
}

declare global {
  interface Window {
    google?: GoogleBooksNamespace;
    __aehsGoogleBooksPromise?: Promise<boolean>;
  }
}

function loadGoogleBooksScript(language: string): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.books?.DefaultViewer) return Promise.resolve(true);
  if (window.__aehsGoogleBooksPromise) return window.__aehsGoogleBooksPromise;

  window.__aehsGoogleBooksPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-aehs-google-books="1"]'
    );
    const onScriptReady = () => {
      try {
        if (!window.google?.books) {
          resolve(false);
          return;
        }
        window.google.books.load({ language });
        window.google.books.setOnLoadCallback(() => resolve(true));
      } catch {
        resolve(false);
      }
    };

    if (existing) {
      if (window.google?.books?.DefaultViewer) {
        resolve(true);
      } else {
        existing.addEventListener('load', onScriptReady, { once: true });
        existing.addEventListener('error', () => resolve(false), { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://www.google.com/books/jsapi.js';
    script.async = true;
    script.dataset.aehsGoogleBooks = '1';
    script.addEventListener('load', onScriptReady, { once: true });
    script.addEventListener('error', () => resolve(false), { once: true });
    document.head.appendChild(script);
  });

  return window.__aehsGoogleBooksPromise;
}

function sanitizeBookIdentifier(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9:_-]/g, '');
  if (!cleaned) return '';
  const upper = cleaned.toUpperCase();
  if (upper.startsWith('ISBN:') || upper.startsWith('OCLC:') || upper.startsWith('LCCN:')) {
    return cleaned;
  }
  const digitsOnly = cleaned.replace(/-/g, '');
  if (/^\d{10}(\d{3})?$/.test(digitsOnly)) {
    return `ISBN:${digitsOnly}`;
  }
  return cleaned;
}

interface GoogleBookViewerProps {
  identifier?: string;
  identifiers?: string | string[];
  language?: string;
  height?: number;
  title?: string;
}

export const GoogleBookViewer: React.FC<GoogleBookViewerProps> = ({
  identifier,
  identifiers,
  language = 'fr',
  height = 420,
  title,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<GoogleBooksViewerInstance | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  const safeIds = useMemo(() => {
    const rawList = identifiers !== undefined
      ? Array.isArray(identifiers)
        ? identifiers
        : [identifiers]
      : identifier
      ? [identifier]
      : [];
    return rawList.map(sanitizeBookIdentifier).filter(Boolean);
  }, [identifier, identifiers]);

  const safeIdsKey = safeIds.join('|');
  const primaryId = safeIds[0] || '';
  const externalSearchUrl = primaryId
    ? `https://books.google.com/books?vid=${encodeURIComponent(primaryId)}`
    : '';

  useEffect(() => {
    let cancelled = false;
    if (safeIds.length === 0) {
      setStatus('unavailable');
      return;
    }

    setStatus('loading');
    loadGoogleBooksScript(language).then((ok) => {
      if (cancelled || !ok || !canvasRef.current || !window.google?.books?.DefaultViewer) {
        if (!cancelled) setStatus('unavailable');
        return;
      }
      try {
        // Clear container safely via DOM API instead of innerHTML
        canvasRef.current.replaceChildren();
        const viewer = new window.google.books.DefaultViewer(canvasRef.current);
        viewerRef.current = viewer;
        viewer.load(
          safeIds.length === 1 ? safeIds[0] : safeIds,
          () => {
            if (!cancelled) setStatus('unavailable');
          },
          () => {
            if (!cancelled) setStatus('ready');
          }
        );
      } catch {
        if (!cancelled) setStatus('unavailable');
      }
    });

    return () => {
      cancelled = true;
      viewerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeIdsKey, language]);

  return (
    <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] overflow-hidden shadow-xs">
      <div className="px-4 py-3 border-b border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2 bg-[#EFF3F8] dark:bg-[#182235]">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {title || `Aperçu Google Books · ${primaryId || 'Aucun identifiant'}`}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {status === 'ready' && (
            <>
              <button
                type="button"
                onClick={() => viewerRef.current?.zoomIn?.()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Zoom +</span>
              </button>
              <button
                type="button"
                onClick={() => viewerRef.current?.nextPage?.()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-[11px] font-semibold cursor-pointer"
              >
                <span>Page suivante</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {externalSearchUrl && (
            <a
              href={externalSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]"
            >
              <span>Ouvrir</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      <div className="relative min-h-[380px] bg-[#F8FAFC] dark:bg-[#0B111B]">
        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8] z-10 bg-[#F8FAFC]/90 dark:bg-[#0B111B]/90">
            <Loader2 className="w-6 h-6 animate-spin text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>Chargement de la liseuse Google Books...</span>
          </div>
        )}
        {status === 'unavailable' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[#475569] dark:text-[#94A3B8] z-10 bg-[#F8FAFC] dark:bg-[#0B111B]">
            <AlertCircle className="w-6 h-6 text-amber-500" />
            <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Aperçu intégré non disponible pour cet identifiant
            </p>
            <p className="max-w-md">
              Certains éditeurs restreignent l’aperçu intégré par région ou droits d’auteur. Essayez un autre ISBN/OCLC (ex. <span className="font-mono">ISBN:0738531367</span>) ou ouvrez la fiche sur Google Books.
            </p>
          </div>
        )}
        <div ref={canvasRef} style={{ height }} className="w-full" />
      </div>
    </div>
  );
};
