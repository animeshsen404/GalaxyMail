import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function formatReadableError(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as {
      error?: string;
      operationType?: string;
      path?: string | null;
    };
    if (parsed && parsed.error) {
      return `Database operation (${parsed.operationType || 'read'} on ${parsed.path || 'workspace'}) reported: ${parsed.error}`;
    }
  } catch {
    // Not serialized FirestoreErrorInfo
  }
  return raw || 'An unexpected application error occurred.';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatReadableError(error.message),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFFBEF] px-4 py-12 text-[#181C2E] dark:bg-[#161928] dark:text-[#F7F3E9]">
        <div className="w-full max-w-lg rounded-md border border-[#E2DAC3] bg-white p-8 dark:border-[#2F3550] dark:bg-[#1D2134]">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-[#D4C84A]/50 bg-[#FFFBEF] text-[#736A0E] dark:bg-[#161928] dark:text-[#D4C84A]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-semibold">
            Workspace Error
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A4D5A] dark:text-[#C5C8D8]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="gm-btn mt-6 inline-flex items-center gap-2 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928] dark:hover:bg-[#C9BE36]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reload Workspace</span>
          </button>
        </div>
      </div>
    );
  }
}
