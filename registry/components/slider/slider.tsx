"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import { RollingNumber } from "../rolling-number/rolling-number";
import "../foundation.css";

export type SliderSize = "small" | "medium";
export type SliderTooltipVisibility = "active" | "always" | "never";

export interface SliderMark {
  value: number;
  label?: ReactNode;
}

interface SliderCommonProps {
  min?: number;
  max?: number;
  step?: number;
  label?: ReactNode;
  showValue?: boolean;
  showTooltip?: SliderTooltipVisibility;
  formatValue?: (value: number) => string;
  locale?: Intl.LocalesArgument;
  marks?: boolean | readonly SliderMark[];
  size?: SliderSize;
  disabled?: boolean;
  name?: string;
  ariaLabel?: string;
  className?: string;
}

export interface SingleSliderProps extends SliderCommonProps {
  range?: false;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}

export interface RangeSliderProps extends SliderCommonProps {
  range: true;
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onValueChange?: (value: [number, number]) => void;
}

export type SliderProps = SingleSliderProps | RangeSliderProps;

function clampAndSnap(raw: number, min: number, max: number, step: number) {
  const safeStep = step > 0 ? step : 1;
  const clamped = Math.min(max, Math.max(min, raw));
  const steps = Math.round((clamped - min) / safeStep);
  const snapped = min + steps * safeStep;
  const decimals = (safeStep.toString().split(".")[1] ?? "").length;
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
}

const NUMERIC_PARTS_RE = /^([^\d+-]*)([+-]?\d+(?:\.\d+)?)(.*)$/;

function FormattedRollingValue({
  value,
  step,
  locale,
  formatValue,
}: {
  value: number;
  step: number;
  locale?: Intl.LocalesArgument;
  formatValue?: (value: number) => string;
}) {
  const stepDecimals = (step.toString().split(".")[1] ?? "").length;

  if (!formatValue) {
    return (
      <RollingNumber
        value={value}
        locale={locale}
        format={{
          minimumFractionDigits: stepDecimals,
          maximumFractionDigits: stepDecimals,
        }}
      />
    );
  }

  const formatted = formatValue(value);
  const match = NUMERIC_PARTS_RE.exec(formatted);
  if (!match) {
    return <span>{formatted}</span>;
  }

  const [, prefix, numericStr, suffix] = match;
  const parsedNumber = Number(numericStr);
  if (Number.isNaN(parsedNumber)) {
    return <span>{formatted}</span>;
  }

  const formattedDecimals = (numericStr.split(".")[1] ?? "").length;

  return (
    <span className="inline-flex items-center whitespace-pre tabular-nums">
      {prefix ? <span>{prefix}</span> : null}
      <RollingNumber
        value={parsedNumber}
        locale={locale}
        format={{
          minimumFractionDigits: formattedDecimals,
          maximumFractionDigits: formattedDecimals,
          useGrouping: false,
        }}
      />
      {suffix ? <span>{suffix}</span> : null}
    </span>
  );
}

