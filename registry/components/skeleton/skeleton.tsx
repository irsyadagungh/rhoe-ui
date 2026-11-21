"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type SkeletonShape = "rect" | "circle" | "pill";
export type SkeletonAnimation = "shimmer" | "pulse" | "none";

export interface SkeletonProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /**
   * When children are provided, toggles between the measured HTML skeleton overlay
   * (`true`) and the live children (`false`). Ignored in primitive mode.
   */
  loading?: boolean;
  /**
   * Optional real UI subtree. When passed with `loading={true}`, Skeleton measures
   * the DOM layout, text lines, media, and controls inside and mirrors them automatically.
   */
  children?: ReactNode;
  /** Animation treatment for the skeleton surface. Defaults to "shimmer". */
  animation?: SkeletonAnimation;
  /** Primitive mode shape when no children are passed. Defaults to "rect". */
  shape?: SkeletonShape;
  /** Primitive mode width (number in px or CSS length). */
  width?: number | string;
  /** Primitive mode height (number in px or CSS length). */
  height?: number | string;
  /** Primitive mode shorthand setting both width and height (ideal for circles/squares). */
  size?: number | string;
  /** Primitive mode: renders multiple stacked text bars with a shorter final line. */
  lines?: number;
  /** Gap in pixels between stacked bars when `lines > 1`. Defaults to 10. */
  lineGap?: number;
  /** Width of the final line when `lines > 1`. Defaults to "68%". */
  lastLineWidth?: number | string;
  /** Optional border-radius override (number in px or CSS length). */
  radius?: number | string;
  /** Accessible status label announced while loading. Defaults to "Loading". */
  ariaLabel?: string;
  /** Marks a primitive skeleton as purely decorative (`aria-hidden="true"`, no `role="status"`), useful when composing multiple primitives inside one `aria-busy` region. Defaults to false. */
  decorative?: boolean;
}

interface MeasuredSlot {
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: string;
}

const ATOMIC_TAGS = new Set([
  "IMG",
  "SVG",
  "VIDEO",
  "CANVAS",
  "IFRAME",
  "INPUT",
  "TEXTAREA",
  "SELECT",
  "BUTTON",
  "PROGRESS",
  "METER",
  "HR",
]);

const ATOMIC_ROLES = new Set([
  "img",
  "button",
  "switch",
  "checkbox",
  "radio",
  "slider",
  "progressbar",
  "meter",
]);

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "HEAD"]);

function toCssLength(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

function isTransparentColor(color: string): boolean {
  if (!color || color === "transparent") return true;
  const rgba = color.match(/rgba?\(([^)]+)\)/);
  if (!rgba) return false;
  const parts = rgba[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length >= 4 && parseFloat(parts[3]) === 0) return true;
  return false;
}

function hasVisibleBorder(style: CSSStyleDeclaration): boolean {
  const widths = [
    parseFloat(style.borderTopWidth),
    parseFloat(style.borderRightWidth),
    parseFloat(style.borderBottomWidth),
    parseFloat(style.borderLeftWidth),
  ];
  if (!widths.some((w) => w > 0)) return false;
  return (
    !isTransparentColor(style.borderTopColor) ||
    !isTransparentColor(style.borderRightColor) ||
    !isTransparentColor(style.borderBottomColor) ||
    !isTransparentColor(style.borderLeftColor)
  );
}

function isCompactVisualLeaf(el: HTMLElement, style: CSSStyleDeclaration, rect: DOMRect): boolean {
  const hasBg = !isTransparentColor(style.backgroundColor);
  if (!hasBg && !hasVisibleBorder(style)) return false;

  // Empty styled box (e.g. decorative avatar circle, color swatch, bar)
  if (el.childElementCount === 0 && !(el.textContent?.trim())) {
    return rect.width >= 6 && rect.height >= 6;
  }

  // Compact painted pill/badge/initials-avatar with no nested block containers
  if (hasBg && rect.height <= 56 && rect.width <= 260) {
    const hasBlockChild = Array.from(el.children).some((child) => {
      const childDisplay = window.getComputedStyle(child).display;
      return childDisplay === "block" || childDisplay === "flex" || childDisplay === "grid";
    });
    if (!hasBlockChild) {
      const radiusPx = parseFloat(style.borderTopLeftRadius) || 0;
      const isCircular =
        Math.abs(rect.width - rect.height) <= 4 && radiusPx >= rect.width * 0.4;
      const isCompactPill = rect.height <= 36 && radiusPx >= rect.height * 0.35;
      if (isCircular || isCompactPill) return true;
    }
  }

  return false;
}

function resolveElementRadius(style: CSSStyleDeclaration, rect: DOMRect, radiusOverride?: string): string {
  if (radiusOverride) return radiusOverride;
  const raw = style.borderRadius;
  if (raw && raw !== "0px") return raw;
  if (rect.height <= 20) return "6px";
  return "var(--radius-compact)";
}

