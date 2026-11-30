"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { MorphingText } from "../morphing-text/morphing-text";
import { RollingNumber } from "../rolling-number/rolling-number";
import { Tabs } from "../tabs/tabs";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export interface DonutChartDatum {
  label: string;
  value: number;
  /** Optional CSS color override for this slice. */
  color?: string;
}

export interface DonutChartRange {
  value: string;
  label: string;
  disabled?: boolean;
}

export type DonutChartVariant = "bordered" | "filled" | "ghost";
export type DonutChartBreakdown = "full" | "compact" | "none";
export type DonutChartBreakdownPlacement = "right" | "bottom";

export interface DonutPlotProps {
  data: readonly DonutChartDatum[];
  /** Outer diameter of the donut ring in pixels. Defaults to 220. */
  size?: number;
  /** Ring band thickness in pixels. Defaults to 28. */
  thickness?: number;
  /** Subtle corner radius on each wedge in pixels. Defaults to 4. */
  cornerRadius?: number;
  /** Resting label displayed in the center of the ring. Defaults to "Total". */
  totalLabel?: string;
  /** Override resting center value (defaults to sum of positive slice values). */
  totalValue?: number;
  /** Controlled hovered/focused slice index (for two-way sync with an external legend). */
  activeIndex?: number | null;
  /** Called whenever a slice is hovered, focused, or cleared. */
  onActiveIndexChange?: (index: number | null) => void;
  /** Locale used for center and accessible numbers. Defaults to "en-US". */
  locale?: Intl.LocalesArgument;
  /** Number formatting options for center and accessible numbers. */
  format?: Intl.NumberFormatOptions;
  /** Accessible label applied to the SVG chart. */
  ariaLabel?: string;
  className?: string;
}

export interface DonutChartProps {
  data: readonly DonutChartDatum[];
  title?: string;
  description?: string;
  /** Resting label inside the donut center. Defaults to "Total". */
  totalLabel?: string;
  /** Override resting center value (defaults to sum of slice values). */
  totalValue?: number;
  /** Visual surface treatment. Defaults to "bordered". */
  variant?: DonutChartVariant;
  /** Detail level for the category breakdown legend. Defaults to "full". */
  breakdown?: DonutChartBreakdown;
  /** Placement of the breakdown legend relative to the donut ring. Defaults to "right" for full and "bottom" for compact. */
  breakdownPlacement?: DonutChartBreakdownPlacement;
  /** Outer diameter of the donut ring in pixels. Defaults to 220. */
  size?: number;
  /** Ring band thickness in pixels. Defaults to 28. */
  thickness?: number;
  /** Subtle corner radius on each wedge in pixels. Defaults to 4. */
  cornerRadius?: number;
  /** Optional grouped range tabs shown at the top right of the card. */
  ranges?: readonly DonutChartRange[];
  range?: string;
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  locale?: Intl.LocalesArgument;
  format?: Intl.NumberFormatOptions;
  className?: string;
}

const DEFAULT_SLICE_COLORS = [
  "var(--focus)",
  "var(--info)",
  "var(--success)",
  "var(--warning)",
  "var(--danger)",
  "color-mix(in srgb, var(--focus) 55%, var(--info))",
  "color-mix(in srgb, var(--success) 55%, var(--warning))",
] as const;

const VARIANT_CLASSES: Record<DonutChartVariant, string> = {
  bordered:
    "rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-resting)] sm:p-6",
  filled:
    "rounded-[var(--radius-surface)] border border-transparent bg-[var(--surface)] p-5 shadow-none sm:p-6",
  ghost: "border-transparent bg-transparent p-0 shadow-none",
};

interface ComputedSlice {
  index: number;
  label: string;
  value: number;
  color: string;
  share: number;
  startAngle: number;
  endAngle: number;
}

function resolveSliceColor(index: number, customColor?: string) {
  return customColor ?? DEFAULT_SLICE_COLORS[index % DEFAULT_SLICE_COLORS.length];
}