export function Slider(props: SliderProps) {
  const {
    min = 0,
    max = 100,
    step = 1,
    label,
    showValue = false,
    showTooltip = "active",
    formatValue,
    locale = "en-US",
    marks,
    size = "medium",
    disabled = false,
    name,
    ariaLabel,
    className,
  } = props;

  const labelId = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const isRange = props.range === true;
  const safeMax = max > min ? max : min + 1;
  const formatAria = formatValue ?? ((val: number) => String(val));

  const [internalSingle, setInternalSingle] = useState<number>(() =>
    !isRange
      ? clampAndSnap(props.defaultValue ?? min, min, safeMax, step)
      : min,
  );
  const [internalRange, setInternalRange] = useState<[number, number]>(() => {
    if (isRange && props.defaultValue) {
      const a = clampAndSnap(props.defaultValue[0], min, safeMax, step);
      const b = clampAndSnap(props.defaultValue[1], min, safeMax, step);
      return a <= b ? [a, b] : [b, a];
    }
    return [min, clampAndSnap(min + (safeMax - min) * 0.5, min, safeMax, step)];
  });

  const [activeThumb, setActiveThumb] = useState<number | null>(null);
  const [hoveredThumb, setHoveredThumb] = useState<number | null>(null);
  const [focusedThumb, setFocusedThumb] = useState<number | null>(null);

  const values: [number] | [number, number] = isRange
    ? props.value
      ? [
          clampAndSnap(
            Math.min(props.value[0], props.value[1]),
            min,
            safeMax,
            step,
          ),
          clampAndSnap(
            Math.max(props.value[0], props.value[1]),
            min,
            safeMax,
            step,
          ),
        ]
      : internalRange
    : [
        clampAndSnap(
          props.value !== undefined ? props.value : internalSingle,
          min,
          safeMax,
          step,
        ),
      ];

  const toPercent = (val: number) =>
    Math.min(100, Math.max(0, ((val - min) / (safeMax - min)) * 100));

  const targetPct0 = toPercent(values[0]);
  const targetPct1 = toPercent(values[1] ?? values[0]);

  const motionPct0 = useMotionValue(targetPct0);
  const motionPct1 = useMotionValue(targetPct1);

  const isDragging = activeThumb !== null;

  useEffect(() => {
    if (reduceMotion) {
      motionPct0.jump(targetPct0);
      return;
    }
    const transition = isDragging
      ? { type: "spring" as const, stiffness: 580, damping: 42, mass: 0.3 }
      : motionTokens.spring.snappy;
    const controls = animate(motionPct0, targetPct0, transition);
    return () => controls.stop();
  }, [isDragging, motionPct0, motionTokens.spring.snappy, reduceMotion, targetPct0]);

  useEffect(() => {
    if (reduceMotion) {
      motionPct1.jump(targetPct1);
      return;
    }
    const transition = isDragging
      ? { type: "spring" as const, stiffness: 580, damping: 42, mass: 0.3 }
      : motionTokens.spring.snappy;
    const controls = animate(motionPct1, targetPct1, transition);
    return () => controls.stop();
  }, [isDragging, motionPct1, motionTokens.spring.snappy, reduceMotion, targetPct1]);

  const thumb0Left = useTransform(motionPct0, (p) => `${p}%`);
  const thumb1Left = useTransform(motionPct1, (p) => `${p}%`);
  const fillLeft = useTransform(motionPct0, (p) => (isRange ? `${p}%` : "0%"));
  const fillWidth = useTransform([motionPct0, motionPct1], ([p0, p1]) => {
    const a = Number(p0);
    const b = Number(p1);
    return isRange ? `${Math.max(0, b - a)}%` : `${Math.max(0, a)}%`;
  });

  const commitThumbValue = (thumbIndex: number, rawNext: number) => {
    if (disabled) return;
    const snapped = clampAndSnap(rawNext, min, safeMax, step);

    if (props.range === true) {
      const current: [number, number] = [values[0], values[1] ?? values[0]];
      const next: [number, number] =
        thumbIndex === 0
          ? [Math.min(snapped, current[1]), current[1]]
          : [current[0], Math.max(snapped, current[0])];

      if (next[0] === current[0] && next[1] === current[1]) return;
      if (props.value === undefined) setInternalRange(next);
      props.onValueChange?.(next);
    } else {
      if (snapped === values[0]) return;
      if (props.value === undefined) setInternalSingle(snapped);
      props.onValueChange?.(snapped);
    }
  };

  const valueFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return min;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return min + ratio * (safeMax - min);
  };

  const handleTrackPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    const pointerValue = valueFromClientX(event.clientX);
    let targetThumb = 0;

    if (isRange && values.length === 2) {
      const dist0 = Math.abs(pointerValue - values[0]);
      const dist1 = Math.abs(pointerValue - values[1]);
      targetThumb =
        dist0 < dist1
          ? 0
          : dist1 < dist0
            ? 1
            : pointerValue >= values[1]
              ? 1
              : 0;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    setActiveThumb(targetThumb);
    commitThumbValue(targetThumb, pointerValue);
    thumbRefs.current[targetThumb]?.focus();
  };

  const handleTrackPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activeThumb === null || disabled) return;
    commitThumbValue(activeThumb, valueFromClientX(event.clientX));
  };

  const handleTrackPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activeThumb === null) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setActiveThumb(null);
  };

  const handleThumbKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    thumbIndex: number,
  ) => {
    if (disabled) return;
    const currentVal = values[thumbIndex] ?? min;
    const largeStep = Math.max(step, (safeMax - min) / 10);
    let nextVal: number | null = null;

    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      nextVal = currentVal + step;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      nextVal = currentVal - step;
    } else if (event.key === "PageUp") {
      nextVal = currentVal + largeStep;
    } else if (event.key === "PageDown") {
      nextVal = currentVal - largeStep;
    } else if (event.key === "Home") {
      nextVal = thumbIndex === 1 && isRange ? values[0] : min;
    } else if (event.key === "End") {
      nextVal = thumbIndex === 0 && isRange ? (values[1] ?? safeMax) : safeMax;
    }

    if (nextVal === null) return;
    event.preventDefault();
    commitThumbValue(thumbIndex, nextVal);
  };

  const resolvedMarks: SliderMark[] = (() => {
    if (!marks) return [];
    if (Array.isArray(marks)) return [...marks];
    const count = Math.floor((safeMax - min) / step);
    if (count <= 0 || count > 24) return [];
    return Array.from({ length: count + 1 }, (_, i) => ({
      value: clampAndSnap(min + i * step, min, safeMax, step),
    }));
  })();

  const hasMarkLabels = resolvedMarks.some((mark) => mark.label !== undefined);

  const springTransition = reduceMotion
    ? { duration: 0 }
    : motionTokens.spring.snappy;

  return (
    <div
      className={[
        "flex w-full flex-col gap-2 select-none",
        disabled ? "opacity-50" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {label || showValue ? (
        <div className="flex items-center justify-between gap-3">
          {label ? (
            <span
              id={labelId}
              className="[font-size:calc(0.8125rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] tracking-[-0.01em] text-[var(--text)]"
            >
              {label}
            </span>
          ) : (
            <span />
          )}
          {showValue ? (
            <span className="inline-flex items-center gap-1 [font-size:calc(0.8125rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text-secondary)]">
              <FormattedRollingValue
                value={values[0]}
                step={step}
                locale={locale}
                formatValue={formatValue}
              />
              {isRange ? (
                <>
                  <span>–</span>
                  <FormattedRollingValue
                    value={values[1] ?? values[0]}
                    step={step}
                    locale={locale}
                    formatValue={formatValue}
                  />
                </>
              ) : null}
            </span>
          ) : null}
        </div>
      ) : null}

      {name
        ? values.map((val, idx) => (
            <input
              key={idx}
              type="hidden"
              name={values.length > 1 ? `${name}[${idx}]` : name}
              value={val}
            />
          ))
        : null}

      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        onPointerUp={handleTrackPointerUp}
        onPointerCancel={handleTrackPointerUp}
        className={[
          "relative flex w-full touch-none items-center",
          size === "small" ? "h-6" : "h-7",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        ].join(" ")}
      >
        <div
          className={[
            "relative w-full overflow-hidden rounded-full bg-[var(--surface-muted)]",
            size === "small" ? "h-1" : "h-1.5",
          ].join(" ")}
        >
          <motion.div
            style={{
              left: fillLeft,
              width: fillWidth,
            }}
            className="absolute inset-y-0 rounded-full bg-[var(--primary)] will-change-[left,width]"
          />
        </div>

        {resolvedMarks.map((mark) => {
          const pct = toPercent(mark.value);
          const inActiveRange =
            mark.value >= (isRange ? values[0] : min) &&
            mark.value <= (isRange ? (values[1] ?? values[0]) : values[0]);
          return (
            <span
              key={mark.value}
              aria-hidden="true"
              style={{ left: `${pct}%` }}
              className={[
                "pointer-events-none absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150",
                inActiveRange
                  ? "bg-[var(--primary-foreground)]/75"
                  : "bg-[var(--text-secondary)]/40",
              ].join(" ")}
            />
          );
        })}

        {values.map((val, idx) => {
          const isInteracting =
            activeThumb === idx || hoveredThumb === idx || focusedThumb === idx;
          const tooltipVisible =
            showTooltip === "always" ||
            (showTooltip === "active" && isInteracting);
          const thumbMin = idx === 1 && isRange ? values[0] : min;
          const thumbMax =
            idx === 0 && isRange ? (values[1] ?? safeMax) : safeMax;

          return (
            <motion.div
              key={idx}
              style={{ left: idx === 0 ? thumb0Left : thumb1Left }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 will-change-[left]"
            >
              {showTooltip !== "never" ? (
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{
                    opacity: tooltipVisible ? 1 : 0,
                    y: tooltipVisible ? 0 : 5,
                    scale: tooltipVisible ? 1 : 0.9,
                  }}
                  transition={springTransition}
                  style={{ originX: 0.5, originY: 1 }}
                  className="pointer-events-none absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-[var(--text)] px-2.5 py-1 [font-size:calc(0.71875rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] leading-none tabular-nums text-[var(--surface)] shadow-[var(--shadow-control)] will-change-[transform,opacity]"
                >
                  <FormattedRollingValue
                    value={val}
                    step={step}
                    locale={locale}
                    formatValue={formatValue}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-[3px] left-1/2 size-1.5 -translate-x-1/2 rotate-45 rounded-[1px] bg-[var(--text)]"
                  />
                </motion.div>
              ) : null}

              <motion.button
                ref={(node) => {
                  thumbRefs.current[idx] = node;
                }}
                type="button"
                role="slider"
                disabled={disabled}
                aria-labelledby={label ? labelId : undefined}
                aria-label={
                  !label
                    ? isRange
                      ? `${ariaLabel ?? "Range"} ${idx === 0 ? "minimum" : "maximum"}`
                      : (ariaLabel ?? "Slider")
                    : isRange
                      ? `${idx === 0 ? "Minimum" : "Maximum"}`
                      : undefined
                }
                aria-valuemin={thumbMin}
                aria-valuemax={thumbMax}
                aria-valuenow={val}
                aria-valuetext={formatAria(val)}
                onPointerEnter={() => setHoveredThumb(idx)}
                onPointerLeave={() =>
                  setHoveredThumb((current) => (current === idx ? null : current))
                }
                onFocus={() => setFocusedThumb(idx)}
                onBlur={() =>
                  setFocusedThumb((current) => (current === idx ? null : current))
                }
                onKeyDown={(event) => handleThumbKeyDown(event, idx)}
                animate={{
                  scale: activeThumb === idx && !reduceMotion ? 1.14 : 1,
                }}
                transition={springTransition}
                className={[
                  "block rounded-full bg-[var(--text)] ring-2 ring-[var(--surface)] shadow-[0_2px_6px_rgba(0,0,0,0.2)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2 disabled:cursor-not-allowed",
                  size === "small" ? "size-3.5" : "size-[18px]",
                ].join(" ")}
              />
            </motion.div>
          );
        })}
      </div>

      {hasMarkLabels ? (
        <div className="relative h-4 w-full">
          {resolvedMarks.map((mark) =>
            mark.label !== undefined ? (
              <span
                key={mark.value}
                style={{ left: `${toPercent(mark.value)}%` }}
                className="absolute -translate-x-1/2 [font-size:calc(0.6875rem*var(--font-scale))] tabular-nums text-[var(--text-secondary)]"
              >
                {mark.label}
              </span>
            ) : null,
          )}
        </div>
      ) : null}
    </div>
  );
}
