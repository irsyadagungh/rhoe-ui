"use client";

import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { MorphingText } from "../morphing-text/morphing-text";
import { RollingNumber } from "../rolling-number/rolling-number";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type ProgressVariant = "linear" | "circular";
export type ProgressSize = "small" | "medium" | "large";
export type ProgressTone = "primary" | "neutral" | "info" | "success" | "warning" | "danger";

export interface ProgressProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Current progress value. Omit or pass `null` for an indeterminate progress state. */
  value?: number | null;
  /** Maximum value. Defaults to 100. */
  max?: number;
  /** Optional buffered value rendered softly ahead of the primary indicator (linear variant). */
  buffer?: number;
  /** Explicit indeterminate mode toggle. Defaults to true whenever `value` is omitted or null. */
  indeterminate?: boolean;
  /** Visual representation: horizontal bar or radial ring. Defaults to "linear". */
  variant?: ProgressVariant;
  /** Thickness / diameter scale. Defaults to "medium". */
  size?: ProgressSize;
  /** Semantic color tone. Defaults to "primary". */
  tone?: ProgressTone;
  /** Optional visible task label. */
  label?: ReactNode;
  /** Optional custom formatted progress text (e.g. "3 of 5 files"). */
  valueText?: ReactNode;
  /** Shows the animated numeric percentage when determinate. Defaults to false. */
  showValue?: boolean;
  /** Accessible label when no visible string `label` is provided. */
  ariaLabel?: string;
  /** Additional class for the track rail. */
  trackClassName?: string;
  /** Additional class for the active progress indicator. */
  indicatorClassName?: string;
}

const linearHeightMap: Record<ProgressSize, string> = {
  small: "h-1.5",
  medium: "h-2.5",
  large: "h-3.5",
};

const circularSizeMap: Record<ProgressSize, { diameter: number; stroke: number; text: string }> = {
  small: { diameter: 28, stroke: 3, text: "[font-size:calc(0.5625rem*var(--font-scale))]" },
  medium: { diameter: 44, stroke: 4, text: "[font-size:calc(0.6875rem*var(--font-scale))]" },
  large: { diameter: 60, stroke: 5, text: "[font-size:calc(0.8125rem*var(--font-scale))]" },
};

const toneBgMap: Record<ProgressTone, string> = {
  primary: "bg-[var(--primary)]",
  neutral: "bg-[var(--text-secondary)]",
  info: "bg-[var(--info)]",
  success: "bg-[var(--success)]",
  warning: "bg-[var(--warning)]",
  danger: "bg-[var(--danger)]",
};

const toneBufferMap: Record<ProgressTone, string> = {
  primary: "bg-[color-mix(in_srgb,var(--primary)_24%,transparent)]",
  neutral: "bg-[color-mix(in_srgb,var(--text-secondary)_24%,transparent)]",
  info: "bg-[color-mix(in_srgb,var(--info)_24%,transparent)]",
  success: "bg-[color-mix(in_srgb,var(--success)_24%,transparent)]",
  warning: "bg-[color-mix(in_srgb,var(--warning)_24%,transparent)]",
  danger: "bg-[color-mix(in_srgb,var(--danger)_24%,transparent)]",
};