function polar(cx: number, cy: number, radius: number, angle: number): [number, number] {
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

/**
 * Builds a clean geometric annular sector path with subtle rounded corners
 * (avoiding chunky semicircular stroke-linecap pills).
 */
function arcSectorPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
  cornerRadius: number,
): string {
  const sweep = endAngle - startAngle;
  if (sweep <= 0.001) return "";

  if (sweep >= Math.PI * 2 - 0.002) {
    return [
      `M ${cx} ${cy - outerR}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx} ${cy + outerR}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx} ${cy - outerR}`,
      `M ${cx} ${cy - innerR}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx} ${cy + innerR}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR}`,
      "Z",
    ].join(" ");
  }

  const band = outerR - innerR;
  const rOut = Math.max(0, Math.min(cornerRadius, band * 0.45, (sweep * outerR) * 0.35));
  const rIn = Math.max(0, Math.min(cornerRadius, band * 0.45, (sweep * innerR) * 0.35));
  const dOut = rOut / outerR;
  const dIn = rIn / innerR;

  const largeArc = sweep - dOut * 2 > Math.PI ? 1 : 0;
  const largeArcInner = sweep - dIn * 2 > Math.PI ? 1 : 0;

  const [oStartX, oStartY] = polar(cx, cy, outerR, startAngle + dOut);
  const [oEndX, oEndY] = polar(cx, cy, outerR, endAngle - dOut);
  const [oCornerEndX, oCornerEndY] = polar(cx, cy, outerR, endAngle);
  const [rEndOuterX, rEndOuterY] = polar(cx, cy, outerR - rOut, endAngle);
  const [rEndInnerX, rEndInnerY] = polar(cx, cy, innerR + rIn, endAngle);
  const [iCornerEndX, iCornerEndY] = polar(cx, cy, innerR, endAngle);
  const [iEndX, iEndY] = polar(cx, cy, innerR, endAngle - dIn);
  const [iStartX, iStartY] = polar(cx, cy, innerR, startAngle + dIn);
  const [iCornerStartX, iCornerStartY] = polar(cx, cy, innerR, startAngle);
  const [rStartInnerX, rStartInnerY] = polar(cx, cy, innerR + rIn, startAngle);
  const [rStartOuterX, rStartOuterY] = polar(cx, cy, outerR - rOut, startAngle);
  const [oCornerStartX, oCornerStartY] = polar(cx, cy, outerR, startAngle);

  return [
    `M ${oStartX.toFixed(2)} ${oStartY.toFixed(2)}`,
    `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 ${largeArc} 1 ${oEndX.toFixed(2)} ${oEndY.toFixed(2)}`,
    `Q ${oCornerEndX.toFixed(2)} ${oCornerEndY.toFixed(2)} ${rEndOuterX.toFixed(2)} ${rEndOuterY.toFixed(2)}`,
    `L ${rEndInnerX.toFixed(2)} ${rEndInnerY.toFixed(2)}`,
    `Q ${iCornerEndX.toFixed(2)} ${iCornerEndY.toFixed(2)} ${iEndX.toFixed(2)} ${iEndY.toFixed(2)}`,
    `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 ${largeArcInner} 0 ${iStartX.toFixed(2)} ${iStartY.toFixed(2)}`,
    `Q ${iCornerStartX.toFixed(2)} ${iCornerStartY.toFixed(2)} ${rStartInnerX.toFixed(2)} ${rStartInnerY.toFixed(2)}`,
    `L ${rStartOuterX.toFixed(2)} ${rStartOuterY.toFixed(2)}`,
    `Q ${oCornerStartX.toFixed(2)} ${oCornerStartY.toFixed(2)} ${oStartX.toFixed(2)} ${oStartY.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function buildSlices(data: readonly DonutChartDatum[]): { slices: ComputedSlice[]; total: number } {
  const sanitized = data.map((item, index) => ({
    index,
    label: item.label,
    value: Math.max(0, Number.isFinite(item.value) ? item.value : 0),
    color: resolveSliceColor(index, item.color),
  }));

  const total = sanitized.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return { slices: [], total: 0 };

  const positiveCount = sanitized.filter((item) => item.value > 0).length;
  // Crisp ~2.2deg uniform radial gap between adjacent wedges
  const padAngle = positiveCount > 1 ? Math.min(0.038, (Math.PI * 2) / (positiveCount * 8)) : 0;

  let cursor = -Math.PI / 2;
  const slices = sanitized.map((item) => {
    const share = item.value / total;
    const sweep = share * Math.PI * 2;
    const halfPad = item.value > 0 && positiveCount > 1 ? Math.min(padAngle / 2, sweep * 0.25) : 0;
    const startAngle = cursor + halfPad;
    const endAngle = cursor + sweep - halfPad;
    cursor += sweep;

    return {
      ...item,
      share,
      startAngle,
      endAngle,
    };
  });

  return { slices, total };
}

interface AnimatedWedgeProps {
  cx: number;
  cy: number;
  innerR: number;
  outerR: number;
  startAngle: number;
  endAngle: number;
  cornerRadius: number;
  color: string;
  isActive: boolean;
  isDimmed: boolean;
  isTabStop: boolean;
  reduceMotion: boolean;
  ariaLabel: string;
  registerRef: (el: SVGPathElement | null) => void;
  onActivate: () => void;
  onDeactivate: () => void;
  onFocusIndex: (target: "prev" | "next" | "first" | "last") => void;
}

function AnimatedWedge({
  cx,
  cy,
  innerR,
  outerR,
  startAngle,
  endAngle,
  cornerRadius,
  color,
  isActive,
  isDimmed,
  isTabStop,
  reduceMotion,
  ariaLabel,
  registerRef,
  onActivate,
  onDeactivate,
  onFocusIndex,
}: AnimatedWedgeProps) {
  const { tokens: motionTokens } = useMotionSnapshot();
  const pathRef = useRef<SVGPathElement | null>(null);
  const startMV = useMotionValue(reduceMotion ? startAngle : startAngle);
  const endMV = useMotionValue(reduceMotion ? endAngle : startAngle);
  const outerMV = useMotionValue(outerR);

  useEffect(() => {
    const updatePath = () => {
      const el = pathRef.current;
      if (!el) return;
      el.setAttribute(
        "d",
        arcSectorPath(cx, cy, innerR, outerMV.get(), startMV.get(), endMV.get(), cornerRadius),
      );
    };

    updatePath();
    const unsubStart = startMV.on("change", updatePath);
    const unsubEnd = endMV.on("change", updatePath);
    const unsubOuter = outerMV.on("change", updatePath);
    return () => {
      unsubStart();
      unsubEnd();
      unsubOuter();
    };
  }, [cornerRadius, cx, cy, endMV, innerR, outerMV, startMV]);

  useEffect(() => {
    const targetOuter = isActive ? outerR + 4 : outerR;
    if (reduceMotion) {
      startMV.jump(startAngle);
      endMV.jump(endAngle);
      outerMV.jump(targetOuter);
      return;
    }

    const c1 = animate(startMV, startAngle, motionTokens.spring.smooth);
    const c2 = animate(endMV, endAngle, motionTokens.spring.smooth);
    const c3 = animate(outerMV, targetOuter, motionTokens.spring.snappy);
    return () => {
      c1.stop();
      c2.stop();
      c3.stop();
    };
  }, [endAngle, endMV, isActive, motionTokens.spring.smooth, motionTokens.spring.snappy, outerMV, outerR, reduceMotion, startAngle, startMV]);

  return (
    <motion.path
      ref={(el) => {
        pathRef.current = el;
        registerRef(el);
      }}
      d={arcSectorPath(cx, cy, innerR, isActive ? outerR + 4 : outerR, startAngle, endAngle, cornerRadius)}
      fill={color}
      animate={{ opacity: isDimmed ? 0.34 : 1 }}
      transition={reduceMotion ? { duration: 0 } : { duration: motionTokens.duration.fast }}
      role="button"
      tabIndex={isTabStop ? 0 : -1}
      aria-label={ariaLabel}
      aria-pressed={isActive}
      className="cursor-pointer outline-none focus-visible:stroke-[var(--focus)] focus-visible:stroke-[2.5px] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2"
      onPointerEnter={onActivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          onFocusIndex("next");
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          onFocusIndex("prev");
        } else if (event.key === "Home") {
          event.preventDefault();
          onFocusIndex("first");
        } else if (event.key === "End") {
          event.preventDefault();
          onFocusIndex("last");
        } else if (event.key === "Escape") {
          onDeactivate();
        }
      }}
    />
  );
}

export function DonutPlot({
  data,
  size = 220,
  thickness = 28,
  cornerRadius = 4,
  totalLabel = "Total",
  totalValue,
  activeIndex: controlledActiveIndex,
  onActiveIndexChange,
  locale = "en-US",
  format,
  ariaLabel = "Donut chart",
  className,
}: DonutPlotProps) {
  const { preset } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [uncontrolledActiveIndex, setUncontrolledActiveIndex] = useState<number | null>(null);
  const wedgeRefs = useRef(new Map<number, SVGPathElement>());

  const activeIndex =
    controlledActiveIndex !== undefined ? controlledActiveIndex : uncontrolledActiveIndex;

  const setActive = (next: number | null) => {
    if (controlledActiveIndex === undefined) setUncontrolledActiveIndex(next);
    onActiveIndexChange?.(next);
  };

  const clampedSize = Math.max(156, size);
  const clampedThickness = Math.max(14, Math.min(thickness, clampedSize * 0.24));
  const center = clampedSize / 2;
  const outerR = center - 6;
  const innerR = outerR - clampedThickness;

  const { slices, total } = useMemo(() => buildSlices(data), [data]);
  const positiveIndices = useMemo(
    () => slices.filter((slice) => slice.value > 0).map((slice) => slice.index),
    [slices],
  );
  const tabStopIndex =
    activeIndex !== null && positiveIndices.includes(activeIndex)
      ? activeIndex
      : (positiveIndices[0] ?? 0);

  const moveWedgeFocus = (
    currentIndex: number,
    target: "prev" | "next" | "first" | "last",
  ) => {
    if (!positiveIndices.length) return;
    const pos = positiveIndices.indexOf(currentIndex);
    let nextIndex = positiveIndices[0];
    if (target === "next") {
      nextIndex = positiveIndices[(pos + 1) % positiveIndices.length];
    } else if (target === "prev") {
      nextIndex = positiveIndices[(pos - 1 + positiveIndices.length) % positiveIndices.length];
    } else if (target === "last") {
      nextIndex = positiveIndices[positiveIndices.length - 1];
    }
    setActive(nextIndex);
    wedgeRefs.current.get(nextIndex)?.focus();
  };

  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [format, locale]);

  const activeSlice =
    activeIndex !== null && slices[activeIndex] ? slices[activeIndex] : null;
  const displayValue = activeSlice ? activeSlice.value : (totalValue ?? total);
  const displayLabel = activeSlice ? activeSlice.label : totalLabel;
  const displayShare = activeSlice ? `${(activeSlice.share * 100).toFixed(1)}%` : null;

  if (!slices.length) {
    return (
      <div
        className={[
          "grid place-items-center text-sm text-[var(--text-secondary)]",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        style={{ width: clampedSize, height: clampedSize }}
      >
        No data available
      </div>
    );
  }

  return (
    <div
      className={["relative inline-grid shrink-0 place-items-center", className]
        .filter(Boolean)
        .join(" ")}
      style={{ width: clampedSize, height: clampedSize }}
      onPointerLeave={() => setActive(null)}
    >
      <svg
        width={clampedSize}
        height={clampedSize}
        viewBox={`0 0 ${clampedSize} ${clampedSize}`}
        className="block overflow-visible"
        role="group"
        aria-label={ariaLabel}
      >
        {slices.map((slice) => {
          if (slice.value <= 0) return null;
          const isActive = activeIndex === slice.index;
          const isDimmed = activeIndex !== null && !isActive;

          return (
            <AnimatedWedge
              key={slice.index}
              cx={center}
              cy={center}
              innerR={innerR}
              outerR={outerR}
              startAngle={slice.startAngle}
              endAngle={slice.endAngle}
              cornerRadius={cornerRadius}
              color={slice.color}
              isActive={isActive}
              isDimmed={isDimmed}
              isTabStop={slice.index === tabStopIndex}
              reduceMotion={reduceMotion}
              ariaLabel={`${slice.label}: ${formatter.format(slice.value)} (${(slice.share * 100).toFixed(1)}%)`}
              registerRef={(el) => {
                if (el) wedgeRefs.current.set(slice.index, el);
                else wedgeRefs.current.delete(slice.index);
              }}
              onActivate={() => setActive(slice.index)}
              onDeactivate={() => setActive(null)}
              onFocusIndex={(target) => moveWedgeFocus(slice.index, target)}
            />
          );
        })}
      </svg>

      {/* Center readout: total at rest, active slice value, label & share on hover/focus */}
      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
        style={{ padding: clampedThickness + 16 }}
      >
        <span className="max-w-full truncate text-xs [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]">
          <MorphingText value={displayLabel} />
        </span>
        <span className="mt-0.5 text-xl leading-tight [font-weight:var(--font-weight-bold)] tracking-[-0.03em] tabular-nums text-[var(--text)] sm:text-2xl">
          <RollingNumber value={displayValue} locale={locale} format={format} />
        </span>
        <span className="mt-1 inline-flex h-4 items-center text-[11px] [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text-secondary)]">
          {displayShare ? <MorphingText value={displayShare} /> : null}
        </span>
      </div>
    </div>
  );
}

export function DonutChart({
  data,
  title,
  description,
  totalLabel = "Total",
  totalValue,
  variant = "bordered",
  breakdown = "full",
  breakdownPlacement,
  size = 220,
  thickness = 28,
  cornerRadius = 4,
  ranges,
  range,
  defaultRange,
  onRangeChange,
  locale = "en-US",
  format,
  className,
}: DonutChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [format, locale]);

  const items = useMemo(() => {
    const clean = data.map((item, index) => ({
      index,
      label: item.label,
      value: Math.max(0, Number.isFinite(item.value) ? item.value : 0),
      color: resolveSliceColor(index, item.color),
    }));
    const total = clean.reduce((sum, item) => sum + item.value, 0);
    return {
      total,
      entries: clean.map((item) => ({
        ...item,
        share: total > 0 ? item.value / total : 0,
      })),
    };
  }, [data]);

  const hasHeader = Boolean(title || description || ranges?.length);
  const resolvedPlacement: DonutChartBreakdownPlacement =
    breakdownPlacement ?? (breakdown === "compact" ? "bottom" : "right");
  const showBreakdown = breakdown !== "none" && items.entries.length > 0;
  const isRightLayout = showBreakdown && resolvedPlacement === "right";

  return (
    <figure
      className={["w-full text-[var(--text)]", VARIANT_CLASSES[variant], className]
        .filter(Boolean)
        .join(" ")}
    >
      {hasHeader && (
        <figcaption className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h3 className="text-base [font-weight:var(--font-weight-bold)] tracking-[-0.02em] text-[var(--text)] sm:text-lg">
                {title}
              </h3>
            )}
            {description && (
              <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
                {description}
              </p>
            )}
          </div>
          {ranges?.length ? (
            <Tabs
              items={ranges.map((item) => ({ ...item, content: null }))}
              value={range}
              defaultValue={defaultRange}
              variant="grouped"
              ariaLabel="Chart range"
              className="shrink-0"
              panelClassName="hidden"
              onValueChange={onRangeChange}
            />
          ) : null}
        </figcaption>
      )}

      {items.total > 0 ? (
        <div
          className={[
            "flex w-full items-center justify-center gap-6",
            isRightLayout ? "flex-col sm:flex-row sm:items-center sm:gap-8" : "flex-col",
          ].join(" ")}
        >
          <DonutPlot
            data={data}
            size={size}
            thickness={thickness}
            cornerRadius={cornerRadius}
            totalLabel={totalLabel}
            totalValue={totalValue}
            activeIndex={activeIndex}
            onActiveIndexChange={setActiveIndex}
            locale={locale}
            format={format}
            ariaLabel={title ? `${title} donut chart` : "Donut chart"}
          />

          {showBreakdown && breakdown === "full" ? (
            <ul
              className={[
                "m-0 flex w-full list-none flex-col divide-y divide-[color-mix(in_srgb,var(--border)_55%,transparent)] p-0",
                isRightLayout ? "min-w-0 flex-1" : "border-t border-[color-mix(in_srgb,var(--border)_55%,transparent)] pt-1",
              ].join(" ")}
              onPointerLeave={() => setActiveIndex(null)}
            >
              {items.entries.map((entry) => {
                const isActive = activeIndex === entry.index;
                const isDimmed = activeIndex !== null && !isActive;

                return (
                  <li key={`${entry.label}-${entry.index}`}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onPointerEnter={() => setActiveIndex(entry.index)}
                      onFocus={() => setActiveIndex(entry.index)}
                      onBlur={() => setActiveIndex(null)}
                      className={[
                        "flex w-full items-center justify-between gap-3 rounded-[var(--radius-item)] border border-transparent px-2.5 py-2.5 text-left transition-[background-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
                        isActive && "bg-[var(--surface-muted)]",
                        isDimmed && "opacity-45",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="size-2.5 shrink-0 rounded-[3px]"
                          style={{ background: entry.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-sm [font-weight:var(--font-weight-medium)] text-[var(--text)]">
                          {entry.label}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-baseline gap-3 tabular-nums">
                        <span className="text-sm [font-weight:var(--font-weight-semibold)] text-[var(--text)]">
                          <RollingNumber
                            value={entry.value}
                            locale={locale}
                            format={format}
                            aria-live="off"
                          />
                        </span>
                        <span className="w-11 text-right text-xs text-[var(--text-secondary)]">
                          {(entry.share * 100).toFixed(1)}%
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {showBreakdown && breakdown === "compact" ? (
            <ul
              className={[
                "m-0 flex list-none flex-wrap gap-2 p-0",
                isRightLayout
                  ? "min-w-0 flex-1 content-center justify-start"
                  : "w-full justify-center",
              ].join(" ")}
              onPointerLeave={() => setActiveIndex(null)}
            >
              {items.entries.map((entry) => {
                const isActive = activeIndex === entry.index;
                const isDimmed = activeIndex !== null && !isActive;

                return (
                  <li key={`${entry.label}-${entry.index}`}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onPointerEnter={() => setActiveIndex(entry.index)}
                      onFocus={() => setActiveIndex(entry.index)}
                      onBlur={() => setActiveIndex(null)}
                      className={[
                        "inline-flex items-center gap-2 rounded-[var(--radius-control)] border px-2.5 py-1.5 text-xs transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
                        isActive
                          ? "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)]"
                          : "border-[var(--border)] bg-transparent text-[var(--text-secondary)] hover:text-[var(--text)]",
                        isDimmed && "opacity-45",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span
                        className="size-2 shrink-0 rounded-[2px]"
                        style={{ background: entry.color }}
                        aria-hidden="true"
                      />
                      <span className="[font-weight:var(--font-weight-medium)] text-[var(--text)]">
                        {entry.label}
                      </span>
                      <span className="tabular-nums text-[var(--text-secondary)]">
                        {Math.round(entry.share * 100)}%
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="grid min-h-56 place-items-center text-sm text-[var(--text-secondary)]">
          No data available
        </div>
      )}

      <ul className="sr-only">
        {items.entries.map((entry) => (
          <li key={`${entry.label}-${entry.index}`}>
            {entry.label}: {formatter.format(entry.value)} ({(entry.share * 100).toFixed(1)}%)
          </li>
        ))}
      </ul>
    </figure>
  );
}
