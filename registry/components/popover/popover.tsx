"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Button, type ButtonSize } from "../button/button";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

const MotionButton = motion.create(Button);

export type PopoverVariant = "filled" | "bordered" | "text";
export type PopoverSide = "top" | "right" | "bottom" | "left" | "auto";
export type PopoverAlign = "start" | "center" | "end";
export type PopoverTrigger = "button" | "tooltip";
export type PopoverIconPosition = "start" | "end";

export interface PopoverProps {
  label?: ReactNode;
  icon?: ReactNode;
  iconPosition?: PopoverIconPosition;
  children: ReactNode;
  ariaLabel?: string;
  trigger?: PopoverTrigger;
  variant?: PopoverVariant;
  size?: ButtonSize;
  side?: PopoverSide;
  align?: PopoverAlign;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Focuses the first focusable element inside the popover when opened and closes on focus leave. Defaults to true. */
  autoFocus?: boolean;
  /** Closes the popover when clicking outside its root element. Defaults to true. */
  dismissOnOutsideClick?: boolean;
  /** Controls the open surface shadow. "flat" removes the floating drop shadow. Defaults to "floating". */
  elevation?: "floating" | "flat";
  /** Animates the outer inline root width alongside the popover surface so surrounding inline text smoothly shifts aside. Defaults to false. */
  expandLayout?: boolean;
  /** Optional permanently-visible anchor node rendered inside the expanding shell instead of the default button trigger (e.g. a live editable @mention token). */
  anchorContent?: ReactNode;
  className?: string;
  triggerClassName?: string;
  surfaceClassName?: string;
  contentClassName?: string;
}

const VIEWPORT_PADDING = 16;

const sizeClass: Record<ButtonSize, string> = {
  small: "min-h-10",
  medium: "min-h-[46px]",
  large: "min-h-[52px]",
};

