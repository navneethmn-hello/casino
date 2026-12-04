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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen ah-app-bg flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl ah-card border p-6">
            <h1 className="font-display text-xl font-bold ah-text-strong">
              Afterhours hit a snag
            </h1>
            <p className="mt-2 text-sm ah-text-muted">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex h-11 items-center justify-center rounded-lg ah-btn-primary px-4 text-sm font-semibold cursor-pointer"
            >
              Reload Casino
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
