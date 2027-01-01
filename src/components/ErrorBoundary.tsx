import React from 'react';
import { getTranslations, resolveInitialLanguage } from '../utils/i18n';
import { reportClientError } from '../utils/clientErrorReporter';
import { isChunkLoadError } from '../utils/lazyWithRetry';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isChunkError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    void reportClientError({
      message: error?.message || 'React ErrorBoundary catch',
      stack: info?.componentStack || error?.stack,
      route: typeof window !== 'undefined' ? window.location.pathname : '/',
      source: 'error_boundary',
    });
  }

  render() {
    if (this.state.hasError) {
      const t = getTranslations(resolveInitialLanguage());
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B111B] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-8 text-center space-y-4 shadow-sm">
            <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {this.state.isChunkError ? 'Connexion ou module interrompu' : t.errorBoundaryTitle}
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {this.state.isChunkError
                ? 'Le chargement de ce module a été interrompu (réseau instable ou mise à jour du serveur). Rechargez la page pour reprendre sans perte de progression.'
                : t.errorBoundaryMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg cursor-pointer"
            >
              {t.errorBoundaryReload}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface SectionErrorBoundaryProps {
  sectionLabel?: string;
  onReset?: () => void;
  children: React.ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
  retryKey: number;
}

export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isChunkError: false, retryKey: 0 };
  }

  static getDerivedStateFromError(error: Error): Partial<SectionErrorBoundaryState> {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    void reportClientError({
      message: error?.message || 'SectionErrorBoundary catch',
      stack: info?.componentStack || error?.stack,
      route: typeof window !== 'undefined' ? window.location.pathname : '/',
      source: 'error_boundary',
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-6 text-center space-y-3 shadow-xs"
        >
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {this.props.sectionLabel
              ? `Chargement interrompu — ${this.props.sectionLabel}`
              : 'Chargement du module interrompu'}
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
            {this.state.isChunkError
              ? 'Le téléchargement du module a échoué suite à une coupure réseau ou une actualisation serveur. Vos données sont en sécurité.'
              : 'Une erreur locale est survenue dans cette vue. Vous pouvez relancer le module immédiatement.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                this.setState((prev) => ({
                  hasError: false,
                  isChunkError: false,
                  retryKey: prev.retryKey + 1,
                }))
              }
              className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer"
            >
              Réessayer le module
            </button>
            {this.props.onReset && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, isChunkError: false });
                  this.props.onReset?.();
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Continuer vers l’accueil
              </button>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
            >
              Actualiser la page
            </button>
          </div>
        </div>
      );
    }

    return <React.Fragment key={this.state.retryKey}>{this.props.children}</React.Fragment>;
  }
}
