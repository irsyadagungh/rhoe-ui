"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Button } from "../button/button";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

const MotionButton = motion.create(Button);

export interface DropdownMenuItem { value: string; label: ReactNode; icon?: ReactNode; disabled?: boolean; danger?: boolean; onSelect?: () => void; }
export type DropdownMenuTriggerContent = "text" | "icon-text" | "icon";
export type DropdownMenuVariant = "filled" | "bordered";
export type DropdownMenuSize = "small" | "medium";
export type DropdownMenuIconPosition = "start" | "end";
export type DropdownMenuSide = "top" | "bottom" | "auto";
export interface DropdownMenuProps { label: ReactNode; ariaLabel?: string; icon?: ReactNode; /** Places the trigger icon before or after the label. Defaults to "start". */ iconPosition?: DropdownMenuIconPosition; triggerContent?: DropdownMenuTriggerContent; items: DropdownMenuItem[]; variant?: DropdownMenuVariant; size?: DropdownMenuSize; side?: DropdownMenuSide; align?: "start" | "center" | "end"; expandedWidth?: number; portalClassName?: string; triggerClassName?: string; onOpenChange?: (open: boolean) => void; className?: string; }

type Sizes = { closedWidth: number; closedHeight: number; openWidth: number; openHeight: number };

const VIEWPORT_PADDING = 16;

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

// These CSS variables are used by the trigger and menu. Since the surface renders through a portal
// (no longer a child of the root), the variables must also be set on the portal anchor element.
function applyVars(el: HTMLElement | null, s: Sizes) {
  if (!el) return;
  el.style.setProperty("--dropdown-closed-width", `${s.closedWidth}px`);
  el.style.setProperty("--dropdown-closed-height", `${s.closedHeight}px`);
  el.style.setProperty("--dropdown-open-width", `${s.openWidth}px`);
}