function measureDomSlots(
  root: HTMLElement,
  radiusOverride?: string,
): MeasuredSlot[] {
  const rootRect = root.getBoundingClientRect();
  if (rootRect.width < 1 || rootRect.height < 1) return [];

  const blocks: MeasuredSlot[] = [];
  const textRects: Array<{ left: number; top: number; right: number; bottom: number; height: number }> = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (SKIP_TAGS.has(el.tagName)) return;
      if (el.dataset.skeleton === "ignore") return;

      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return;

      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;

      const isExplicitBlock = el.dataset.skeleton === "block";
      const role = el.getAttribute("role");
      const isAtomic =
        isExplicitBlock ||
        ATOMIC_TAGS.has(el.tagName) ||
        (role !== null && ATOMIC_ROLES.has(role)) ||
        (el !== root && isCompactVisualLeaf(el, style, rect));

      if (isAtomic) {
        blocks.push({
          left: Math.round((rect.left - rootRect.left) * 2) / 2,
          top: Math.round((rect.top - rootRect.top) * 2) / 2,
          width: Math.round(rect.width * 2) / 2,
          height: Math.round(rect.height * 2) / 2,
          borderRadius: resolveElementRadius(style, rect, radiusOverride),
        });
        return;
      }

      for (let i = 0; i < el.childNodes.length; i += 1) {
        walk(el.childNodes[i]);
      }
      return;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.textContent ?? "";
      const trimmedStart = value.search(/\S/);
      if (trimmedStart === -1) return;
      let trimmedEnd = value.length;
      while (trimmedEnd > trimmedStart && /\s/.test(value[trimmedEnd - 1])) {
        trimmedEnd -= 1;
      }

      const range = document.createRange();
      range.setStart(node, trimmedStart);
      range.setEnd(node, trimmedEnd);
      const clientRects = range.getClientRects();
      range.detach?.();

      for (let i = 0; i < clientRects.length; i += 1) {
        const r = clientRects[i];
        if (r.width < 2 || r.height < 2) continue;
        textRects.push({
          left: r.left - rootRect.left,
          top: r.top - rootRect.top,
          right: r.right - rootRect.left,
          bottom: r.bottom - rootRect.top,
          height: r.height,
        });
      }
    }
  };

  walk(root);

  // Merge inline text fragments that sit on the same visual line
  textRects.sort((a, b) => (Math.abs(a.top - b.top) <= 4 ? a.left - b.left : a.top - b.top));
  const mergedLines: typeof textRects = [];

  for (const current of textRects) {
    const prev = mergedLines[mergedLines.length - 1];
    if (prev) {
      const prevCenter = (prev.top + prev.bottom) / 2;
      const curCenter = (current.top + current.bottom) / 2;
      const verticalTolerance = Math.max(4, Math.min(prev.height, current.height) * 0.55);
      const horizontalGap = current.left - prev.right;
      if (Math.abs(prevCenter - curCenter) <= verticalTolerance && horizontalGap >= -4 && horizontalGap <= 18) {
        prev.left = Math.min(prev.left, current.left);
        prev.right = Math.max(prev.right, current.right);
        prev.top = Math.min(prev.top, current.top);
        prev.bottom = Math.max(prev.bottom, current.bottom);
        prev.height = prev.bottom - prev.top;
        continue;
      }
    }
    mergedLines.push({ ...current });
  }

  for (const line of mergedLines) {
    const barHeight = Math.max(10, Math.round(line.height * 0.72));
    const verticalOffset = (line.height - barHeight) / 2;
    blocks.push({
      left: Math.round(line.left * 2) / 2,
      top: Math.round((line.top + verticalOffset) * 2) / 2,
      width: Math.max(12, Math.round((line.right - line.left) * 2) / 2),
      height: barHeight,
      borderRadius: radiusOverride ?? "6px",
    });
  }

  return blocks.filter(
    (slot) =>
      slot.width >= 4 &&
      slot.height >= 4 &&
      slot.left + slot.width > 0 &&
      slot.top + slot.height > 0 &&
      slot.left < rootRect.width + 2 &&
      slot.top < rootRect.height + 2,
  );
}