const toneStrokeMap: Record<ProgressTone, string> = {
  primary: "var(--primary)",
  neutral: "var(--text-secondary)",
  info: "var(--info)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  {
    value,
    max = 100,
    buffer,
    indeterminate,
    variant = "linear",
    size = "medium",
    tone = "primary",
    label,
    valueText,
    showValue = false,
    ariaLabel,
    className,
    trackClassName,
    indicatorClassName,
    ...props
  },
  ref,
) {
  const labelId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const safeMax = Math.max(max, 0.0001);
  const isIndeterminate = indeterminate ?? (value === undefined || value === null);
  const clampedValue = isIndeterminate ? 0 : Math.min(safeMax, Math.max(0, value ?? 0));
  const percentage = (clampedValue / safeMax) * 100;
  const roundedPercentage = Math.round(percentage);

  const clampedBuffer =
    buffer !== undefined && !isIndeterminate
      ? Math.min(100, Math.max(percentage, (buffer / safeMax) * 100))
      : null;

  const monotonicEase: [number, number, number, number] = [
    motionTokens.ease.emphasized[0],
    Math.max(0, Math.min(1, motionTokens.ease.emphasized[1])),
    motionTokens.ease.emphasized[2],
    Math.max(0, Math.min(1, motionTokens.ease.emphasized[3])),
  ];

  const barTransition = reduceMotion
    ? { duration: 0 }
    : { duration: motionTokens.duration.considered, ease: monotonicEase };

  const hasVisibleLabel = label !== undefined && label !== null && label !== false;
  const resolvedAriaLabel =
    ariaLabel ?? (hasVisibleLabel ? undefined : "Progress");

  const renderedLabel =
    typeof label === "string" ? <MorphingText value={label} aria-live="off" /> : label;

  const renderedValueText =
    typeof valueText === "string" ? <MorphingText value={valueText} aria-live="off" /> : valueText;

  const resolvedValueDisplay =
    renderedValueText ??
    (showValue && !isIndeterminate ? (
      <span aria-hidden="true" className="inline-flex items-center tabular-nums">
        <RollingNumber aria-live="off" value={roundedPercentage} />
        <span>%</span>
      </span>
    ) : null);

  if (variant === "circular") {
    const config = circularSizeMap[size];
    const radius = (config.diameter - config.stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = isIndeterminate
      ? circumference * 0.72
      : circumference - (percentage / 100) * circumference;

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-label={resolvedAriaLabel}
        aria-labelledby={!ariaLabel && hasVisibleLabel ? labelId : undefined}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={isIndeterminate ? undefined : clampedValue}
        aria-valuetext={
          typeof valueText === "string"
            ? valueText
            : isIndeterminate
              ? "In progress"
              : `${roundedPercentage}%`
        }
        className={["inline-flex items-center gap-3 font-[inherit]", className]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        <div
          className="relative inline-flex shrink-0 items-center justify-center"
          style={{ width: config.diameter, height: config.diameter }}
        >
          <svg
            aria-hidden="true"
            width={config.diameter}
            height={config.diameter}
            viewBox={`0 0 ${config.diameter} ${config.diameter}`}
            className={[
              "overflow-visible",
              isIndeterminate
                ? reduceMotion
                  ? "rotate-[-90deg]"
                  : "animate-[rhoe-progress-circular-spin_1.1s_linear_infinite]"
                : "rotate-[-90deg]",
            ].join(" ")}
          >
            <circle
              cx={config.diameter / 2}
              cy={config.diameter / 2}
              r={radius}
              fill="none"
              stroke="var(--surface-muted)"
              strokeWidth={config.stroke}
              className={trackClassName}
            />
            <motion.circle
              cx={config.diameter / 2}
              cy={config.diameter / 2}
              r={radius}
              fill="none"
              stroke={toneStrokeMap[tone]}
              strokeWidth={config.stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={false}
              animate={{ strokeDashoffset: dashOffset }}
              transition={barTransition}
              className={indicatorClassName}
            />
          </svg>

          {!isIndeterminate && showValue && size !== "small" ? (
            <span
              aria-hidden="true"
              className={[
                "absolute inset-0 flex items-center justify-center [font-weight:var(--font-weight-semibold)] tabular-nums text-[var(--text)]",
                config.text,
              ].join(" ")}
            >
              <RollingNumber aria-live="off" value={roundedPercentage} />
              <span>%</span>
            </span>
          ) : null}
        </div>

        {hasVisibleLabel || renderedValueText ? (
          <div className="flex flex-col gap-0.5 text-left">
            {hasVisibleLabel ? (
              <span
                id={labelId}
                className="[font-size:calc(0.84375rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] leading-tight text-[var(--text)]"
              >
                {renderedLabel}
              </span>
            ) : null}
            {renderedValueText ? (
              <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                {renderedValueText}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={resolvedAriaLabel}
      aria-labelledby={!ariaLabel && hasVisibleLabel ? labelId : undefined}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={isIndeterminate ? undefined : clampedValue}
      aria-valuetext={
        typeof valueText === "string"
          ? valueText
          : isIndeterminate
            ? "In progress"
            : `${roundedPercentage}%`
      }
      className={["flex w-full flex-col gap-2 font-[inherit]", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {hasVisibleLabel || resolvedValueDisplay ? (
        <div className="flex items-center justify-between gap-3 text-xs">
          {hasVisibleLabel ? (
            <span id={labelId} className="[font-weight:var(--font-weight-medium)] text-[var(--text)]">
              {renderedLabel}
            </span>
          ) : null}
          {resolvedValueDisplay ? (
            <span className="ml-auto [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text-secondary)]">
              {resolvedValueDisplay}
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        className={[
          "relative w-full overflow-hidden rounded-full bg-[var(--surface-muted)]",
          linearHeightMap[size],
          trackClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {clampedBuffer !== null ? (
          <motion.div
            aria-hidden="true"
            className={["absolute inset-y-0 left-0 rounded-full", toneBufferMap[tone]].join(" ")}
            initial={false}
            animate={{ width: `${clampedBuffer}%` }}
            transition={barTransition}
          />
        ) : null}

        {isIndeterminate ? (
          <div
            aria-hidden="true"
            className={[
              "absolute inset-y-0 left-0 w-full origin-left rounded-full",
              toneBgMap[tone],
              reduceMotion
                ? "w-1/3 opacity-70"
                : "animate-[rhoe-progress-indeterminate_1.5s_var(--ease-standard)_infinite]",
              indicatorClassName,
            ]
              .filter(Boolean)
              .join(" ")}
          />
        ) : (
          <motion.div
            aria-hidden="true"
            className={[
              "absolute inset-y-0 left-0 rounded-full",
              toneBgMap[tone],
              indicatorClassName,
            ]
              .filter(Boolean)
              .join(" ")}
            initial={false}
            animate={{ width: `${percentage}%` }}
            transition={barTransition}
          />
        )}
      </div>
    </div>
  );
});
