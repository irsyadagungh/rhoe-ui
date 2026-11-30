"use client";

import { type PointerEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { MorphingText } from "../morphing-text/morphing-text";
import { RollingNumber } from "../rolling-number/rolling-number";
import { Tabs } from "../tabs/tabs";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export interface LineChartDatum {
  label: string;
  value: number;
}

export interface LineChartRange {
  value: string;
  label: string;
  disabled?: boolean;
}

export type LineChartDeltaTone = "positive" | "negative" | "neutral";
export type LineChartMetricMode = "sum" | "average" | "latest";
export type LineChartVariant = "bordered" | "filled" | "ghost";

export interface LinePlotActivePoint {
  current: LineChartDatum;
  comparison: LineChartDatum | null;
}

export interface LinePlotProps {
  data: readonly LineChartDatum[];
  /** Optional previous-period series rendered as a soft dashed comparison curve. */
  comparisonData?: readonly LineChartDatum[];
  /** Label shown for the comparison series in the tooltip and accessible summary. Defaults to "Previous period". */
  comparisonLabel?: string;
  ariaLabel?: string;
  height?: number;
  showAverage?: boolean;
  averageLabel?: string;
  showTooltip?: boolean;
  domain?: readonly [number, number];
  windowSize?: number;
  advanceDuration?: number;
  spikeThreshold?: number;
  spikeColor?: string;
  locale?: Intl.LocalesArgument;
  format?: Intl.NumberFormatOptions;
  onActivePointChange?: (point: LinePlotActivePoint | null) => void;
  className?: string;
}

export interface LineChartProps {
  data: readonly LineChartDatum[];
  /** Optional previous-period comparison series aligned index-for-index with `data`. */
  comparisonData?: readonly LineChartDatum[];
  /** Label for the previous-period comparison series. Defaults to "Previous period". */
  comparisonLabel?: string;
  /** Label for the current series shown in the compact legend when comparisonData is set. Defaults to "Current". */
  currentLabel?: string;
  title?: string;
  description?: string;
  /** Override resting top-left KPI value. Defaults to sum/average/latest of visible points when header is shown. */
  metric?: number;
  /** How the resting top-left value is computed when `metric` is omitted. Defaults to "sum". */
  metricMode?: LineChartMetricMode;
  /** Resting label above the top-left metric (defaults to `title` or "Total"). Morphs to the hovered point's label on hover. */
  metricLabel?: string;
  /** Optional delta pill displayed next to the resting metric (auto-calculated from comparisonData when omitted). */
  delta?: string;
  /** Semantic tone for the delta pill. Defaults to automatic when comparisonData is set, otherwise "positive". */
  deltaTone?: LineChartDeltaTone;
  /** Number format used for the top-left readout (falls back to `format`). */
  metricFormat?: Intl.NumberFormatOptions;
  /** Explicitly toggle the top-left interactive total readout. Defaults to true when title, metric, or delta is provided. */
  showMetric?: boolean;
  /** Visual surface treatment. Defaults to "bordered" when header is present, or "ghost" without header. */
  variant?: LineChartVariant;
  /** Show the floating hover tooltip above the curve. Defaults to true. */
  showTooltip?: boolean;
  height?: number;
  showAverage?: boolean;
  averageLabel?: string;
  ranges?: readonly LineChartRange[];
  range?: string;
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  domain?: readonly [number, number];
  windowSize?: number;
  advanceDuration?: number;
  spikeThreshold?: number;
  spikeColor?: string;
  locale?: Intl.LocalesArgument;
  format?: Intl.NumberFormatOptions;
  className?: string;
}

const WIDTH = 720;
const PADDING = { top: 28, right: 28, bottom: 38, left: 58 };

const DELTA_TONE_CLASSES: Record<LineChartDeltaTone, string> = {
  positive: "bg-[var(--success-surface)] text-[var(--success-surface-foreground)]",
  negative: "bg-[var(--danger-surface)] text-[var(--danger-surface-foreground)]",
  neutral: "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
};

const VARIANT_CLASSES: Record<LineChartVariant, string> = {
  bordered:
    "rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-resting)] sm:p-6",
  /* BACKUP: filled: "rounded-[var(--radius-surface)] border border-transparent bg-[var(--surface-muted)] p-5 shadow-none sm:p-6", */
  filled:
    "rounded-[var(--radius-surface)] border border-transparent bg-[var(--surface)] p-5 shadow-none sm:p-6",
  ghost: "border-transparent bg-transparent p-0 shadow-none",
};

function smoothPath(points: readonly [number, number][]) {
  if (points.length < 2) return points.length ? `M ${points[0][0]} ${points[0][1]}` : "";

  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index];
    const before = points[index - 1] ?? previous;
    const after = points[index + 2] ?? point;
    const firstControlX = previous[0] + (point[0] - before[0]) / 6;
    const firstControlY = previous[1] + (point[1] - before[1]) / 6;
    const secondControlX = point[0] - (after[0] - previous[0]) / 6;
    const secondControlY = point[1] - (after[1] - previous[1]) / 6;
    return `${path} C ${firstControlX} ${firstControlY}, ${secondControlX} ${secondControlY}, ${point[0]} ${point[1]}`;
  }, `M ${points[0][0]} ${points[0][1]}`);
}

