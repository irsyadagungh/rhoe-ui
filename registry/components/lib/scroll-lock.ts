"use client";

import { useEffect } from "react";

interface ScrollLockState {
  count: number;
  previousOverflow: string;
  previousPaddingRight: string;
  previousOverscrollBehavior: string;
}

const SCROLL_LOCK_KEY = Symbol.for("rhoe.scrollLock");

function getScrollLockState(): ScrollLockState {
  const store = globalThis as unknown as Record<symbol, ScrollLockState | undefined>;
  if (!store[SCROLL_LOCK_KEY]) {
    store[SCROLL_LOCK_KEY] = {
      count: 0,
      previousOverflow: "",
      previousPaddingRight: "",
      previousOverscrollBehavior: "",
    };
  }
  return store[SCROLL_LOCK_KEY];
}

/**
 * Prevents page scrolling while modal surfaces or drawers are open, compensating
 * for the disappearing scrollbar and reference-counting nested locks.
 */
export function acquireScrollLock(): () => void {
  if (typeof document === "undefined") return () => undefined;

  const state = getScrollLockState();
  const { body, documentElement } = document;

  if (state.count === 0) {
    state.previousOverflow = body.style.overflow;
    state.previousPaddingRight = body.style.paddingRight;
    state.previousOverscrollBehavior = body.style.overscrollBehavior;

    const scrollbarWidth = Math.max(0, window.innerWidth - documentElement.clientWidth);
    if (scrollbarWidth > 0) {
      const currentPadding = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }

    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "contain";
  }

  state.count += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    state.count = Math.max(0, state.count - 1);
    if (state.count > 0) return;

    body.style.overflow = state.previousOverflow;
    body.style.paddingRight = state.previousPaddingRight;
    body.style.overscrollBehavior = state.previousOverscrollBehavior;
  };
}

/** React hook that acquires a reference-counted scroll lock while `locked` is true. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    return acquireScrollLock();
  }, [locked]);
}
