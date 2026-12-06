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
  requestedHeight?: number;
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

  const portalContainer = useSyncExternalStore(subscribeToPortal, () => document.body, () => null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const morphFromRef = useRef<MorphOverlayRect>({ left: 0, top: 0, width: 1, height: 1 });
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
    const nextWidth = Math.min(requestedWidth ?? defaultWidth, window.innerWidth - 32);
    const nextHeight = Math.min(requestedHeight ?? defaultHeight, window.innerHeight - 32);
    return {
      left: Math.max(16, (window.innerWidth - nextWidth) / 2),
      top: Math.max(16, (window.innerHeight - nextHeight) / 2),
      width: nextWidth,
      height: nextHeight,
    };
  }, [defaultHeight, defaultWidth, requestedHeight, requestedWidth]);

  const measureActiveTriggerRect = useCallback((): MorphOverlayRect | null => {
    const source = restoreFocusRef.current ?? triggerRef.current;
    if (!source) return null;
    const rect = source.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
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

  // Drive spatial morphing, resizing, and programmatic scale/blur transitions imperatively.
  useLayoutEffect(() => {
    if (!surfaceVisible) {
      hasOpenedRef.current = false;
      prevExpandedRef.current = false;
      return;
    }

    const panel = panelRef.current;
    const tokens = motionTokensRef.current;
    const target = calculateTargetRect();
    const wasExpanded = prevExpandedRef.current;
    prevExpandedRef.current = expanded;

    if (panel) {
      panel.style.setProperty("--morph-content-width", `${Math.max(0, target.width - 2)}px`);
      delete panel.dataset.settled;
    }

    let cancelled = false;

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
    ) => {
      void Promise.all(controls).then(() => {
        if (!cancelled) onDone();
      });
      return () => {
        cancelled = true;
        controls.forEach((control) => control.stop());
      };
    };

    if (expanded) {
      const firstOpen = !hasOpenedRef.current;
      hasOpenedRef.current = true;

      if (hasTriggerOrigin) {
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

    if (hasTriggerOrigin) {
      const from = (followTriggerOnClose ? measureActiveTriggerRect() : null) ?? morphFromRef.current;
      morphFromRef.current = from;
      const transition = reduceMotion ? { duration: 0 } : tokens.spring.smooth;
      return track(
        [
          animate(left, from.left, transition),
          animate(top, from.top, transition),
          animate(width, from.width, transition),
          animate(height, from.height, transition),
        ],
        finishClose,
      );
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
    );
  }, [
    calculateTargetRect,
    expanded,
    followTriggerOnClose,
    hasTriggerOrigin,
    height,
    left,
    measureActiveTriggerRect,
    panelBlur,
    panelOpacity,
    panelScale,
    reduceMotion,
    surfaceVisible,
    top,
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
              className={`fixed inset-0 ${zIndexBackdropClass} cursor-default bg-[var(--backdrop)] backdrop-blur-[2px]`}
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
              data-open={expanded || undefined}
              className={[
                `fixed ${zIndexPanelClass} box-border flex flex-col items-center overflow-hidden overscroll-contain border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] outline-none data-[settled]:overflow-y-auto`,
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