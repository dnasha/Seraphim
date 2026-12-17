'use client';

import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import { COMPACT_LAYOUT_QUERY } from '@/hooks/useCompactLayout';

/** The one map panel that may be open at a time. */
export type MapPanel = 'settings' | 'draw' | 'overlays' | null;

/** Mirrors COMPACT_LAYOUT_QUERY for code that only has the viewport size. */
export function isCompactViewport(width: number, height: number): boolean {
  return width < 768 || (width < 1024 && height <= 500);
}

function subscribeCompact(onChange: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(COMPACT_LAYOUT_QUERY);
  query.addEventListener?.('change', onChange);
  return () => query.removeEventListener?.('change', onChange);
}

function readCompact() {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') return window.matchMedia(COMPACT_LAYOUT_QUERY).matches;
  return isCompactViewport(window.innerWidth, window.innerHeight);
}

/** Compact (phone / short landscape) layout, safe where matchMedia is missing. */
export function useCompactViewport(): boolean {
  return useSyncExternalStore(subscribeCompact, readCompact, () => false);
}

interface DismissOptions {
  /** Close on a pointerdown outside every ref. Defaults to true. */
  outside?: boolean;
  /**
   * Where Escape counts: anywhere in the document, or only while focus is
   * inside the panel (used by the draw tools, whose map gestures use Escape).
   */
  escape?: 'document' | 'inside';
  /** Element to focus after an Escape dismissal (usually the trigger). */
  returnFocus?: RefObject<HTMLElement | null>;
}

/** Events inside another dialog (e.g. an upgrade prompt opened from a panel) never dismiss it. */
function isInsideDialog(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('dialog, [role="dialog"], [role="alertdialog"]'));
}

/**
 * Closes a popover panel on Escape and on a pointerdown outside it.
 * Pass every element that belongs to the panel, including its trigger, so
 * the trigger's own click can toggle it closed.
 */
export function useDismiss(
  active: boolean,
  refs: ReadonlyArray<RefObject<HTMLElement | null>>,
  onDismiss: () => void,
  { outside = true, escape = 'document', returnFocus }: DismissOptions = {},
) {
  const onDismissRef = useRef(onDismiss);
  const refsRef = useRef(refs);
  const returnFocusRef = useRef(returnFocus);
  useEffect(() => {
    onDismissRef.current = onDismiss;
    refsRef.current = refs;
    returnFocusRef.current = returnFocus;
  });

  useEffect(() => {
    if (!active) return;
    const contains = (target: EventTarget | null) =>
      target instanceof Node && refsRef.current.some((ref) => ref.current?.contains(target));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || isInsideDialog(event.target)) return;
      const focusWasInside = contains(document.activeElement);
      if (escape === 'inside' && !focusWasInside) return;
      onDismissRef.current();
      if (focusWasInside) returnFocusRef.current?.current?.focus();
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (contains(event.target) || isInsideDialog(event.target)) return;
      onDismissRef.current();
    };

    document.addEventListener('keydown', handleKeyDown);
    if (outside) document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [active, outside, escape]);
}
