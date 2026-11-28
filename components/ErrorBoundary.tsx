'use client';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F7F5] text-[#141517] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#E2E2DE] p-8">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#141517]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#52565E]">
              DFC Gym encountered an error loading your member data. Reload the page to restore your session.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                if (typeof window !== 'undefined') {
                  window.location.reload();
                }
              }}
              className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium bg-[#141517] text-white hover:bg-[#26282C] transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
