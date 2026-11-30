"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MorphingText } from "../morphing-text/morphing-text";
import { RollingNumber } from "../rolling-number/rolling-number";
import { Tabs } from "../tabs/tabs";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export interface BarChartDatum {
  label: string;
  value: number;
}

export interface BarChartRange {
  value: string;
  label: string;
  disabled?: boolean;
}

export type BarChartDeltaTone = "success" | "danger" | "neutral";
export type BarChartVariant = "bordered" | "filled" | "ghost";

export interface BarChartProps {
  data: readonly BarChartDatum[];
  title?: string;
  description?: string;
  metric?: number;
  metricFormat?: Intl.NumberFormatOptions;
  delta?: string;
  deltaTone?: BarChartDeltaTone;
  /** Visual surface treatment. Defaults to "bordered". */
  variant?: BarChartVariant;
  ranges?: readonly BarChartRange[];
  range?: string;
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  orientation?: "vertical" | "horizontal";
  height?: number;
  barColor?: string;
  locale?: Intl.LocalesArgument;
  format?: Intl.NumberFormatOptions;
  className?: string;
}

const DELTA_TONE_CLASSES: Record<BarChartDeltaTone, string> = {
  success:
    "bg-[color-mix(in_srgb,var(--success)_16%,transparent)] text-[var(--success)]",
  danger:
    "bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] text-[var(--danger)]",
  neutral:
    "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
};

const VARIANT_CLASSES: Record<BarChartVariant, string> = {
  bordered:
    "rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-resting)] sm:p-6",
  /* BACKUP: filled: "rounded-[var(--radius-surface)] border border-transparent bg-[var(--surface-muted)] p-5 shadow-none sm:p-6", */
  filled:
    "rounded-[var(--radius-surface)] border border-transparent bg-[var(--surface)] p-5 shadow-none sm:p-6",
  ghost: "border-transparent bg-transparent p-0 shadow-none",
};