function stripSizeOverrides(defaults: string, customClassName?: string) {
  if (!customClassName) return defaults;
  const hasHeight = /(?:^|\s)!?(?:min-)?h-/.test(customClassName);
  const hasWidth = /(?:^|\s)!?w-/.test(customClassName);
  const hasPadding = /(?:^|\s)!?p(?:[xytrbl])?-/.test(customClassName);
  const hasTextSize = /(?:^|\s)!?(?:text-(?:xs|sm|base|lg|xl|\[)|\[font-size:)/.test(customClassName);
  return defaults
    .split(" ")
    .filter((token) => {
      if (hasHeight && /^(?:min-)?h-/.test(token)) return false;
      if (hasWidth && /^w-/.test(token)) return false;
      if (hasPadding && /^!?p(?:[xytrbl])?-/.test(token)) return false;
      if (hasTextSize && /^(?:text-|\[font-size:)/.test(token)) return false;
      return true;
    })
    .join(" ");
}

const position = {
  top: { surface: "bottom-0 origin-bottom", trigger: "bottom-0", content: "bottom-0", start: "left-0", center: "left-1/2 -translate-x-1/2", end: "right-0" },
  bottom: { surface: "top-0 origin-top", trigger: "top-0", content: "top-0", start: "left-0", center: "left-1/2 -translate-x-1/2", end: "right-0" },
  left: { surface: "right-0 origin-right", trigger: "right-0", content: "right-0", start: "top-0", center: "top-1/2 -translate-y-1/2", end: "bottom-0" },
  right: { surface: "left-0 origin-left", trigger: "left-0", content: "left-0", start: "top-0", center: "top-1/2 -translate-y-1/2", end: "bottom-0" },
} as const;

function findFocusableElement(container: HTMLElement) {
  return container.querySelector<HTMLElement>(
    "[data-autofocus], button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
  );
}

export function Popover({
  label,
  icon,
  iconPosition = "start",
  children,
  ariaLabel,
  trigger = "button",
  variant = "filled",
  size = "medium",
  side = "bottom",
  align = "center",
  open,
  defaultOpen = false,
  onOpenChange,
  autoFocus = true,
  dismissOnOutsideClick = true,
  elevation = "floating",
  expandLayout = false,
  anchorContent,
  className,
  triggerClassName,
  surfaceClassName,
  contentClassName,
}: PopoverProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [autoSide, setAutoSide] = useState<"top" | "bottom">("bottom");
  const rootRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLSpanElement>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const measuredRef = useRef(false);
  const sizes = useRef({ closedWidth: 46, closedHeight: 46, openWidth: 240, openHeight: 120 });
  const width = useMotionValue(46);
  const height = useMotionValue(46);
  const rootWidth = useMotionValue(46);
  const rootHeight = useMotionValue(46);
  const panelId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useLayoutEffect(() => {
    motionTokensRef.current = motionTokens;
  }, [motionTokens]);
  const isOpen = open ?? internalOpen;
  const hasAnchorContent = anchorContent !== undefined;
  const tooltipTrigger = trigger === "tooltip";
  const showIcon = Boolean(icon);
  const showLabel = Boolean(label);
  const triggerSizeClass = triggerClassName
    ? stripSizeOverrides(tooltipTrigger ? "min-h-8" : sizeClass[size], triggerClassName)
    : tooltipTrigger
      ? "min-h-8"
      : sizeClass[size];
  const resolvedSide = side === "auto" ? autoSide : side;
  const activePosition = position[resolvedSide];

  const resolveAutoSide = () => {
    if (side !== "auto" || !rootRef.current || typeof window === "undefined") return;
    const rect = rootRef.current.getBoundingClientRect();
    const neededHeight = Math.max(sizes.current.openHeight, contentRef.current?.scrollHeight ?? 180);
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING;
    const spaceAbove = rect.top - VIEWPORT_PADDING;
    setAutoSide(spaceBelow < neededHeight && spaceAbove > spaceBelow ? "top" : "bottom");
  };

  const setOpen = (nextOpen: boolean) => {
    if (nextOpen) resolveAutoSide();
    if (open === undefined) setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  useLayoutEffect(() => {
    const root = rootRef.current;
    const closedMeasureEl = hasAnchorContent ? anchorRef.current : sizerRef.current;
    const content = contentRef.current;
    if (!root || !closedMeasureEl || !content) return;
    const measure = () => {
      const previous = sizes.current;
      const closedWidth = Math.max(16, Math.ceil(closedMeasureEl.offsetWidth));
      const closedHeight = Math.max(20, Math.ceil(closedMeasureEl.offsetHeight));
      const openWidth = Math.max(closedWidth, Math.ceil(content.scrollWidth));
      const contentHeight = Math.ceil(content.scrollHeight);
      const openHeight = hasAnchorContent
        ? Math.max(closedHeight, contentHeight + closedHeight)
        : Math.max(closedHeight, contentHeight);
      sizes.current = { closedWidth, closedHeight, openWidth, openHeight };
      root.style.setProperty("--popover-closed-width", `${closedWidth}px`);
      root.style.setProperty("--popover-closed-height", `${closedHeight}px`);
      const targetRootWidth = expandLayout && isOpen ? openWidth : closedWidth;
      if (!measuredRef.current) {
        measuredRef.current = true;
        const startOpen = isOpen && !hasAnchorContent;
        rootWidth.jump(startOpen && expandLayout ? openWidth : closedWidth);
        rootHeight.jump(closedHeight);
        width.jump(startOpen ? openWidth : closedWidth);
        height.jump(startOpen ? openHeight : closedHeight);
      } else {
        const widthChanged = previous.closedWidth !== closedWidth;
        const heightChanged = previous.closedHeight !== closedHeight;
        const openSizeChanged = previous.openWidth !== openWidth || previous.openHeight !== openHeight;
        if (reduceMotion) {
          if (widthChanged || (expandLayout && openSizeChanged)) rootWidth.jump(targetRootWidth);
          if (heightChanged) rootHeight.jump(closedHeight);
          if (!isOpen && widthChanged) width.jump(closedWidth);
          if (!isOpen && heightChanged) height.jump(closedHeight);
          if (isOpen && openSizeChanged) {
            width.jump(openWidth);
            height.jump(openHeight);
          }
        } else {
          const { smooth } = motionTokensRef.current.spring;
          if (widthChanged || (expandLayout && openSizeChanged)) animate(rootWidth, targetRootWidth, smooth);
          if (heightChanged) animate(rootHeight, closedHeight, smooth);
          if (!isOpen && widthChanged) animate(width, closedWidth, smooth);
          if (!isOpen && heightChanged) animate(height, closedHeight, smooth);
          if (isOpen && openSizeChanged) {
            animate(width, openWidth, smooth);
            animate(height, openHeight, smooth);
          }
        }
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(closedMeasureEl);
    observer.observe(content);
    return () => observer.disconnect();
  }, [expandLayout, hasAnchorContent, height, isOpen, label, reduceMotion, rootHeight, rootWidth, size, trigger, triggerClassName, width]);

  useLayoutEffect(() => {
    const next = sizes.current;
    const targetWidth = isOpen ? next.openWidth : next.closedWidth;
    const targetHeight = isOpen ? next.openHeight : next.closedHeight;
    const targetRootWidth = expandLayout && isOpen ? next.openWidth : next.closedWidth;
    if (reduceMotion) {
      width.jump(targetWidth);
      height.jump(targetHeight);
      if (expandLayout) rootWidth.jump(targetRootWidth);
      return;
    }
    const { morph, smooth } = motionTokensRef.current.spring;
    const transition = isOpen ? morph : smooth;
    const widthControl = animate(width, targetWidth, transition);
    const heightControl = animate(height, targetHeight, transition);
    const rootWidthControl = expandLayout ? animate(rootWidth, targetRootWidth, transition) : null;
    return () => {
      widthControl.stop();
      heightControl.stop();
      rootWidthControl?.stop();
    };
  }, [expandLayout, height, isOpen, reduceMotion, rootWidth, width]);

  useEffect(() => {
    if (!isOpen || !dismissOnOutsideClick) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        if (open === undefined) setInternalOpen(false);
        onOpenChange?.(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [dismissOnOutsideClick, isOpen, onOpenChange, open]);

  useEffect(() => {
    if (!isOpen || !autoFocus) return;
    const frame = requestAnimationFrame(() => findFocusableElement(contentRef.current!)?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [autoFocus, isOpen]);

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  };
  const hiddenTrigger = reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, filter: `blur(${motionTokens.blur.subtle}px)` };

  const sizerDefaults = stripSizeOverrides(
    [
      "px-5 [font-size:calc(0.8125rem*var(--font-scale))]",
      triggerSizeClass,
      tooltipTrigger ? "gap-1.5 px-3 text-xs" : "gap-2",
    ].filter(Boolean).join(" "),
    triggerClassName,
  );
  const triggerDefaults = stripSizeOverrides(
    [
      "gap-2 px-5 [font-size:calc(0.8125rem*var(--font-scale))]",
      tooltipTrigger ? "!min-h-0 gap-1.5 rounded-full px-3 text-xs" : "",
    ].filter(Boolean).join(" "),
    triggerClassName,
  );
  const iconNode = showIcon ? (
    <span
      className={["grid shrink-0 place-items-center", tooltipTrigger || triggerClassName ? "[&>svg]:size-[14px]" : "[&>svg]:size-[17px]"].join(" ")}
      aria-hidden="true"
    >
      {icon}
    </span>
  ) : null;

  return (
    <motion.div
      ref={rootRef}
      className={["relative z-0 inline-flex min-w-0 data-[open]:z-[100]", triggerSizeClass, className].filter(Boolean).join(" ")}
      data-open={isOpen || undefined}
      data-trigger={trigger}
      data-side={resolvedSide}
      style={{ width: rootWidth, height: triggerClassName ? rootHeight : undefined }}
      onBlurCapture={(event) => {
        if (!isOpen || !autoFocus) return;
        const nextFocused = event.relatedTarget;
        if (nextFocused instanceof Node && !rootRef.current?.contains(nextFocused)) {
          setOpen(false);
        }
      }}
    >
      {!hasAnchorContent ? (
        <span
          ref={sizerRef}
          className={[
            "invisible absolute inline-flex items-center leading-none [font-weight:var(--font-weight-bold)] whitespace-nowrap",
            sizerDefaults,
            triggerClassName,
          ].filter(Boolean).join(" ")}
          aria-hidden="true"
        >
          {iconPosition === "start" ? iconNode : null}
          {showLabel ? <span>{label}</span> : null}
          {iconPosition === "end" ? iconNode : null}
        </span>
      ) : null}
      <motion.div
        className={[
          "absolute z-30 min-w-full overflow-hidden rounded-[var(--radius-control)] border text-[var(--text)] transition-[border-radius,background-color] duration-[var(--duration-standard)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] data-[open]:rounded-[var(--radius-surface)] data-[open]:border-[color-mix(in_srgb,var(--border)_75%,transparent)] data-[open]:bg-[var(--surface-elevated)]",
          elevation === "flat"
            ? "data-[open]:shadow-none"
            : "data-[open]:shadow-[var(--shadow-floating)]",
          tooltipTrigger && "rounded-full",
          variant === "text"
            ? "border-transparent bg-transparent shadow-none"
            : variant === "filled"
              ? "border-transparent bg-[var(--surface-muted)] shadow-[var(--shadow-resting)]"
              : "border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-resting)]",
          activePosition.surface,
          activePosition[align],
          surfaceClassName,
        ].filter(Boolean).join(" ")}
        data-open={isOpen || undefined}
        style={{ width, height }}
      >
        {hasAnchorContent ? (
          <span
            ref={anchorRef}
            className={[
              "absolute z-20 inline-flex items-center whitespace-pre",
              activePosition.trigger,
              activePosition[align],
              triggerClassName,
            ].filter(Boolean).join(" ")}
          >
            {anchorContent}
          </span>
        ) : (
          <MotionButton
            ref={triggerRef}
            type="button"
            variant="text"
            tone="primary"
            size={tooltipTrigger ? "small" : size}
            className={[
              "absolute z-20 flex !min-h-0 h-[var(--popover-closed-height)] w-[var(--popover-closed-width)] items-center justify-center border-0 bg-transparent whitespace-nowrap hover:bg-[var(--surface-muted)]",
              triggerDefaults,
              triggerClassName,
              activePosition.trigger,
              activePosition[align],
            ].filter(Boolean).join(" ")}
            aria-label={!showLabel ? ariaLabel ?? (typeof label === "string" ? label : undefined) : undefined}
            aria-controls={isOpen ? panelId : undefined}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            {...(isOpen ? { inert: true } : {})}
            initial={false}
            animate={isOpen ? hiddenTrigger : { opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={reduceMotion ? { duration: 0 } : isOpen ? { duration: motionTokens.duration.fast } : { delay: motionTokens.duration.instant, duration: motionTokens.duration.standard, ease: motionTokens.ease.enter }}
            onClick={() => setOpen(true)}
          >
            {iconPosition === "start" ? iconNode : null}
            {showLabel ? <span>{label}</span> : null}
            {iconPosition === "end" ? iconNode : null}
          </MotionButton>
        )}
        <motion.div
          ref={contentRef}
          id={panelId}
          role={hasAnchorContent ? undefined : "dialog"}
          aria-label={hasAnchorContent ? undefined : (ariaLabel ?? (typeof label === "string" ? label : "Popover"))}
          contentEditable={hasAnchorContent ? false : undefined}
          data-editor-ignore={hasAnchorContent ? "true" : undefined}
          {...(!isOpen ? { inert: true } : {})}
          onKeyDown={onPanelKeyDown}
          style={
            hasAnchorContent
              ? resolvedSide === "top"
                ? { bottom: "var(--popover-closed-height)" }
                : resolvedSide === "bottom"
                  ? { top: "var(--popover-closed-height)" }
                  : undefined
              : undefined
          }
          className={[
            "absolute z-10 inline-block w-max max-w-[min(26rem,calc(100vw-32px))]",
            hasAnchorContent ? "" : activePosition.content,
            activePosition[align],
            contentClassName,
          ].filter(Boolean).join(" ")}
          initial={false}
          animate={isOpen ? { opacity: 1, scale: 1, filter: "blur(0px)" } : { opacity: 0, scale: reduceMotion ? 1 : 0.97, filter: reduceMotion ? "blur(0px)" : `blur(${motionTokens.blur.subtle}px)` }}
          transition={reduceMotion ? { duration: 0 } : isOpen ? { delay: motionTokens.duration.instant, duration: motionTokens.duration.standard, ease: motionTokens.ease.enter } : { duration: motionTokens.duration.fast }}
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
