import React from 'react';
import { getTranslations, resolveInitialLanguage } from '../utils/i18n';
import { reportClientError } from '../utils/clientErrorReporter';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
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
              {t.errorBoundaryTitle}
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {t.errorBoundaryMessage}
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
