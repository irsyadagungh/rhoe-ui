"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useMotionSnapshot } from "./motion-tokens";
import { useScrollLock } from "./scroll-lock";
import "../foundation.css";

export interface MorphOverlayRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MorphOverlayProps {
  trigger?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  blocking?: boolean;
  requestedWidth?: number;
  requestedHeight?: number | "auto";
  maxHeight?: number;
  defaultWidth: number;
  defaultHeight: number;
  contentOpenDelay?: number;
  followTriggerOnClose?: boolean;
  hideTriggerGhost?: boolean;
  suspendFocusTrap?: boolean;
  zIndexBackdropClass: string;
  zIndexPanelClass: string;
  backdropLabel: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  contentClassName?: string;
  className?: string;
  children: (helpers: { close: () => void }) => ReactNode;
}

function subscribeToPortal() {
  return () => undefined;
}

function getFocusableElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(
    (element) =>
      !element.closest("[aria-hidden=true], [inert]") &&
      element.tabIndex >= 0 &&
      element.getClientRects().length > 0,
  );
}

/**
 * Shared portal overlay primitive driving Dialog and Modal with imperative
 * spatial morphing, anti-reflow inner sizing, trigger crossfade, and body scroll lock.
 */
export function MorphOverlay({
  trigger,
  open,
  defaultOpen = false,
  onOpenChange,
  onClose,
  blocking = false,
  requestedWidth,
  requestedHeight,
  maxHeight,
  defaultWidth,
  defaultHeight,
  contentOpenDelay,
  followTriggerOnClose = true,
  hideTriggerGhost = false,
  suspendFocusTrap = false,
  zIndexBackdropClass,
  zIndexPanelClass,
  backdropLabel,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  contentClassName,
  className,
  children,
}: MorphOverlayProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [triggerHidden, setTriggerHidden] = useState(defaultOpen && Boolean(trigger));
  const [hasTriggerOrigin, setHasTriggerOrigin] = useState(false);
  const [surfaceVisible, setSurfaceVisible] = useState(false);
  const [viewportVersion, setViewportVersion] = useState(0);

  const portalContainer = useSyncExternalStore(subscribeToPortal, () => document.body, () => null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const morphFromRef = useRef<MorphOverlayRect>({ left: 0, top: 0, width: 1, height: 1 });
  const lastTargetRef = useRef<MorphOverlayRect | null>(null);
  const hasOpenedRef = useRef(false);
  const prevExpandedRef = useRef(false);
  // Snapshot taken on pointerdown so a click that dismisses a nested overlay
  // (dropdown, select) does not also dismiss this overlay.
  const backdropGuardRef = useRef(false);

  const expanded = open ?? internalOpen;
  const expandedRef = useRef(expanded);

  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useLayoutEffect(() => {
    motionTokensRef.current = motionTokens;
    expandedRef.current = expanded;
  }, [expanded, motionTokens]);

  const left = useMotionValue(0);
  const top = useMotionValue(0);
  const width = useMotionValue(defaultWidth);
  const height = useMotionValue(defaultHeight);
  const panelOpacity = useMotionValue(1);
  const panelScale = useMotionValue(1);
  const panelBlur = useMotionValue(0);
  const panelFilter = useTransform(panelBlur, (value) =>
    value > 0.05 ? `blur(${value.toFixed(2)}px)` : "none",
  );

  useScrollLock(expanded || surfaceVisible);

  const setExpanded = useCallback(
    (nextOpen: boolean) => {
      if (open === undefined) setInternalOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [onOpenChange, open],
  );

  const close = useCallback(() => {
    setExpanded(false);
    onClose?.();
  }, [onClose, setExpanded]);

  const calculateTargetRect = useCallback((): MorphOverlayRect => {
    const viewport = window.visualViewport;
    const viewportWidth = viewport?.width ?? window.innerWidth;
    const viewportHeight = viewport?.height ?? window.innerHeight;
    const offsetLeft = viewport?.offsetLeft ?? 0;
    const offsetTop = viewport?.offsetTop ?? 0;
    const nextWidth = Math.min(requestedWidth ?? defaultWidth, Math.max(0, viewportWidth - 32));
    const maxViewportHeight = Math.max(0, viewportHeight - 32);
    const maxAllowedHeight =
      maxHeight !== undefined ? Math.min(maxHeight, maxViewportHeight) : maxViewportHeight;

    let desiredHeight: number;
    if (requestedHeight === "auto") {
      if (panelRef.current) {
        panelRef.current.style.setProperty("--morph-content-width", `${Math.max(0, nextWidth - 2)}px`);
      }
      const measured = contentRef.current ? Math.ceil(contentRef.current.offsetHeight) + 2 : 0;
      desiredHeight = measured > 2 ? measured : defaultHeight;
    } else {
      desiredHeight = requestedHeight ?? defaultHeight;
    }

    const nextHeight = Math.min(desiredHeight, maxAllowedHeight);
    return {
      left: offsetLeft + Math.max(16, (viewportWidth - nextWidth) / 2),
      top: offsetTop + Math.max(16, (viewportHeight - nextHeight) / 2),
      width: nextWidth,
      height: nextHeight,
    };
  }, [defaultHeight, defaultWidth, maxHeight, requestedHeight, requestedWidth]);

  const measureActiveTriggerRect = useCallback((): MorphOverlayRect | null => {
    const source = restoreFocusRef.current ?? triggerRef.current;
    if (!source) return null;
    const rect = source.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  }, []);

  const isRectInViewport = useCallback((rect: MorphOverlayRect) => {
    return (
      rect.left + rect.width > 0 &&
      rect.left < window.innerWidth &&
      rect.top + rect.height > 0 &&
      rect.top < window.innerHeight
    );
  }, []);

  const openFromTrigger = useCallback(
    (event: ReactMouseEvent<HTMLSpanElement>) => {
      const source = event.target instanceof HTMLElement
        ? event.target.closest<HTMLElement>("button, [role='button']")
        : null;
      const sourceRect = (source ?? triggerRef.current)?.getBoundingClientRect();

      if (sourceRect && sourceRect.width > 0 && sourceRect.height > 0) {
        morphFromRef.current = {
          left: sourceRect.left,
          top: sourceRect.top,
          width: sourceRect.width,
          height: sourceRect.height,
        };
        setHasTriggerOrigin(true);
      } else {
        setHasTriggerOrigin(false);
      }

      restoreFocusRef.current = source;
      setTriggerHidden(true);
      setSurfaceVisible(true);
      setExpanded(true);
    },
    [setExpanded],
  );

  // Measure programmatic and initially open overlays before mounting portal surface.
  useEffect(() => {
    if (!expanded || surfaceVisible || !portalContainer) return;
    const frame = requestAnimationFrame(() => {
      restoreFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      morphFromRef.current = calculateTargetRect();
      hasOpenedRef.current = false;
      setHasTriggerOrigin(false);
      setSurfaceVisible(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [calculateTargetRect, expanded, portalContainer, surfaceVisible]);

  // Keep open overlays centered across window resizes and mobile visualViewport changes.
  useEffect(() => {
    if (!expanded || !surfaceVisible) return;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = calculateTargetRect();
        const prev = lastTargetRef.current;
        if (
          prev &&
          Math.abs(prev.left - next.left) < 0.5 &&
          Math.abs(prev.top - next.top) < 0.5 &&
          Math.abs(prev.width - next.width) < 0.5 &&
          Math.abs(prev.height - next.height) < 0.5
        ) {
          return;
        }
        setViewportVersion((version) => version + 1);
      });
    };
    window.addEventListener("resize", schedule);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    let contentObserver: ResizeObserver | null = null;
    if (requestedHeight === "auto" && contentRef.current && typeof ResizeObserver !== "undefined") {
      contentObserver = new ResizeObserver(schedule);
      contentObserver.observe(contentRef.current);
    }
    return () => {
      if (frame) cancelAnimationFrame(frame);
      contentObserver?.disconnect();
      window.removeEventListener("resize", schedule);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
    };
  }, [calculateTargetRect, expanded, requestedHeight, surfaceVisible]);

  // Drive spatial morphing, resizing, and programmatic scale/blur transitions imperatively.
  useLayoutEffect(() => {
    void viewportVersion;
    if (!surfaceVisible) {
      hasOpenedRef.current = false;
      prevExpandedRef.current = false;
      lastTargetRef.current = null;
      return;
    }

    const panel = panelRef.current;
    const tokens = motionTokensRef.current;
    const target = calculateTargetRect();
    lastTargetRef.current = target;
    const wasExpanded = prevExpandedRef.current;
    prevExpandedRef.current = expanded;

    if (panel) {
      panel.style.setProperty("--morph-content-width", `${Math.max(0, target.width - 2)}px`);
      delete panel.dataset.settled;
    }

    let cancelled = false;
    let openAttrFrame = 0;

    const finishClose = () => {
      if (cancelled || expandedRef.current) return;
      hasOpenedRef.current = false;
      setSurfaceVisible(false);
      setTriggerHidden(false);
      requestAnimationFrame(() => {
        const focusTarget = restoreFocusRef.current;
        if (focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
      });
    };

    const finishOpen = () => {
      if (cancelled || !expandedRef.current || !panelRef.current) return;
      panelRef.current.dataset.settled = "true";
    };

    const track = (
      controls: Array<ReturnType<typeof animate>>,
      onDone: () => void,
      safetyMs?: number,
    ) => {
      let completed = false;
      const runDone = () => {
        if (cancelled || completed) return;
        completed = true;
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        onDone();
      };
      let safetyTimer: number | null =
        safetyMs !== undefined ? window.setTimeout(runDone, safetyMs) : null;
      void Promise.all(controls).then(runDone);
      return () => {
        cancelled = true;
        if (openAttrFrame) cancelAnimationFrame(openAttrFrame);
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        controls.forEach((control) => control.stop());
      };
    };

    if (expanded) {
      const firstOpen = !hasOpenedRef.current;
      hasOpenedRef.current = true;

      if (hasTriggerOrigin) {
        if (panel) {
          if (firstOpen && !reduceMotion) {
            // Paint frame 0 at the trigger radius/shadow, then flip data-open on the next frame
            // so CSS border-radius and box-shadow transitions animate smoothly on open.
            delete panel.dataset.open;
            openAttrFrame = requestAnimationFrame(() => {
              openAttrFrame = 0;
              if (!cancelled && expandedRef.current && panelRef.current) {
                panelRef.current.dataset.open = "true";
              }
            });
          } else {
            panel.dataset.open = "true";
          }
        }

        if (firstOpen) {
          const from = morphFromRef.current;
          left.jump(from.left);
          top.jump(from.top);
          width.jump(from.width);
          height.jump(from.height);
          panelOpacity.jump(1);
          panelScale.jump(1);
          panelBlur.jump(0);
        }

        const transition = reduceMotion
          ? { duration: 0 }
          : wasExpanded && !firstOpen
            ? tokens.spring.smooth
            : tokens.spring.morph;

        return track(
          [
            animate(left, target.left, transition),
            animate(top, target.top, transition),
            animate(width, target.width, transition),
            animate(height, target.height, transition),
          ],
          finishOpen,
        );
      }

      if (panel) panel.dataset.open = "true";

      left.jump(target.left);
      top.jump(target.top);
      width.jump(target.width);
      height.jump(target.height);

      if (reduceMotion) {
        panelOpacity.jump(1);
        panelScale.jump(1);
        panelBlur.jump(0);
        finishOpen();
        return;
      }

      if (firstOpen) {
        panelOpacity.jump(0);
        panelScale.jump(0.94);
        panelBlur.jump(tokens.blur.subtle);
      }

      const fadeTransition = { duration: tokens.duration.standard, ease: tokens.ease.enter };
      return track(
        [
          animate(panelOpacity, 1, fadeTransition),
          animate(panelScale, 1, tokens.spring.morph),
          animate(panelBlur, 0, fadeTransition),
        ],
        finishOpen,
      );
    }

    if (panel) delete panel.dataset.open;

    // Critically damped springs (bounce: 0) take ~1.9x visualDuration to reach physical rest,
    // so keep the unmount safety timer safely above real settle time.
    const closeSafetyMs = reduceMotion
      ? undefined
      : Math.max(600, Math.round((tokens.spring.smooth.visualDuration ?? 0.4) * 2200) + 200);

    if (hasTriggerOrigin) {
      const liveTrigger = followTriggerOnClose ? measureActiveTriggerRect() : morphFromRef.current;
      if (liveTrigger && isRectInViewport(liveTrigger)) {
        morphFromRef.current = liveTrigger;
        const transition = reduceMotion ? { duration: 0 } : tokens.spring.smooth;
        return track(
          [
            animate(left, liveTrigger.left, transition),
            animate(top, liveTrigger.top, transition),
            animate(width, liveTrigger.width, transition),
            animate(height, liveTrigger.height, transition),
          ],
          finishClose,
          closeSafetyMs,
        );
      }
    }

    if (reduceMotion) {
      panelOpacity.jump(0);
      panelScale.jump(1);
      panelBlur.jump(0);
      const frame = requestAnimationFrame(finishClose);
      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
      };
    }

    const closeFade = { duration: tokens.duration.fast, ease: tokens.ease.standard };
    return track(
      [
        animate(panelOpacity, 0, closeFade),
        animate(panelScale, 0.95, tokens.spring.smooth),
        animate(panelBlur, tokens.blur.subtle, closeFade),
      ],
      finishClose,
      closeSafetyMs,
    );
  }, [
    calculateTargetRect,
    expanded,
    followTriggerOnClose,
    hasTriggerOrigin,
    height,
    isRectInViewport,
    left,
    measureActiveTriggerRect,
    panelBlur,
    panelOpacity,
    panelScale,
    reduceMotion,
    surfaceVisible,
    top,
    viewportVersion,
    width,
  ]);

  useEffect(() => {
    if (!expanded || !surfaceVisible) return;
    const frame = requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [expanded, surfaceVisible]);

  useEffect(() => {
    if (!expanded || suspendFocusTrap) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !blocking) {
        // A nested control (select, tag chip, menu) already handled this Escape.
        if (event.defaultPrevented) return;
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = getFocusableElements(panelRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable.at(-1)!;
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === panelRef.current ||
          !panelRef.current.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [blocking, close, expanded, suspendFocusTrap]);

  const effectiveContentDelay = contentOpenDelay ?? motionTokens.duration.instant;
  const hiddenContentState = reduceMotion
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.97, filter: `blur(${motionTokens.blur.subtle}px)` };
  const hiddenTriggerGhost = reduceMotion
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.88, filter: `blur(${motionTokens.blur.subtle}px)` };
  const shownTriggerGhost = { opacity: 1, scale: 1, filter: "blur(0px)" };

  return (
    <>
      {trigger ? (
        <span
          ref={triggerRef}
          className={`inline-flex ${expanded || triggerHidden ? "pointer-events-none opacity-0" : "opacity-100"}`}
          onClick={openFromTrigger}
        >
          {trigger}
        </span>
      ) : null}

      {portalContainer ? createPortal(
        <>
          {surfaceVisible ? (
            <motion.button
              type="button"
              aria-label={backdropLabel}
              className={`fixed inset-0 ${zIndexBackdropClass} ${expanded ? "" : "pointer-events-none"} cursor-default bg-[var(--backdrop)] backdrop-blur-[2px]`}
              initial={{ opacity: 0 }}
              animate={{ opacity: expanded ? 1 : 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: motionTokens.duration.standard, ease: motionTokens.ease.standard }
              }
              onPointerDown={() => {
                backdropGuardRef.current = blocking || suspendFocusTrap;
              }}
              onClick={() => {
                const guarded = blocking || backdropGuardRef.current;
                backdropGuardRef.current = false;
                if (!guarded) close();
              }}
              tabIndex={-1}
            />
          ) : null}

          {surfaceVisible ? (
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
              aria-describedby={ariaDescribedBy}
              tabIndex={-1}
              className={[
                `fixed ${zIndexPanelClass} box-border flex flex-col items-center overflow-hidden overscroll-contain border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)] outline-none data-[settled]:overflow-y-auto`,
                hasTriggerOrigin
                  ? "rounded-[var(--radius-control)] shadow-[var(--shadow-resting)] transition-[border-radius,box-shadow] duration-[var(--duration-standard)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] data-[open]:rounded-[var(--radius-overlay)] data-[open]:shadow-[var(--shadow-floating)]"
                  : "rounded-[var(--radius-overlay)] shadow-[var(--shadow-floating)]",
                className,
              ]
                .filter(Boolean)
                .join(" ")}
              style={{
                left,
                top,
                width,
                height,
                opacity: panelOpacity,
                scale: panelScale,
                filter: panelFilter,
              }}
            >
              {trigger && hasTriggerOrigin && !hideTriggerGhost ? (
                <motion.div
                  aria-hidden="true"
                  {...({ inert: true } as Record<string, unknown>)}
                  className="pointer-events-none absolute inset-0 z-10 grid place-items-center whitespace-nowrap"
                  initial={shownTriggerGhost}
                  animate={expanded ? hiddenTriggerGhost : shownTriggerGhost}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : expanded
                        ? { duration: motionTokens.duration.instant }
                        : {
                            duration: motionTokens.duration.fast,
                            ease: motionTokens.ease.enter,
                            delay: motionTokens.duration.instant,
                          }
                  }
                >
                  {trigger}
                </motion.div>
              ) : null}

              <motion.div
                ref={contentRef}
                className={[
                  "relative z-20 shrink-0 [[data-settled]_&]:!w-full",
                  contentClassName,
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ width: "var(--morph-content-width)" }}
                initial={hasTriggerOrigin ? hiddenContentState : false}
                animate={
                  hasTriggerOrigin
                    ? (expanded ? { opacity: 1, scale: 1, filter: "blur(0px)" } : hiddenContentState)
                    : { opacity: expanded ? 1 : 0, scale: 1, filter: "blur(0px)" }
                }
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : expanded
                      ? {
                          duration: motionTokens.duration.standard,
                          ease: motionTokens.ease.enter,
                          delay: hasTriggerOrigin ? effectiveContentDelay : 0,
                        }
                      : { duration: motionTokens.duration.instant }
                }
              >
                {children({ close })}
              </motion.div>
            </motion.div>
          ) : null}
        </>,
        portalContainer,
      ) : null}
    </>
  );
}