export function BarChart({
  data,
  title,
  description,
  metric,
  metricFormat,
  delta,
  deltaTone = "success",
  variant = "bordered",
  ranges,
  range,
  defaultRange,
  onRangeChange,
  orientation = "vertical",
  height = 280,
  barColor = "var(--focus)",
  locale = "en-US",
  format,
  className,
}: BarChartProps) {
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [format, locale]);
  const max = Math.max(0, ...data.map(({ value }) => value)) || 1;
  const ticks = [max, (max * 2) / 3, max / 3, 0];
  const chartHeight = Math.max(200, height);
  const active = activeIndex === null ? null : data[activeIndex];
  const transition = reduceMotion ? { duration: 0 } : motionTokens.spring.smooth;
  const hasMetric = metric !== undefined;
  const hasHeader = Boolean(title || description || hasMetric || delta || ranges?.length);

  const selectVerticalBar = (event: PointerEvent<HTMLDivElement>) => {
    if (!data.length) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = Math.max(0, Math.min(bounds.width - 1, event.clientX - bounds.left));
    setActiveIndex(Math.min(data.length - 1, Math.floor((position / bounds.width) * data.length)));
  };

  const selectHorizontalBar = (event: PointerEvent<HTMLDivElement>) => {
    if (!data.length) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = Math.max(0, Math.min(bounds.height - 1, event.clientY - bounds.top));
    setActiveIndex(Math.min(data.length - 1, Math.floor((position / bounds.height) * data.length)));
  };

  const trackBgClass = "bg-[var(--surface-muted)]";
  const activeHeaderLabel = active ? active.label : title;
  const activeHeaderValue = active ? active.value : metric;

  return (
    <figure
      className={[
        "w-full text-[var(--text)]",
        VARIANT_CLASSES[variant],
        className,
      ].filter(Boolean).join(" ")}
    >
      {hasHeader && (
        <figcaption className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            {activeHeaderLabel && (
              <h3
                className={
                  hasMetric
                    ? "text-sm [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]"
                    : "text-lg [font-weight:var(--font-weight-bold)] tracking-[-0.02em] text-[var(--text)]"
                }
              >
                <MorphingText value={activeHeaderLabel} />
              </h3>
            )}
            {(hasMetric || delta) && (
              <div className={title ? "mt-1.5 flex flex-wrap items-center gap-2.5" : "flex flex-wrap items-center gap-2.5"}>
                {hasMetric && activeHeaderValue !== undefined && (
                  <span className="text-2xl leading-none [font-weight:var(--font-weight-bold)] tracking-[-0.03em] tabular-nums sm:[font-size:calc(1.75rem*var(--font-scale))]">
                    <RollingNumber
                      value={activeHeaderValue}
                      locale={locale}
                      format={active ? format : (metricFormat ?? format)}
                    />
                  </span>
                )}
                {delta && !active && (
                  <span
                    className={[
                      "inline-flex items-center rounded-[var(--radius-subtle)] px-2 py-0.5 text-xs [font-weight:var(--font-weight-semibold)] tabular-nums",
                      DELTA_TONE_CLASSES[deltaTone],
                    ].join(" ")}
                  >
                    <MorphingText value={delta} />
                  </span>
                )}
              </div>
            )}
            {description && (
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{description}</p>
            )}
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

      {data.length ? (
        orientation === "vertical" ? (
          <div className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3">
            <div
              className="flex flex-col justify-between pb-8 text-right text-xs tabular-nums text-[var(--text-secondary)]"
              style={{ height: chartHeight }}
            >
              {ticks.map((tick, idx) => (
                <RollingNumber
                  key={idx}
                  value={tick}
                  locale={locale}
                  format={format}
                  aria-live="off"
                />
              ))}
            </div>
            <div
              className="relative"
              style={{ height: chartHeight }}
              onPointerMove={selectVerticalBar}
              onPointerLeave={() => setActiveIndex(null)}
            >
              <div className="absolute inset-0 -mx-1 flex items-end sm:-mx-1.5">
                <AnimatePresence initial={false}>
                  {data.map((datum, index) => {
                    const isDimmed = activeIndex !== null && activeIndex !== index;
                    const pct = datum.value <= 0 ? 0 : Math.max(4, (datum.value / max) * 100);
                    return (
                      <motion.button
                        type="button"
                        key={index}
                        initial={
                          reduceMotion
                            ? false
                            : { flexGrow: 0, opacity: 0, paddingLeft: 0, paddingRight: 0 }
                        }
                        animate={{
                          flexGrow: 1,
                          opacity: 1,
                          paddingLeft: 5,
                          paddingRight: 5,
                        }}
                        exit={
                          reduceMotion
                            ? undefined
                            : { flexGrow: 0, opacity: 0, paddingLeft: 0, paddingRight: 0 }
                        }
                        transition={transition}
                        style={{ flexBasis: 0 }}
                        className="group relative flex h-full min-w-0 flex-col items-center overflow-hidden rounded-[var(--radius-item)] border-0 bg-transparent py-0 outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2"
                        aria-label={`${datum.label}: ${formatter.format(datum.value)}`}
                        onFocus={() => setActiveIndex(index)}
                        onBlur={() => setActiveIndex(null)}
                      >
                        <span className="flex min-h-0 w-full flex-1 items-end justify-center">
                          <span className={["flex h-full w-full max-w-9 items-end overflow-hidden rounded-[var(--radius-item)]", trackBgClass].join(" ")}>
                            <motion.span
                              className={[
                                "block w-full rounded-[var(--radius-item)] transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
                                isDimmed ? "opacity-45" : "opacity-100",
                              ].join(" ")}
                              initial={reduceMotion ? false : { height: 0 }}
                              animate={{ height: `${pct}%` }}
                              transition={transition}
                              style={{ background: barColor }}
                              aria-hidden="true"
                            />
                          </span>
                        </span>
                        <MorphingText
                          value={datum.label}
                          aria-live="off"
                          className={[
                            "flex h-8 w-full shrink-0 items-end justify-center truncate pt-2 text-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
                            activeIndex === index ? "[font-weight:var(--font-weight-medium)] text-[var(--text)]" : "text-[var(--text-secondary)]",
                          ].join(" ")}
                        />
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
              {active && activeIndex !== null && (
                <motion.div
                  className="pointer-events-none absolute z-10 min-w-24 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-[var(--radius-item)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-center text-xs text-[var(--text)] shadow-[var(--shadow-floating)]"
                  initial={false}
                  animate={{
                    left: `${((activeIndex + 0.5) / data.length) * 100}%`,
                    top: `${Math.max(0, (1 - active.value / max) * ((chartHeight - 32) / chartHeight) * 100)}%`,
                  }}
                  transition={transition}
                >
                  <MorphingText value={active.label} aria-live="off" className="block text-[var(--text-secondary)]" />
                  <strong className="mt-0.5 block text-sm [font-weight:var(--font-weight-bold)] tabular-nums">
                    <RollingNumber value={active.value} locale={locale} format={format} aria-live="off" />
                  </strong>
                </motion.div>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div
              className="relative flex flex-col"
              onPointerMove={selectHorizontalBar}
              onPointerLeave={() => setActiveIndex(null)}
            >
              <AnimatePresence initial={false}>
                {data.map((datum, index) => {
                  const isDimmed = activeIndex !== null && activeIndex !== index;
                  const pct = datum.value <= 0 ? 0 : Math.max(4, (datum.value / max) * 100);
                  return (
                    <motion.button
                      type="button"
                      key={index}
                      initial={reduceMotion ? false : { opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 36, marginTop: index === 0 ? 0 : 12 }}
                      exit={reduceMotion ? undefined : { opacity: 0, height: 0, marginTop: 0 }}
                      transition={transition}
                      className="group grid w-full grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-[var(--radius-item)] border-0 bg-transparent p-0 text-left outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2"
                      aria-label={`${datum.label}: ${formatter.format(datum.value)}`}
                      onFocus={() => setActiveIndex(index)}
                      onBlur={() => setActiveIndex(null)}
                    >
                      <MorphingText
                        value={datum.label}
                        aria-live="off"
                        className={[
                          "truncate text-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
                          activeIndex === index ? "[font-weight:var(--font-weight-medium)] text-[var(--text)]" : "text-[var(--text-secondary)]",
                        ].join(" ")}
                      />
                      <span className={["relative flex h-7 w-full items-center overflow-hidden rounded-[var(--radius-item)]", trackBgClass].join(" ")}>
                        <motion.span
                          className={[
                            "block h-full rounded-[var(--radius-item)] transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
                            isDimmed ? "opacity-45" : "opacity-100",
                          ].join(" ")}
                          initial={reduceMotion ? false : { width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={transition}
                          style={{ background: barColor }}
                          aria-hidden="true"
                        />
                      </span>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
              {active && activeIndex !== null && (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 z-10 min-w-24 -translate-y-1/2 rounded-[var(--radius-item)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-center text-xs text-[var(--text)] shadow-[var(--shadow-floating)]"
                  initial={false}
                  animate={{ top: `${((activeIndex + 0.5) / data.length) * 100}%` }}
                  transition={transition}
                >
                  <MorphingText value={active.label} aria-live="off" className="block text-[var(--text-secondary)]" />
                  <strong className="mt-0.5 block text-sm [font-weight:var(--font-weight-bold)] tabular-nums">
                    <RollingNumber value={active.value} locale={locale} format={format} aria-live="off" />
                  </strong>
                </motion.div>
              )}
            </div>
            <div className="mt-3 grid grid-cols-[4.75rem_minmax(0,1fr)] gap-3 text-xs tabular-nums text-[var(--text-secondary)]">
              <span aria-hidden="true" />
              <div className="flex justify-between pt-1">
                {[0, max / 3, (max * 2) / 3, max].map((tick, idx) => (
                  <RollingNumber
                    key={idx}
                    value={tick}
                    locale={locale}
                    format={format}
                    aria-live="off"
                  />
                ))}
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="grid min-h-56 place-items-center text-sm text-[var(--text-secondary)]">No data available</div>
      )}

      <ul className="sr-only">
        {data.map((datum, index) => (
          <li key={`${datum.label}-${index}`}>
            {datum.label}: {formatter.format(datum.value)}
          </li>
        ))}
      </ul>
    </figure>
  );
}
