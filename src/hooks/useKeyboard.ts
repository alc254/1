import { useEffect } from 'react';

export interface KeyboardBindings {
  'send'?: () => void;
  'stop'?: () => void;
  'continue'?: () => void;
  'swipeLeft'?: () => void;
  'swipeRight'?: () => void;
  'regenerate'?: () => void;
  'settings'?: () => void;
  'characters'?: () => void;
  'escape'?: () => void;
}

export function useKeyboard(bindings: KeyboardBindings) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger when typing in inputs (except for Enter without Shift)
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      // Ctrl+Enter = Send (always, even in inputs)
      if (e.key === 'Enter' && e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        bindings.send?.();
        return;
      }

      // Escape = close modals / stop
      if (e.key === 'Escape') {
        if (bindings.escape) {
          e.preventDefault();
          bindings.escape();
        }
        return;
      }

      // Don't trigger other shortcuts when typing in inputs
      if (isInput) return;

      // Ctrl+Shift+C = Continue
      if (e.key === 'c' && e.ctrlKey && e.shiftKey) {
        e.preventDefault();
        bindings.continue?.();
        return;
      }

      // Ctrl+Left/Right = Swipe
      if (e.key === 'ArrowLeft' && e.ctrlKey) {
        e.preventDefault();
        bindings.swipeLeft?.();
        return;
      }
      if (e.key === 'ArrowRight' && e.ctrlKey) {
        e.preventDefault();
        bindings.swipeRight?.();
        return;
      }

      // Ctrl+R = Regenerate
      if (e.key === 'r' && e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        bindings.regenerate?.();
        return;
      }

      // Ctrl+, = Settings
      if (e.key === ',' && e.ctrlKey) {
        e.preventDefault();
        bindings.settings?.();
        return;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [bindings]);
}