export function DropdownMenu({ label, ariaLabel, icon, iconPosition = "start", triggerContent = "icon-text", items, variant = "filled", size = "medium", side = "bottom", align = "center", expandedWidth = 240, portalClassName, triggerClassName, onOpenChange, className }: DropdownMenuProps) {
  const isSmall = size === "small";
  const defaultClosedSize = isSmall ? 40 : 46;
  const [open, setOpen] = useState(false);
  const [autoSide, setAutoSide] = useState<"top" | "bottom">("bottom");
  // present: surface is in the portal (true while open and during the closing animation)
  const [present, setPresent] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const openRef = useRef(false);
  const presentRef = useRef(false);
  const measuredRef = useRef(false);
  const restoreFocusRef = useRef(false);
  const onOpenChangeRef = useRef(onOpenChange);
  const reportedOpenRef = useRef(false);
  const sizes = useRef<Sizes>({ closedWidth: defaultClosedSize, closedHeight: defaultClosedSize, openWidth: expandedWidth, openHeight: defaultClosedSize });
  const width = useMotionValue(defaultClosedSize);
  const height = useMotionValue(defaultClosedSize);
  const rootWidth = useMotionValue(defaultClosedSize);
  const rootHeight = useMotionValue(defaultClosedSize);
  const menuId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useLayoutEffect(() => {
    motionTokensRef.current = motionTokens;
  }, [motionTokens]);

  useLayoutEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useLayoutEffect(() => {
    const root = rootRef.current, sizer = sizerRef.current;
    if (!root || !sizer) return;
    const measure = () => {
      const previousClosedWidth = sizes.current.closedWidth;
      const previousClosedHeight = sizes.current.closedHeight;
      const closedWidth = sizer.offsetWidth;
      const closedHeight = sizer.offsetHeight;
      if (closedWidth === 0 || closedHeight === 0) return;

      const openWidth = Math.max(closedWidth, expandedWidth);
      sizes.current = { ...sizes.current, closedWidth, closedHeight, openWidth };
      applyVars(root, sizes.current);
      applyVars(anchorRef.current, sizes.current);

      if (!measuredRef.current) {
        measuredRef.current = true;
        rootWidth.jump(closedWidth);
        rootHeight.jump(closedHeight);
        width.jump(closedWidth);
        height.jump(closedHeight);
        return;
      }

      if (closedWidth !== previousClosedWidth) {
        if (reduceMotion) {
          rootWidth.jump(closedWidth);
          if (!openRef.current && !presentRef.current) width.jump(closedWidth);
        } else {
          const { smooth } = motionTokensRef.current.spring;
          animate(rootWidth, closedWidth, smooth);
          if (!openRef.current && !presentRef.current) animate(width, closedWidth, smooth);
        }
      }

      if (closedHeight !== previousClosedHeight) {
        rootHeight.jump(closedHeight);
        if (!openRef.current && !presentRef.current) height.jump(closedHeight);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sizer);
    return () => observer.disconnect();
  }, [expandedWidth, height, reduceMotion, rootHeight, rootWidth, width]);

  // Sync the anchor (position: fixed) with the root position while the portal is active.
  // Uses a rAF loop to stay accurate during any container scroll, resize, or layout shift.
  useLayoutEffect(() => {
    presentRef.current = present;
    if (!present) return;
    const anchor = anchorRef.current, root = rootRef.current;
    if (!anchor || !root) return;
    applyVars(anchor, sizes.current);
    let frame = 0, top = Number.NaN, left = Number.NaN;
    const sync = () => {
      const rect = root.getBoundingClientRect();
      if (rect.top !== top || rect.left !== left) {
        top = rect.top; left = rect.left;
        anchor.style.top = `${top}px`;
        anchor.style.left = `${left}px`;
      }
      frame = requestAnimationFrame(sync);
    };
    sync();
    return () => cancelAnimationFrame(frame);
  }, [present]);

  useLayoutEffect(() => {
    openRef.current = open;
    presentRef.current = present;
    if (!present) {
      if (measuredRef.current) {
        width.jump(sizes.current.closedWidth);
        height.jump(sizes.current.closedHeight);
      }
      return;
    }
    if (open && menuRef.current) sizes.current.openHeight = menuRef.current.scrollHeight + 2;
    const target = sizes.current;
    const nextWidth = open ? target.openWidth : target.closedWidth;
    const nextHeight = open ? target.openHeight : target.closedHeight;
    if (reduceMotion) {
      width.jump(nextWidth); height.jump(nextHeight);
      if (!open) {
        queueMicrotask(() => {
          if (!openRef.current) setPresent(false);
        });
      }
      return;
    }
    const spring = open ? motionTokensRef.current.spring.morph : motionTokensRef.current.spring.smooth;
    const widthControl = animate(width, nextWidth, spring);
    const heightControl = animate(height, nextHeight, spring);
    let fallbackTimer = 0;
    const finishClose = () => {
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = 0;
      }
      if (!openRef.current) setPresent(false);
    };
    if (!open) {
      void Promise.all([widthControl, heightControl]).then(finishClose);
      const maxWaitMs = Math.max(600, Math.round((spring.visualDuration ?? 0.4) * 2200) + 200);
      fallbackTimer = window.setTimeout(finishClose, maxWaitMs);
    }
    return () => {
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      widthControl.stop();
      heightControl.stop();
    };
  }, [height, open, present, reduceMotion, width]);

  useLayoutEffect(() => { if (open) itemRefs.current.find(item => item && !item.disabled)?.focus({ preventScroll: true }); }, [open]);

  // Setelah portal dilepas, kembalikan fokus ke trigger inline.
  useEffect(() => {
    if (!present && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      triggerRef.current?.focus();
    }
  }, [present]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      setOpen(false);
    };
    const closeOnScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (target && anchorRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", closeOnScroll, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [open]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); restoreFocusRef.current = true; setOpen(false); return; }
    const enabled = itemRefs.current.filter((item): item is HTMLButtonElement => Boolean(item && !item.disabled));
    const current = enabled.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown") { event.preventDefault(); enabled[(current + 1) % enabled.length]?.focus(); }
    if (event.key === "ArrowUp") { event.preventDefault(); enabled[(current - 1 + enabled.length) % enabled.length]?.focus(); }
    if (event.key === "Home") { event.preventDefault(); enabled[0]?.focus(); }
    if (event.key === "End") { event.preventDefault(); enabled.at(-1)?.focus(); }
  };

  const resolvedSide: "top" | "bottom" = side === "auto" ? autoSide : side;
  const edgeClass = resolvedSide === "top" ? "bottom-0" : "top-0";

  const showIcon = triggerContent !== "text" && Boolean(icon);
  const showLabel = triggerContent !== "icon" || !icon;
  const iconOnly = triggerContent === "icon" && Boolean(icon);
  const triggerHidden = reduceMotion ? { opacity: 0 } : { opacity: 0, scale: .88, filter: `blur(${motionTokens.blur.subtle}px)` };
  const triggerShown = { opacity: 1, scale: 1, filter: "blur(0px)" };
  const menuHidden = { opacity: 0, scale: reduceMotion ? 1 : .97, filter: reduceMotion ? "blur(0px)" : `blur(${motionTokens.blur.subtle}px)` };
  const menuShown = { opacity: 1, scale: 1, filter: "blur(0px)" };
  const originBySide = {
    bottom: { start: "origin-top-left", center: "origin-top", end: "origin-top-right" },
    top: { start: "origin-bottom-left", center: "origin-bottom", end: "origin-bottom-right" },
  }[resolvedSide];
  const position = {
    start: { surface: `left-0 ${originBySide.start}`, trigger: "left-0", menu: "left-0" },
    center: { surface: `left-1/2 -translate-x-1/2 ${originBySide.center}`, trigger: "left-1/2 -translate-x-1/2", menu: "left-1/2 -translate-x-1/2" },
    end: { surface: `right-0 ${originBySide.end}`, trigger: "right-0", menu: "right-0" },
  }[align];

  const openMenu = () => {
    if (side === "auto" && rootRef.current && typeof window !== "undefined") {
      const rect = rootRef.current.getBoundingClientRect();
      const itemHeight = isSmall ? 40 : 46;
      const neededHeight = Math.max(sizes.current.openHeight, items.length * itemHeight + 8);
      const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING;
      const spaceAbove = rect.top - VIEWPORT_PADDING;
      setAutoSide(spaceBelow < neededHeight && spaceAbove > spaceBelow ? "top" : "bottom");
    }
    setPresent(true);
    setOpen(true);
  };

  // Report open/close transitions exactly once each, so parents that count open
  // overlays stay balanced. Reporting is skipped on mount (nothing changed yet).
  useEffect(() => {
    if (reportedOpenRef.current === open) return;
    reportedOpenRef.current = open;
    onOpenChangeRef.current?.(open);
  }, [open]);

  // If the menu unmounts while open (for example "Remove access" removes its own row),
  // the close would never be reported, so report it here.
  useEffect(() => {
    return () => {
      if (reportedOpenRef.current) {
        reportedOpenRef.current = false;
        onOpenChangeRef.current?.(false);
      }
    };
  }, []);

  const triggerIcon = <span className={["grid shrink-0 place-items-center", isSmall ? "[&>svg]:size-[15px]" : "[&>svg]:size-[17px]"].join(" ")} aria-hidden="true">{icon}</span>;
  const sizerSizeDefaults = stripSizeOverrides(
    [
      isSmall ? "min-h-10 px-4 text-xs" : "min-h-[46px] px-5 [font-size:calc(0.8125rem*var(--font-scale))]",
      iconOnly ? (isSmall ? "w-10 justify-center px-0" : "w-[46px] justify-center px-0") : "",
    ].filter(Boolean).join(" "),
    triggerClassName,
  );
  const triggerButtonDefaults = stripSizeOverrides(
    isSmall ? "!px-4 text-xs" : "!px-5 [font-size:calc(0.8125rem*var(--font-scale))]",
    triggerClassName,
  );

  const renderSurface = (inPortal: boolean) => <motion.div className={[
    "absolute z-30 min-w-full overflow-hidden rounded-[var(--radius-control)] border text-[var(--text)] shadow-[var(--shadow-resting)] transition-[border-radius,background-color] duration-[var(--duration-standard)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] data-[open]:rounded-[var(--radius-surface)] data-[open]:border-[color-mix(in_srgb,var(--border)_75%,transparent)] data-[open]:bg-[var(--surface-elevated)] data-[open]:shadow-[var(--shadow-floating)]",
    edgeClass,
    variant === "filled" ? "border-transparent bg-[var(--surface-muted)]" : "border-[var(--border)] bg-[var(--surface)]",
    inPortal && "pointer-events-auto",
    position.surface,
  ].filter(Boolean).join(" ")} data-open={open || undefined} data-variant={variant} data-side={resolvedSide} style={{ width, height }}>
    <MotionButton ref={triggerRef} type="button" variant="text" tone="primary" size={size} className={["absolute flex !min-h-0 h-[calc(var(--dropdown-closed-height)-2px)] w-[calc(var(--dropdown-closed-width)-2px)] items-center justify-center gap-1.5 border-0 bg-transparent whitespace-nowrap [transform-origin:inherit] hover:bg-[var(--surface-muted)]", edgeClass, triggerButtonDefaults, triggerClassName, position.trigger].filter(Boolean).join(" ")} aria-expanded={open} aria-controls={menuId} {...(open ? { inert: true } : {})}
      aria-label={ariaLabel ?? (iconOnly && typeof label === "string" ? label : undefined)}
      initial={inPortal ? triggerShown : false} animate={open ? triggerHidden : triggerShown}
      transition={reduceMotion ? { duration: 0 } : open ? { duration: motionTokens.duration.instant } : { duration: motionTokens.duration.fast, ease: motionTokens.ease.enter, delay: motionTokens.duration.instant }}
      onClick={openMenu}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          key={triggerContent}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: "scale(0.96)", filter: `blur(${motionTokens.blur.subtle}px)` }}
          animate={{ opacity: 1, transform: "scale(1)", filter: "blur(0px)" }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: "scale(0.96)", filter: `blur(${motionTokens.blur.subtle}px)` }}
          transition={{ duration: reduceMotion ? 0 : motionTokens.duration.fast, ease: motionTokens.ease.enter }}
        >
          {showIcon && iconPosition === "start" ? triggerIcon : null}{showLabel ? <span>{label}</span> : null}{showIcon && iconPosition === "end" ? triggerIcon : null}
        </motion.span>
      </AnimatePresence>
    </MotionButton>
    {inPortal ? <motion.div ref={menuRef} id={menuId} role="menu" className={["absolute grid w-[var(--dropdown-open-width)] [transform-origin:inherit]", edgeClass, position.menu].join(" ")} {...(!open ? { inert: true } : {})} aria-label={typeof label === "string" ? label : "Menu"} onKeyDown={onMenuKeyDown}
      initial={menuHidden} animate={open ? menuShown : menuHidden}
      transition={reduceMotion ? { duration: 0 } : open ? { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter, delay: motionTokens.duration.instant } : { duration: motionTokens.duration.instant }}>
      {items.map((item, index) => <button ref={node => { itemRefs.current[index] = node; }} key={item.value} type="button" role="menuitem" className={[
        "flex items-center gap-2.5 border-0 bg-transparent text-left text-[var(--text)] outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-[var(--focus)] first:rounded-t-[max(0px,calc(var(--radius-surface)_-_1px))] last:rounded-b-[max(0px,calc(var(--radius-surface)_-_1px))] only:rounded-[max(0px,calc(var(--radius-surface)_-_1px))] disabled:cursor-not-allowed disabled:opacity-45",
        isSmall ? "min-h-10 px-4 py-2 text-xs" : "min-h-[46px] px-6 py-2.5 [font-size:calc(0.8125rem*var(--font-scale))]",
        variant === "filled" ? "hover:bg-[var(--surface)]" : "hover:bg-[var(--surface-muted)]",
        item.danger && "text-[var(--danger-surface-foreground)] hover:bg-[var(--danger-surface)]",
      ].filter(Boolean).join(" ")} disabled={item.disabled}
        onClick={() => { item.onSelect?.(); restoreFocusRef.current = true; setOpen(false); }}>
        {item.icon ? <span className={["grid shrink-0 place-items-center", isSmall ? "[&>svg]:size-[15px]" : "[&>svg]:size-[17px]"].join(" ")} aria-hidden="true">{item.icon}</span> : null}<span>{item.label}</span>
      </button>)}
    </motion.div> : null}
  </motion.div>;

  return <motion.div ref={rootRef} className={["relative z-0 inline-flex min-w-0", className].filter(Boolean).join(" ")} data-open={open || undefined} data-size={size} data-trigger-content={triggerContent} style={{ width: rootWidth, height: rootHeight }}>
    <span ref={sizerRef} className={["absolute inline-flex items-center gap-1.5 border border-transparent invisible whitespace-nowrap", sizerSizeDefaults, triggerClassName].filter(Boolean).join(" ")} aria-hidden="true">
      {showIcon && iconPosition === "start" ? triggerIcon : null}{showLabel ? <span>{label}</span> : null}{showIcon && iconPosition === "end" ? triggerIcon : null}
    </span>
    {present ? null : renderSurface(false)}
    {present ? createPortal(
      <motion.div ref={anchorRef} className={["pointer-events-none fixed left-0 top-0", portalClassName ?? "z-[100]"].join(" ")} style={{ width: rootWidth, height: rootHeight }}>
        {renderSurface(true)}
      </motion.div>,
      document.body,
    ) : null}
  </motion.div>;
}
