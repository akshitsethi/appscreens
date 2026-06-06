import { useEffect } from 'react';

// Calls `onClose` when Escape is pressed while `enabled`. Shared by the editor's
// modals/overlays so they're dismissible from the keyboard.
export function useEscapeKey(enabled: boolean, onClose: () => void) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, onClose]);
}
