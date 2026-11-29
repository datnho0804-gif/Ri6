import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface OverlayEntry {
  token: symbol;
  getContainer: () => HTMLElement | null;
}

const activeOverlayStack: OverlayEntry[] = [];
let savedBodyOverflow: string | null = null;

function isElementFocusable(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') {
    return false;
  }
  if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isElementFocusable);
}

/**
 * Keeps `#root` and any lower stacked overlays `inert` while a portaled overlay is active,
 * leaving sibling portaled live regions (Snackbar) accessible to assistive tech.
 */
function syncOverlayInertState(): void {
  const rootEl = document.getElementById('root');
  const hasOverlay = activeOverlayStack.length > 0;

  if (rootEl) {
    if (hasOverlay) {
      rootEl.setAttribute('inert', '');
      rootEl.setAttribute('aria-hidden', 'true');
    } else {
      rootEl.removeAttribute('inert');
      rootEl.removeAttribute('aria-hidden');
    }
  }

  for (let i = 0; i < activeOverlayStack.length; i += 1) {
    const container = activeOverlayStack[i].getContainer();
    if (!container) continue;
    const isTop = i === activeOverlayStack.length - 1;
    if (isTop) {
      container.removeAttribute('inert');
      container.removeAttribute('aria-hidden');
    } else {
      container.setAttribute('inert', '');
      container.setAttribute('aria-hidden', 'true');
    }
  }
}

/**
 * Shared accessible focus trap + Escape key + inert background + nested-safe scroll lock.
 */
export function useFocusTrap(
  open: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
  onEscape: () => void,
) {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!open) return;

    const entry: OverlayEntry = {
      token: Symbol('overlay'),
      getContainer: () => containerRef.current,
    };
    const wasEmpty = activeOverlayStack.length === 0;
    activeOverlayStack.push(entry);

    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (wasEmpty) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    syncOverlayInertState();

    const focusFirst = () => {
      const container = containerRef.current;
      if (!container) return;
      syncOverlayInertState();
      const focusables = getVisibleFocusables(container);
      const target = focusables[0] ?? container;
      target.focus();
    };

    const timer = window.setTimeout(focusFirst, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      const top = activeOverlayStack[activeOverlayStack.length - 1];
      if (!top || top.token !== entry.token) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onEscapeRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const container = containerRef.current;
      if (!container) return;
      const focusables = getVisibleFocusables(container);
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || !container.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !container.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      const idx = activeOverlayStack.findIndex((e) => e.token === entry.token);
      if (idx !== -1) {
        activeOverlayStack.splice(idx, 1);
      }
      syncOverlayInertState();
      if (activeOverlayStack.length === 0 && savedBodyOverflow !== null) {
        document.body.style.overflow = savedBodyOverflow;
        savedBodyOverflow = null;
      }
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open, containerRef]);
}
