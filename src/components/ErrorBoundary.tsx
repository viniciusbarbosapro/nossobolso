import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Ocorreu um erro inesperado ao carregar os dados.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        message = String(parsed.error);
      }
    } catch {
      if (error.message) message = error.message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('NossoBolso ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#F5F6F8] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#DFE3E8] rounded-2xl p-8 text-center">
            <h1 className="text-[1.5rem] font-semibold text-[#0F1722]">
              Algo saiu do esperado
            </h1>
            <p className="mt-3 text-[0.9375rem] text-[#4C5663] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#0E5A4C] px-5 py-2.5 text-[0.875rem] font-semibold text-white hover:bg-[#0B473C] transition-colors cursor-pointer"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