function SkeletonBlock({
  animation,
  reduceMotion,
  className,
  style,
}: {
  animation: SkeletonAnimation;
  reduceMotion: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const effectiveAnimation: SkeletonAnimation = reduceMotion ? "none" : animation;

  return (
    <span
      aria-hidden="true"
      className={[
        "relative block overflow-hidden bg-[var(--surface-muted)]",
        effectiveAnimation === "pulse"
          ? "animate-[rhoe-skeleton-pulse_1.6s_ease-in-out_infinite]"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      {effectiveAnimation === "shimmer" ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-[rhoe-skeleton-shimmer_1.5s_var(--ease-standard)_infinite] bg-[linear-gradient(90deg,transparent_0%,color-mix(in_srgb,var(--surface)_68%,transparent)_50%,transparent_100%)]"
        />
      ) : null}
    </span>
  );
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  {
    loading = true,
    children,
    animation = "shimmer",
    shape = "rect",
    width,
    height,
    size,
    lines,
    lineGap = 10,
    lastLineWidth = "68%",
    radius,
    ariaLabel = "Loading",
    decorative = false,
    className,
    style,
    ...props
  },
  ref,
) {
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const contentRef = useRef<HTMLDivElement | null>(null);
  const [slots, setSlots] = useState<MeasuredSlot[] | null>(null);
  const [hadLoading, setHadLoading] = useState(loading);

  const hasChildren = children !== undefined && children !== null;
  const radiusCss = toCssLength(radius);

  const measure = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    setSlots(measureDomSlots(el, radiusCss));
  }, [radiusCss]);

  useIsomorphicLayoutEffect(() => {
    if (!hasChildren || !loading) return;
    setHadLoading(true);
    measure();

    const el = contentRef.current;
    if (!el) return;

    let rafId = requestAnimationFrame(measure);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(measure);
          })
        : null;
    resizeObserver?.observe(el);

    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(measure);
          })
        : null;
    mutationObserver?.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "data-skeleton"],
    });

    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.ready.then(() => {
        if (contentRef.current) measure();
      });
    }

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [hasChildren, loading, measure]);

  // Primitive fallback mode (no children provided)
  if (!hasChildren) {
    const isDecorative = decorative || ariaLabel === "";
    const statusA11yProps = isDecorative
      ? ({ "aria-hidden": true } as const)
      : ({ role: "status", "aria-busy": true, "aria-label": ariaLabel } as const);

    const lineCount = typeof lines === "number" && lines > 1 ? Math.floor(lines) : 1;

    if (lineCount > 1) {
      const barHeight = toCssLength(height) ?? "14px";
      const barRadius =
        radiusCss ?? (shape === "pill" ? "9999px" : "6px");

      return (
        <div
          ref={ref}
          {...statusA11yProps}
          className={["flex w-full flex-col", className].filter(Boolean).join(" ")}
          style={{ gap: lineGap, width: toCssLength(width), ...style }}
          {...props}
        >
          {Array.from({ length: lineCount }, (_, index) => {
            const isLast = index === lineCount - 1;
            return (
              <SkeletonBlock
                key={index}
                animation={animation}
                reduceMotion={reduceMotion}
                style={{
                  width: isLast ? toCssLength(lastLineWidth) : "100%",
                  height: barHeight,
                  borderRadius: barRadius,
                }}
              />
            );
          })}
        </div>
      );
    }

    const resolvedWidth =
      toCssLength(width ?? size) ?? (shape === "circle" ? "44px" : "100%");
    const resolvedHeight =
      toCssLength(height ?? size) ?? (shape === "circle" ? "44px" : "16px");
    const resolvedRadius =
      radiusCss ??
      (shape === "circle" || shape === "pill"
        ? "9999px"
        : "var(--radius-compact)");

    return (
      <div
        ref={ref}
        {...statusA11yProps}
        className={["inline-block align-middle", className].filter(Boolean).join(" ")}
        style={{
          width: resolvedWidth,
          height: resolvedHeight,
          ...style,
        }}
        {...props}
      >
        <SkeletonBlock
          animation={animation}
          reduceMotion={reduceMotion}
          className="h-full w-full"
          style={{ borderRadius: resolvedRadius }}
        />
      </div>
    );
  }

  // Auto-HTML wrapper mode — loaded state
  if (!loading) {
    if (!hadLoading || reduceMotion) {
      return (
        <div ref={ref} className={className} style={style} {...props}>
          {children}
        </div>
      );
    }

    return (
      <div ref={ref} className={className} style={style} {...props}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: motionTokens.duration.standard, ease: motionTokens.ease.enter }}
        >
          {children}
        </motion.div>
      </div>
    );
  }

  // Auto-HTML wrapper mode — loading state
  return (
    <div
      ref={ref}
      role="status"
      aria-busy="true"
      aria-label={ariaLabel}
      className={["relative", className].filter(Boolean).join(" ")}
      style={style}
      {...props}
    >
      <div
        ref={contentRef}
        aria-hidden="true"
        inert
        className="pointer-events-none select-none opacity-0"
      >
        {children}
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {slots && slots.length > 0 ? (
          slots.map((slot, index) => (
            <SkeletonBlock
              key={index}
              animation={animation}
              reduceMotion={reduceMotion}
              className="absolute"
              style={{
                left: slot.left,
                top: slot.top,
                width: slot.width,
                height: slot.height,
                borderRadius: slot.borderRadius,
              }}
            />
          ))
        ) : (
          <SkeletonBlock
            animation={animation}
            reduceMotion={reduceMotion}
            className="h-full w-full"
            style={{ borderRadius: radiusCss ?? "var(--radius-panel)" }}
          />
        )}
      </div>
    </div>
  );
});