function smoothYAt(points: readonly [number, number][], index: number, progress: number) {
  const start = points[index];
  const end = points[index + 1] ?? start;
  const before = points[index - 1] ?? start;
  const after = points[index + 2] ?? end;
  const controlOne = start[1] + (end[1] - before[1]) / 6;
  const controlTwo = end[1] - (after[1] - start[1]) / 6;
  const inverse = 1 - progress;
  return (
    inverse ** 3 * start[1]
    + 3 * inverse ** 2 * progress * controlOne
    + 3 * inverse * progress ** 2 * controlTwo
    + progress ** 3 * end[1]
  );
}

const MORPH_SAMPLES = 48;

function resampledSmoothPath(points: readonly [number, number][], samples = MORPH_SAMPLES): string {
  if (!points.length) return "";
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x.toFixed(2)} ${y.toFixed(2)}` + ` L ${x.toFixed(2)} ${y.toFixed(2)}`.repeat(samples);
  }
  const startX = points[0][0];
  const endX = points[points.length - 1][0];
  const segments = points.length - 1;
  let path = "";
  for (let step = 0; step <= samples; step += 1) {
    const ratio = step / samples;
    const position = ratio * segments;
    const segIndex = Math.min(segments - 1, Math.floor(position));
    const progress = position - segIndex;
    const x = startX + (endX - startX) * ratio;
    const y = smoothYAt(points, segIndex, progress);
    path += step === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return path;
}

function computeDelta(current: number, previous: number): { label: string; tone: LineChartDeltaTone } | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(pct * 10) / 10;
  if (rounded === 0) return { label: "0%", tone: "neutral" };
  return {
    label: `${rounded > 0 ? "+" : ""}${rounded.toFixed(1)}%`,
    tone: rounded > 0 ? "positive" : "negative",
  };
}

function aggregateSeries(
  series: readonly LineChartDatum[],
  metricMode: LineChartMetricMode,
  windowSize?: number,
): number {
  if (!series.length) return 0;
  const visibleCount = Math.min(Math.max(2, windowSize ?? series.length), series.length);
  const slice = series.slice(Math.max(0, series.length - visibleCount));
  if (metricMode === "latest") return slice.at(-1)?.value ?? 0;
  const sum = slice.reduce((total, item) => total + item.value, 0);
  if (metricMode === "average") return sum / slice.length;
  return sum;
}

export function LinePlot({
  data,
  comparisonData,
  comparisonLabel = "Previous period",
  ariaLabel = "Line chart; use left and right arrow keys to explore values",
  height = 320,
  showAverage = true,
  averageLabel = "Average",
  showTooltip = true,
  domain,
  windowSize,
  advanceDuration = 1,
  spikeThreshold,
  spikeColor = "var(--danger)",
  locale = "en-US",
  format,
  onActivePointChange,
  className,
}: LinePlotProps) {
  const gradientId = useId().replaceAll(":", "");
  const spikeClipId = `${gradientId}-spike`;
  const plotClipId = `${gradientId}-plot`;
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [hasComparisonDot, setHasComparisonDot] = useState(false);
  const activeIndexRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const guideXMV = useMotionValue(PADDING.left);
  const activeYMV = useMotionValue(PADDING.top);
  const compYMV = useMotionValue(PADDING.top);
  const tooltipXMV = useMotionValue(0);
  const tooltipYMV = useMotionValue(0);
  const tooltipXSpring = useSpring(tooltipXMV, { stiffness: 520, damping: 38, mass: 0.35 });
  const tooltipYSpring = useSpring(tooltipYMV, { stiffness: 520, damping: 38, mass: 0.35 });
  const guideTransform = useMotionTemplate`translate3d(${guideXMV}px, 0px, 0px)`;
  const activeDotTransform = useMotionTemplate`translate3d(${guideXMV}px, ${activeYMV}px, 0px)`;
  const compDotTransform = useMotionTemplate`translate3d(${guideXMV}px, ${compYMV}px, 0px)`;
  const tooltipTransform = useMotionTemplate`translate3d(${tooltipXSpring}px, ${tooltipYSpring}px, 0px)`;
  const chartHeight = Math.max(220, height);
  const [measuredWidth, setMeasuredWidth] = useState(WIDTH);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const measure = () => {
      const next = Math.round(node.clientWidth);
      if (next > PADDING.left + PADDING.right + 40) {
        setMeasuredWidth((current) => (current === next ? current : next));
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const chart = useMemo(() => {
    if (!data.length) return null;
    const visibleCount = Math.min(Math.max(2, windowSize ?? data.length), data.length);
    const visibleStart = Math.max(0, data.length - visibleCount);
    const values = data.slice(visibleStart).map(({ value }) => value);
    const comparisonValues =
      comparisonData?.slice(visibleStart, visibleStart + visibleCount).map(({ value }) => value) ?? [];
    const allValues = [...values, ...comparisonValues];
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const rawMin = domain?.[0] ?? Math.min(...allValues, average);
    const rawMax = domain?.[1] ?? Math.max(...allValues, average);
    const span = rawMax - rawMin || Math.max(Math.abs(rawMax), 1);
    const min = domain ? rawMin : rawMin - span * 0.16;
    const max = domain ? rawMax : rawMax + span * 0.16;
    const innerWidth = measuredWidth - PADDING.left - PADDING.right;
    const innerHeight = chartHeight - PADDING.top - PADDING.bottom;
    const slots = Math.max(1, (windowSize ?? data.length) - 1);
    const step = innerWidth / slots;
    const x = (index: number) => PADDING.left + (data.length === 1 ? innerWidth / 2 : index * step);
    const y = (value: number) => PADDING.top + ((max - value) / (max - min)) * innerHeight;
    const points = data.map(({ value }, index) => [x(index), y(value)] as [number, number]);
    const comparisonPoints = comparisonData?.length
      ? comparisonData.slice(0, data.length).map(({ value }, index) => [x(index), y(value)] as [number, number])
      : null;
    const offset = windowSize ? Math.max(0, data.length - windowSize) * step : 0;
    const ticks = [max, (max + min) / 2, min];
    const path = windowSize ? smoothPath(points) : resampledSmoothPath(points);
    const comparisonPath = comparisonPoints
      ? (windowSize ? smoothPath(comparisonPoints) : resampledSmoothPath(comparisonPoints))
      : null;
    const lastX = (points.at(-1)?.[0] ?? PADDING.left).toFixed(2);
    const firstX = (points[0]?.[0] ?? PADDING.left).toFixed(2);
    const baselineY = (chartHeight - PADDING.bottom).toFixed(2);
    const areaPath = `${path} L ${lastX} ${baselineY} L ${firstX} ${baselineY} Z`;
    const spikeY =
      spikeThreshold === undefined
        ? null
        : Math.max(PADDING.top, Math.min(chartHeight - PADDING.bottom, y(spikeThreshold)));
    return {
      areaPath,
      average,
      averageY: y(average),
      comparisonPath,
      comparisonPoints,
      innerHeight,
      innerWidth,
      max,
      min,
      offset,
      path,
      points,
      spikeY,
      ticks,
      visibleCount,
      visibleStart,
    };
  }, [chartHeight, comparisonData, data, domain, measuredWidth, spikeThreshold, windowSize]);

  const setActive = (nextIndex: number | null) => {
    activeIndexRef.current = nextIndex;
    setActiveIndex((prev) => {
      if (prev === nextIndex) return prev;
      return nextIndex;
    });
    if (nextIndex === null || !data[nextIndex]) {
      setHasComparisonDot(false);
      onActivePointChange?.(null);
      return;
    }
    onActivePointChange?.({
      current: data[nextIndex],
      comparison: comparisonData?.[nextIndex] ?? null,
    });
  };

  const syncScrubAt = (nextGuideX: number, bounds: DOMRect) => {
    if (!chart) return;
    const clampedGuideX = Math.max(PADDING.left, Math.min(measuredWidth - PADDING.right, nextGuideX));
    const hoverPosition = Math.max(
      0,
      Math.min(
        chart.visibleCount - 1,
        ((clampedGuideX - PADDING.left) / chart.innerWidth) * (chart.visibleCount - 1),
      ),
    );
    const hoverSegment = Math.max(0, Math.min(chart.visibleCount - 2, Math.floor(hoverPosition)));
    const progress = hoverPosition - hoverSegment;
    const activeY = smoothYAt(chart.points, chart.visibleStart + hoverSegment, progress);
    const compPointValid =
      Boolean(chart.comparisonPoints) &&
      chart.comparisonPoints!.length > chart.visibleStart + hoverSegment;
    const compY = compPointValid
      ? smoothYAt(chart.comparisonPoints!, chart.visibleStart + hoverSegment, progress)
      : activeY;

    const resolved = chart.visibleStart + Math.round(hoverPosition);
    const hasCompTooltip = Boolean(comparisonData?.[resolved]);
    const isInitialEntry = activeIndexRef.current === null;

    const dotPxX = PADDING.left + ((clampedGuideX - PADDING.left) / chart.innerWidth) * bounds.width;
    const containerWidth = containerRef.current?.clientWidth ?? (PADDING.left + bounds.width + PADDING.right);
    const tooltipW = tooltipRef.current?.offsetWidth || (hasCompTooltip ? 172 : 124);
    const tooltipH = tooltipRef.current?.offsetHeight || (hasCompTooltip ? 78 : 54);
    const gap = 16;
    const fitsRight = dotPxX + gap + tooltipW <= containerWidth - 8;
    const nextTooltipX = fitsRight
      ? dotPxX + gap
      : Math.max(8, dotPxX - gap - tooltipW);
    const nextTooltipY = Math.max(
      8,
      Math.min(chartHeight - PADDING.bottom - tooltipH, activeY - tooltipH / 2),
    );

    guideXMV.set(clampedGuideX);
    activeYMV.set(activeY);
    compYMV.set(compY);
    if (isInitialEntry || reduceMotion) {
      tooltipXMV.jump(nextTooltipX);
      tooltipYMV.jump(nextTooltipY);
      tooltipXSpring.jump(nextTooltipX);
      tooltipYSpring.jump(nextTooltipY);
    } else {
      tooltipXMV.set(nextTooltipX);
      tooltipYMV.set(nextTooltipY);
    }

    setHasComparisonDot(compPointValid);
    setActive(resolved);
  };

  const selectNearest = (event: PointerEvent<SVGSVGElement>) => {
    if (!chart || data.length < 2) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const cursorX = event.clientX - bounds.left;
    const position = PADDING.left + (cursorX / bounds.width) * chart.innerWidth;
    syncScrubAt(position, bounds);
  };

  const resolvedIndex = activeIndex ?? 0;

  if (!chart) {
    return (
      <div className="grid min-h-56 place-items-center text-sm text-[var(--text-secondary)]">
        No data available
      </div>
    );
  }

  return (
    <div ref={containerRef} className={["relative w-full", className].filter(Boolean).join(" ")}>
      <svg
        className="block touch-none overflow-visible"
        style={{
          height: chartHeight,
          marginLeft: PADDING.left,
          width: `calc(100% - ${PADDING.left + PADDING.right}px)`,
        }}
        viewBox={`${PADDING.left} 0 ${chart.innerWidth} ${chartHeight}`}
        preserveAspectRatio="none"
        role="img"
        tabIndex={0}
        aria-label={ariaLabel}
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const first = chart.visibleStart;
          const last = first + chart.visibleCount - 1;
          const next =
            event.key === "Home"
              ? first
              : event.key === "End"
                ? last
                : Math.max(first, Math.min(last, (activeIndex ?? first) + (event.key === "ArrowRight" ? 1 : -1)));
          const local = next - first;
          const x = PADDING.left + (local / Math.max(1, chart.visibleCount - 1)) * chart.innerWidth;
          const bounds = event.currentTarget.getBoundingClientRect();
          syncScrubAt(x, bounds);
        }}
        onBlur={() => setActive(null)}
        onPointerMove={selectNearest}
        onPointerLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--focus)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--focus)" stopOpacity="0" />
          </linearGradient>
          {chart.spikeY !== null && (
            <clipPath id={spikeClipId} clipPathUnits="userSpaceOnUse">
              <rect
                x="0"
                y={PADDING.top}
                width={(chart.points.at(-1)?.[0] ?? measuredWidth) + PADDING.right}
                height={Math.max(0, chart.spikeY - PADDING.top)}
              />
            </clipPath>
          )}
          <clipPath id={plotClipId} clipPathUnits="userSpaceOnUse">
            <rect x={PADDING.left} y={PADDING.top} width={chart.innerWidth} height={chart.innerHeight} />
          </clipPath>
        </defs>

        {[0, 0.5, 1].map((ratio) => {
          const y = PADDING.top + chart.innerHeight * ratio;
          return (
            <line
              key={ratio}
              x1={PADDING.left}
              x2={measuredWidth - PADDING.right}
              y1={y}
              y2={y}
              stroke="var(--border)"
              strokeOpacity="0.72"
            />
          );
        })}

        {showAverage && (
          <g>
            <motion.line
              x1={PADDING.left}
              x2={measuredWidth - PADDING.right}
              initial={false}
              animate={{ y1: chart.averageY, y2: chart.averageY }}
              transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
              stroke="var(--text-secondary)"
              strokeDasharray="5 7"
              strokeOpacity="0.52"
            />
          </g>
        )}

        <g clipPath={`url(#${plotClipId})`}>
          <motion.g
            key={windowSize ?? "static"}
            initial={false}
            animate={{ transform: `translate3d(${-chart.offset}px, 0px, 0px)` }}
            transition={reduceMotion ? { duration: 0 } : { duration: advanceDuration, ease: "linear" }}
          >
            {chart.comparisonPath ? (
              <motion.path
                initial={false}
                animate={{ d: chart.comparisonPath }}
                transition={windowSize || reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
                fill="none"
                stroke="var(--text-secondary)"
                strokeOpacity="0.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.25"
                pointerEvents="none"
              />
            ) : null}

            <motion.path
              initial={false}
              animate={{ d: chart.areaPath }}
              transition={windowSize || reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
              fill={`url(#${gradientId})`}
              pointerEvents="none"
            />
            <motion.path
              initial={false}
              animate={{ d: chart.path }}
              transition={windowSize || reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
              fill="none"
              stroke="var(--focus)"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3"
              pointerEvents="none"
            />
            {chart.spikeY !== null && (
              <motion.path
                initial={false}
                animate={{ d: chart.path }}
                transition={windowSize || reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
                fill="none"
                stroke={spikeColor}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
                clipPath={`url(#${spikeClipId})`}
                pointerEvents="none"
              />
            )}
          </motion.g>
        </g>

        {activeIndex !== null && (
          <g pointerEvents="none">
            <motion.g style={{ transform: guideTransform }}>
              <line
                x1="0"
                x2="0"
                y1={PADDING.top}
                y2={chartHeight - PADDING.bottom}
                stroke="var(--text-secondary)"
                strokeDasharray="3 6"
                strokeOpacity="0.42"
              />
            </motion.g>
            {hasComparisonDot ? (
              <motion.g style={{ transform: compDotTransform }}>
                <circle
                  cx="0"
                  cy="0"
                  r="5.5"
                  fill="var(--surface)"
                  stroke="var(--text-secondary)"
                  strokeOpacity="0.75"
                  strokeWidth="2.5"
                />
              </motion.g>
            ) : null}
            <motion.g style={{ transform: activeDotTransform }}>
              <circle cx="0" cy="0" r="7" fill="var(--surface)" stroke="var(--focus)" strokeWidth="3" />
            </motion.g>
          </g>
        )}
      </svg>

      {/* Keep animated HTML outside SVG: foreignObject can misplace transformed
          descendants in WebKit. Both layers use the same plot coordinates. */}
      <div className="pointer-events-none absolute inset-0 text-xs text-[var(--text-secondary)]">
        {chart.ticks.map((tick, index) => (
          <div
            key={index}
            className="absolute left-0 flex h-5 items-center justify-end"
            style={{
              top: PADDING.top + (chart.innerHeight * index) / 2 - 10,
              width: PADDING.left - 10,
            }}
          >
            <RollingNumber value={tick} locale={locale} format={format} aria-live="off" />
          </div>
        ))}

        {showAverage && (
          <motion.div
            className="absolute top-0 flex h-6 items-center justify-end gap-1 whitespace-nowrap"
            style={{ right: PADDING.right }}
            initial={false}
            animate={{ transform: `translateY(${chart.averageY - 25}px)` }}
            transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
          >
            <MorphingText value={averageLabel} />
            <span>·</span>
            <RollingNumber value={chart.average} locale={locale} format={format} aria-live="off" />
          </motion.div>
        )}

        <div className="absolute inset-y-0" style={{ left: PADDING.left, right: PADDING.right }}>
          {data.map((datum, index) => {
            if (index < chart.visibleStart) return null;
            const localIndex = index - chart.visibleStart;
            const labelStep = Math.max(1, Math.round((chart.visibleCount - 1) / 6));
            const showLabel = chart.visibleCount <= 7 || localIndex % labelStep === 0 || index === data.length - 1;
            return showLabel ? (
              <div
                key={localIndex}
                className={[
                  "absolute flex h-5 w-[88px] items-center",
                  localIndex === 0 ? "justify-start" : index === data.length - 1 ? "justify-end" : "justify-center",
                ].join(" ")}
                style={{
                  left: `${((chart.points[localIndex][0] - PADDING.left) / chart.innerWidth) * 100}%`,
                  top: chartHeight - 28,
                  transform:
                    localIndex === 0 ? "none" : index === data.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
                }}
              >
                <MorphingText value={datum.label} aria-live="off" className="max-w-full overflow-hidden" />
              </div>
            ) : null;
          })}
        </div>
      </div>

      {showTooltip && activeIndex !== null && data[resolvedIndex] && (
        <motion.div
          ref={tooltipRef}
          className="pointer-events-none absolute top-0 left-0 z-10 min-w-28 rounded-[var(--radius-item)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left text-xs text-[var(--text)] shadow-[var(--shadow-floating)]"
          style={{ transform: tooltipTransform }}
        >
          <MorphingText value={data[resolvedIndex].label} aria-live="off" className="block text-[var(--text-secondary)]" />
          <strong className="mt-0.5 block text-sm [font-weight:var(--font-weight-bold)] tabular-nums">
            <RollingNumber value={data[resolvedIndex].value} locale={locale} format={format} aria-live="off" />
          </strong>
          {comparisonData?.[resolvedIndex] ? (
            <div className="mt-1 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
              <span className="truncate">{comparisonLabel}</span>
              <RollingNumber
                value={comparisonData[resolvedIndex].value}
                locale={locale}
                format={format}
                aria-live="off"
              />
            </div>
          ) : null}
        </motion.div>
      )}
    </div>
  );
}

export function LineChart({
  data,
  comparisonData,
  comparisonLabel = "Previous period",
  currentLabel = "Current",
  title,
  description,
  metric,
  metricMode = "sum",
  metricLabel,
  delta,
  deltaTone,
  metricFormat,
  showMetric,
  variant,
  showTooltip = true,
  height = 320,
  showAverage = true,
  averageLabel = "Average",
  ranges,
  range,
  defaultRange,
  onRangeChange,
  domain,
  windowSize,
  advanceDuration = 1,
  spikeThreshold,
  spikeColor = "var(--danger)",
  locale = "en-US",
  format,
  className,
}: LineChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<LinePlotActivePoint | null>(null);
  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [format, locale]);

  const computedMetric = useMemo(
    () => aggregateSeries(data, metricMode, windowSize),
    [data, metricMode, windowSize],
  );
  const computedComparisonMetric = useMemo(
    () => (comparisonData?.length ? aggregateSeries(comparisonData, metricMode, windowSize) : null),
    [comparisonData, metricMode, windowSize],
  );

  const hasMetric = showMetric ?? Boolean(title || metric !== undefined || delta || comparisonData?.length);
  const hasHeader = Boolean(title || description || hasMetric || delta || ranges?.length);
  const restingMetric = metric ?? computedMetric;
  const activeValue = hoveredPoint ? hoveredPoint.current.value : restingMetric;
  const restingLabel = metricLabel ?? title ?? "Total";
  const activeLabel = hoveredPoint ? hoveredPoint.current.label : restingLabel;

  const hoveredDelta =
    hoveredPoint?.comparison
      ? computeDelta(hoveredPoint.current.value, hoveredPoint.comparison.value)
      : null;
  const restingAutoDelta =
    computedComparisonMetric !== null ? computeDelta(restingMetric, computedComparisonMetric) : null;

  const activeDeltaLabel = hoveredPoint
    ? hoveredDelta?.label ?? null
    : (delta ?? restingAutoDelta?.label ?? null);
  const activeDeltaTone: LineChartDeltaTone = hoveredPoint
    ? (hoveredDelta?.tone ?? "neutral")
    : (deltaTone ?? restingAutoDelta?.tone ?? "positive");

  const resolvedVariant: LineChartVariant = variant ?? (hasHeader ? "bordered" : "ghost");

  return (
    <figure
      className={[
        "w-full text-[var(--text)]",
        VARIANT_CLASSES[resolvedVariant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {hasHeader && (
        <figcaption className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            {hasMetric ? (
              <>
                <h3 className="text-sm [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]">
                  <MorphingText value={activeLabel} />
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                  <span className="text-2xl leading-none [font-weight:var(--font-weight-bold)] tracking-[-0.03em] tabular-nums sm:[font-size:calc(1.75rem*var(--font-scale))]">
                    <RollingNumber
                      value={activeValue}
                      locale={locale}
                      format={hoveredPoint ? format : (metricFormat ?? format)}
                    />
                  </span>
                  {activeDeltaLabel ? (
                    <span
                      className={[
                        "inline-flex items-center rounded-[var(--radius-subtle)] px-2 py-0.5 text-xs [font-weight:var(--font-weight-semibold)] tabular-nums",
                        DELTA_TONE_CLASSES[activeDeltaTone],
                      ].join(" ")}
                    >
                      <MorphingText value={activeDeltaLabel} />
                    </span>
                  ) : null}
                </div>
              </>
            ) : (
              title && (
                <h3 className="text-lg [font-weight:var(--font-weight-bold)] tracking-[-0.02em] text-[var(--text)]">
                  {title}
                </h3>
              )
            )}
            {description && (
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{description}</p>
            )}
            {comparisonData?.length ? (
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[2.5px] w-3.5 rounded-full bg-[var(--focus)]" aria-hidden="true" />
                  <span>{currentLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0 w-3.5 border-t-2 border-dashed border-[var(--text-secondary)] opacity-65"
                    aria-hidden="true"
                  />
                  <span>{comparisonLabel}</span>
                </span>
              </div>
            ) : null}
          </div>
          {ranges?.length ? (
            <Tabs
              items={ranges.map((item) => ({ ...item, content: null }))}
              value={range}
              defaultValue={defaultRange}
              variant="grouped"
              ariaLabel="Chart range"
              panelClassName="hidden"
              onValueChange={onRangeChange}
            />
          ) : null}
        </figcaption>
      )}

      <LinePlot
        data={data}
        comparisonData={comparisonData}
        comparisonLabel={comparisonLabel}
        ariaLabel={
          title
            ? `${title} line chart; use left and right arrow keys to explore values`
            : "Line chart; use left and right arrow keys to explore values"
        }
        height={height}
        showAverage={showAverage}
        averageLabel={averageLabel}
        showTooltip={showTooltip}
        domain={domain}
        windowSize={windowSize}
        advanceDuration={advanceDuration}
        spikeThreshold={spikeThreshold}
        spikeColor={spikeColor}
        locale={locale}
        format={format}
        onActivePointChange={setHoveredPoint}
      />

      <ul className="sr-only">
        {data.map((datum, index) => (
          <li key={`${datum.label}-${index}`}>
            {datum.label}: {formatter.format(datum.value)}
            {comparisonData?.[index]
              ? ` (${comparisonLabel}: ${formatter.format(comparisonData[index].value)})`
              : ""}
          </li>
        ))}
      </ul>
    </figure>
  );
}
