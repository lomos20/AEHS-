import React from 'react';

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

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F0F2F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#CED0D4] rounded-xl p-8 text-center space-y-4 shadow-sm">
            <h1 className="text-lg font-bold text-[#050505]">
              Interruption momentanée
            </h1>
            <p className="text-sm text-[#65676B] leading-relaxed">
              Une erreur s’est produite lors du chargement ou de la sauvegarde de votre session. Rechargez la page pour reprendre votre parcours.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Recharger l’application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
