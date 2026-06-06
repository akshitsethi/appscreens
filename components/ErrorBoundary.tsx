'use client';

import { Component, ReactNode } from 'react';
import { exportProjectFile, loadFromLocalStorage } from '@/lib/persist/projectIO';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

// Catches render/runtime crashes in the editor so a single Konva or render
// error doesn't blank the whole app. The fallback offers a reload plus a
// one-click backup download of the last autosaved project, so a crash never
// strands the user's work.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: unknown) {
    console.error('Editor crashed:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    let saved = null;
    try {
      saved = loadFromLocalStorage();
    } catch {
      /* ignore */
    }

    return (
      <div className="h-screen w-screen grid place-items-center bg-app text-fg p-6">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-lg font-semibold">Something went wrong</h1>
          <p className="text-sm text-muted">
            The editor hit an unexpected error. You can download your last autosaved project as a
            backup before reloading.
          </p>
          <div className="flex items-center justify-center gap-2">
            {saved && (
              <button
                onClick={() => exportProjectFile(saved)}
                className="px-4 py-2 rounded-lg bg-panel2 hover:brightness-110 text-sm font-medium transition"
              >
                Download backup
              </button>
            )}
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold transition"
            >
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
