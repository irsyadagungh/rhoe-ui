"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Button } from "../button/button";
import { useMotionSnapshot } from "../lib/motion-tokens";
import { MorphingText } from "../morphing-text/morphing-text";
import { RollingNumber } from "../rolling-number/rolling-number";
import "../foundation.css";

export type WheelClockHourCycle = "12h" | "24h";
export type WheelClockSelectionMode = "single" | "range";
export type WheelClockRangeEdge = "start" | "end";
export type TimeValueType = "string" | "object" | "date";

export interface TimeObject {
  hours: number;
  minutes: number;
  seconds?: number;
}

export type TimeValue = string | TimeObject | Date;

export type TimeValueFor<T extends TimeValueType = "string"> =
  T extends "object" ? TimeObject :
  T extends "date" ? Date :
  string;

export interface TimeRangeFor<T extends TimeValueType = "string"> {
  from?: TimeValueFor<T>;
  to?: TimeValueFor<T>;
}

export type TimeRange<T extends TimeValueType = "string"> = TimeRangeFor<T>;

export interface TimeParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export interface WheelClockProps<T extends TimeValueType = "string"> {
  /** Output and controlled value representation. */
  valueType?: T;
  selectionMode?: WheelClockSelectionMode;
  value?: TimeValueFor<T>;
  defaultValue?: TimeValueFor<T>;
  onValueChange?: (value: TimeValueFor<T>) => void;
  range?: TimeRangeFor<T>;
  defaultRange?: TimeRangeFor<T>;
  onRangeChange?: (range: TimeRangeFor<T>) => void;
  hourCycle?: WheelClockHourCycle;
  minuteStep?: number;
  secondStep?: number;
  showSeconds?: boolean;
  minTime?: TimeValue;
  maxTime?: TimeValue;
  allowOvernight?: boolean;
  showSelectedTime?: boolean;
  showFooter?: boolean;
  showNow?: boolean;
  nowLabel?: string;
  doneLabel?: string;
  onConfirm?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

interface WheelOption<V extends number | string = number> {
  value: V;
  label: string;
  disabled?: boolean;
}

const ITEM_HEIGHT = 40;
const VISIBLE_DELTA = [-3, -2, -1, 0, 1, 2, 3] as const;
const TWO_DIGIT_FORMAT: Intl.NumberFormatOptions = {
  minimumIntegerDigits: 2,
  useGrouping: false,
};

export interface RollingTimeTextProps {
  parts: TimeParts;
  hourCycle?: WheelClockHourCycle;
  showSeconds?: boolean;
  className?: string;
}

export function RollingTimeText({
  parts,
  hourCycle = "24h",
  showSeconds = false,
  className,
}: RollingTimeTextProps) {
  const displayHour = hourCycle === "12h"
    ? (parts.hours % 12 === 0 ? 12 : parts.hours % 12)
    : parts.hours;
  const period = parts.hours >= 12 ? "PM" : "AM";
  const label = formatTimeDisplay(parts, { hourCycle, showSeconds });

  return (
    <span className={["inline-flex items-center tabular-nums whitespace-nowrap", className].filter(Boolean).join(" ")}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="inline-flex items-center">
        <RollingNumber value={displayHour} format={TWO_DIGIT_FORMAT} aria-live="off" />
        <span>:</span>
        <RollingNumber value={parts.minutes} format={TWO_DIGIT_FORMAT} aria-live="off" />
        {showSeconds ? (
          <>
            <span>:</span>
            <RollingNumber value={parts.seconds} format={TWO_DIGIT_FORMAT} aria-live="off" />
          </>
        ) : null}
        {hourCycle === "12h" ? (
          <MorphingText value={period} className="ml-1" aria-live="off" />
        ) : null}
      </span>
    </span>
  );
}

function pad2(num: number) {
  return String(num).padStart(2, "0");
}

function clamp(num: number, min: number, max: number) {
  return Math.min(Math.max(num, min), max);
}

function wrapIndex(index: number, length: number) {
  return ((index % length) + length) % length;
}

export function timePartsToSeconds(parts: TimeParts) {
  return parts.hours * 3600 + parts.minutes * 60 + parts.seconds;
}

export function secondsToTimeParts(totalSeconds: number): TimeParts {
  const safe = ((Math.round(totalSeconds) % 86400) + 86400) % 86400;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return { hours, minutes, seconds };
}

export function parseTimeToParts(input: TimeValue | undefined): TimeParts | undefined {
  if (input === undefined || input === null) return undefined;

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return undefined;
    return {
      hours: input.getHours(),
      minutes: input.getMinutes(),
      seconds: input.getSeconds(),
    };
  }

  if (typeof input === "object") {
    const h = Number(input.hours);
    const m = Number(input.minutes);
    const s = input.seconds === undefined ? 0 : Number(input.seconds);
    if (!Number.isFinite(h) || !Number.isFinite(m) || !Number.isFinite(s)) return undefined;
    return {
      hours: clamp(Math.trunc(h), 0, 23),
      minutes: clamp(Math.trunc(m), 0, 59),
      seconds: clamp(Math.trunc(s), 0, 59),
    };
  }

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return undefined;
    const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/i.exec(trimmed);
    if (!match) return undefined;
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = match[3] ? Number(match[3]) : 0;
    const meridiem = match[4]?.toUpperCase();

    if (minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) return undefined;
    if (meridiem) {
      if (hours < 1 || hours > 12) return undefined;
      if (meridiem === "AM") hours = hours === 12 ? 0 : hours;
      else hours = hours === 12 ? 12 : hours + 12;
    } else if (hours < 0 || hours > 23) {
      return undefined;
    }

    return { hours, minutes, seconds };
  }

  return undefined;
}

export function serializeTimeValue<T extends TimeValueType>(
  parts: TimeParts,
  valueType: T,
  showSeconds = false,
  referenceDate?: unknown,
): TimeValueFor<T> {
  const sec = showSeconds ? parts.seconds : 0;

  if (valueType === "object") {
    const obj: TimeObject = showSeconds
      ? { hours: parts.hours, minutes: parts.minutes, seconds: sec }
      : { hours: parts.hours, minutes: parts.minutes };
    return obj as TimeValueFor<T>;
  }

  if (valueType === "date") {
    const base = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? new Date(referenceDate.getTime())
      : new Date();
    base.setHours(parts.hours, parts.minutes, sec, 0);
    return base as TimeValueFor<T>;
  }

  const formatted = showSeconds
    ? `${pad2(parts.hours)}:${pad2(parts.minutes)}:${pad2(sec)}`
    : `${pad2(parts.hours)}:${pad2(parts.minutes)}`;
  return formatted as TimeValueFor<T>;
}

export function formatTimeDisplay(
  parts: TimeParts | undefined,
  options: { hourCycle?: WheelClockHourCycle; showSeconds?: boolean } = {},
) {
  if (!parts) return "";
  const { hourCycle = "24h", showSeconds = false } = options;
  const secSuffix = showSeconds ? `:${pad2(parts.seconds)}` : "";
  if (hourCycle === "12h") {
    const period = parts.hours >= 12 ? "PM" : "AM";
    const hour12 = parts.hours % 12 === 0 ? 12 : parts.hours % 12;
    return `${pad2(hour12)}:${pad2(parts.minutes)}${secSuffix} ${period}`;
  }
  return `${pad2(parts.hours)}:${pad2(parts.minutes)}${secSuffix}`;
}

function getCurrentTimeParts(minuteStep: number, secondStep: number, showSeconds: boolean): TimeParts {
  const now = new Date();
  const hours = now.getHours();
  const minutes = Math.floor(now.getMinutes() / minuteStep) * minuteStep;
  const seconds = showSeconds ? Math.floor(now.getSeconds() / secondStep) * secondStep : 0;
  return { hours, minutes, seconds };
}

function clampPartsToBounds(parts: TimeParts, minSec: number, maxSec: number, showSeconds: boolean): TimeParts {
  const currentSec = timePartsToSeconds(showSeconds ? parts : { ...parts, seconds: 0 });
  const clamped = clamp(currentSec, minSec, maxSec);
  const next = secondsToTimeParts(clamped);
  return showSeconds ? next : { ...next, seconds: 0 };
}

function snapPartsToSteps(parts: TimeParts, minuteStep: number, secondStep: number, showSeconds: boolean): TimeParts {
  const minOptionsCount = Math.max(1, Math.floor(60 / minuteStep));
  const mIndex = clamp(Math.round(parts.minutes / minuteStep), 0, minOptionsCount - 1);
  const sOptionsCount = Math.max(1, Math.floor(60 / secondStep));
  const sIndex = showSeconds ? clamp(Math.round(parts.seconds / secondStep), 0, sOptionsCount - 1) : 0;
  return {
    hours: parts.hours,
    minutes: mIndex * minuteStep,
    seconds: sIndex * secondStep,
  };
}

interface WheelSlotProps<V extends number | string> {
  slotIndex: number;
  offset: MotionValue<number>;
  option: WheelOption<V>;
  reduceMotion: boolean;
  columnDisabled: boolean;
  onSelectSlot: (slotIndex: number) => void;
}

function WheelSlot<V extends number | string>({
  slotIndex,
  offset,
  option,
  reduceMotion,
  columnDisabled,
  onSelectSlot,
}: WheelSlotProps<V>) {
  const isDisabled = columnDisabled || Boolean(option.disabled);

  const y = useTransform(offset, (latest) => (slotIndex - latest) * ITEM_HEIGHT);
  const rotateX = useTransform(offset, (latest) => {
    if (reduceMotion) return 0;
    const dist = slotIndex - latest;
    return clamp(dist * -24, -58, 58);
  });
  const scale = useTransform(offset, (latest) => {
    if (reduceMotion) return 1;
    const dist = Math.abs(slotIndex - latest);
    return Math.max(0.78, 1 - dist * 0.085);
  });
  const opacity = useTransform(offset, (latest) => {
    const dist = Math.abs(slotIndex - latest);
    if (dist > 2.6) return 0;
    if (isDisabled) return Math.max(0.08, 0.24 - dist * 0.06);
    return Math.max(0.18, 1 - dist * 0.34);
  });
  const isCenter = useTransform(offset, (latest) => Math.abs(slotIndex - latest) < 0.45);
  const [centered, setCentered] = useState(() => Math.abs(slotIndex - offset.get()) < 0.45);

  useMotionValueEvent(isCenter, "change", (next) => {
    setCentered(next);
  });

  return (
    <motion.button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      disabled={isDisabled}
      onClick={() => {
        if (!isDisabled) onSelectSlot(slotIndex);
      }}
      className={[
        "absolute inset-x-0 top-1/2 -mt-5 flex h-10 w-full select-none items-center justify-center bg-transparent p-0 [font-size:calc(1rem*var(--font-scale))] tabular-nums tracking-[-0.015em] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] backface-hidden",
        isDisabled
          ? "cursor-not-allowed [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]"
          : centered
            ? "cursor-pointer [font-weight:var(--font-weight-semibold)] text-[var(--text)]"
            : "cursor-pointer [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)] hover:text-[var(--text)]",
      ].join(" ")}
      style={{ y, rotateX, scale, opacity }}
    >
      {option.label}
    </motion.button>
  );
}

interface WheelColumnProps<V extends number | string> {
  options: WheelOption<V>[];
  value: V;
  onValueChange: (value: V) => void;
  loop: boolean;
  ariaLabel: string;
  disabled?: boolean;
  onNavigateColumn?: (direction: -1 | 1) => void;
  onConfirm?: () => void;
  columnRef?: (node: HTMLDivElement | null) => void;
}

function WheelColumn<V extends number | string>({
  options,
  value,
  onValueChange,
  loop,
  ariaLabel,
  disabled = false,
  onNavigateColumn,
  onConfirm,
  columnRef,
}: WheelColumnProps<V>) {
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useEffect(() => {
    motionTokensRef.current = motionTokens;
  }, [motionTokens]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasDisabledOption = useMemo(() => options.some((opt) => opt.disabled), [options]);
  const effectiveLoop = loop && !hasDisabledOption && options.length > 2;

  const activeIndex = useMemo(() => {
    const idx = options.findIndex((opt) => opt.value === value);
    if (idx >= 0) return idx;
    const firstEnabled = options.findIndex((opt) => !opt.disabled);
    return firstEnabled >= 0 ? firstEnabled : 0;
  }, [options, value]);

  const validIndices = useMemo(
    () => options.reduce<number[]>((acc, opt, idx) => {
      if (!opt.disabled) acc.push(idx);
      return acc;
    }, []),
    [options],
  );

  const minValidIndex = validIndices.length ? validIndices[0] : 0;
  const maxValidIndex = validIndices.length ? validIndices[validIndices.length - 1] : options.length - 1;

  const offset = useMotionValue(activeIndex);
  const [centerSlot, setCenterSlot] = useState(activeIndex);
  const animationRef = useRef<ReturnType<typeof animate> | null>(null);
  const wheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelDeltaAccRef = useRef(0);
  const draggingRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    startOffset: number;
    velocityPx: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  useMotionValueEvent(offset, "change", (latest) => {
    const rounded = Math.round(latest);
    setCenterSlot((prev) => (prev === rounded ? prev : rounded));
  });

  const stopAnimation = useCallback(() => {
    animationRef.current?.stop();
    animationRef.current = null;
  }, []);

  const findNearestValidOptionIndex = useCallback((rawSlot: number) => {
    if (!options.length) return 0;
    if (effectiveLoop) {
      const wrapped = wrapIndex(Math.round(rawSlot), options.length);
      if (!options[wrapped]?.disabled) return wrapped;
    }
    const clampedTarget = clamp(Math.round(rawSlot), minValidIndex, maxValidIndex);
    if (!options[clampedTarget]?.disabled) return clampedTarget;
    if (!validIndices.length) return 0;

    let best = validIndices[0];
    let bestDist = Math.abs(clampedTarget - best);
    for (const candidate of validIndices) {
      const dist = Math.abs(clampedTarget - candidate);
      if (dist < bestDist) {
        best = candidate;
        bestDist = dist;
      }
    }
    return best;
  }, [effectiveLoop, maxValidIndex, minValidIndex, options, validIndices]);

  const animateToSlot = useCallback((targetSlot: number, commit: boolean) => {
    stopAnimation();
    const len = options.length;
    if (!len) return;

    let finalSlot = targetSlot;
    if (effectiveLoop) {
      const wrapped = wrapIndex(Math.round(targetSlot), len);
      if (options[wrapped]?.disabled) {
        finalSlot = findNearestValidOptionIndex(targetSlot);
      } else {
        finalSlot = Math.round(targetSlot);
      }
    } else {
      finalSlot = findNearestValidOptionIndex(targetSlot);
    }

    const resolvedOptionIndex = effectiveLoop ? wrapIndex(finalSlot, len) : finalSlot;
    const chosen = options[resolvedOptionIndex];

    if (reduceMotion) {
      offset.set(finalSlot);
    } else {
      animationRef.current = animate(offset, finalSlot, {
        type: "spring",
        visualDuration: motionTokensRef.current.spring.snappy.visualDuration,
        bounce: motionTokensRef.current.bounce.crisp,
      });
    }

    if (commit && chosen && !chosen.disabled && chosen.value !== value) {
      onValueChange(chosen.value);
    }
  }, [effectiveLoop, findNearestValidOptionIndex, offset, onValueChange, options, reduceMotion, stopAnimation, value]);

  // Keep offset synchronized when controlled/external value changes (e.g. Now, Start/End tab switch, clamp)
  useEffect(() => {
    if (draggingRef.current) return;
    const len = options.length;
    if (!len) return;
    const current = offset.get();

    if (effectiveLoop) {
      const currentMod = wrapIndex(Math.round(current), len);
      if (currentMod === activeIndex && Math.abs(current - Math.round(current)) < 0.05) return;
      let delta = activeIndex - currentMod;
      if (delta > len / 2) delta -= len;
      if (delta < -len / 2) delta += len;
      const target = Math.round(current) + delta;
      stopAnimation();
      if (reduceMotion) {
        offset.set(target);
      } else {
        animationRef.current = animate(offset, target, {
          type: "spring",
          visualDuration: motionTokensRef.current.spring.snappy.visualDuration,
          bounce: motionTokensRef.current.bounce.subtle,
        });
      }
    } else {
      if (Math.abs(current - activeIndex) < 0.01) return;
      stopAnimation();
      if (reduceMotion) {
        offset.set(activeIndex);
      } else {
        animationRef.current = animate(offset, activeIndex, {
          type: "spring",
          visualDuration: motionTokensRef.current.spring.snappy.visualDuration,
          bounce: motionTokensRef.current.bounce.subtle,
        });
      }
    }
  }, [activeIndex, effectiveLoop, offset, options.length, reduceMotion, stopAnimation]);

  // Attach non-passive wheel listener so spinning doesn't scroll the host page
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const handleWheel = (event: WheelEvent) => {
      if (disabled) return;
      if (Math.abs(event.deltaY) < 0.5) return;
      event.preventDefault();
      event.stopPropagation();
      stopAnimation();

      wheelDeltaAccRef.current += event.deltaY;
      const stepDelta = wheelDeltaAccRef.current / ITEM_HEIGHT;
      wheelDeltaAccRef.current -= stepDelta * ITEM_HEIGHT;

      const rawNext = offset.get() + stepDelta;
      if (effectiveLoop) {
        offset.set(rawNext);
      } else {
        // Gentle rubber-band past valid boundaries
        if (rawNext < minValidIndex) {
          offset.set(minValidIndex + (rawNext - minValidIndex) * 0.25);
        } else if (rawNext > maxValidIndex) {
          offset.set(maxValidIndex + (rawNext - maxValidIndex) * 0.25);
        } else {
          offset.set(rawNext);
        }
      }

      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = setTimeout(() => {
        wheelTimerRef.current = null;
        animateToSlot(offset.get(), true);
      }, 95);
    };

    node.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      node.removeEventListener("wheel", handleWheel);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [animateToSlot, disabled, effectiveLoop, maxValidIndex, minValidIndex, offset, stopAnimation]);

  useEffect(() => () => {
    stopAnimation();
    if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
  }, [stopAnimation]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    stopAnimation();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: performance.now(),
      startOffset: offset.get(),
      velocityPx: 0,
      moved: false,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const totalMove = event.clientY - drag.startY;
    if (Math.abs(totalMove) > 4) drag.moved = true;

    const now = performance.now();
    const dt = Math.max(now - drag.lastTime, 1);
    drag.velocityPx = ((event.clientY - drag.lastY) / dt) * 1000;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    const raw = drag.startOffset - totalMove / ITEM_HEIGHT;
    if (effectiveLoop) {
      offset.set(raw);
    } else if (raw < minValidIndex) {
      offset.set(minValidIndex + (raw - minValidIndex) * 0.28);
    } else if (raw > maxValidIndex) {
      offset.set(maxValidIndex + (raw - maxValidIndex) * 0.28);
    } else {
      offset.set(raw);
    }
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    draggingRef.current = null;

    if (!drag.moved) return;
    suppressNextClickRef.current = true;
    requestAnimationFrame(() => {
      suppressNextClickRef.current = false;
    });

    const inertiaSteps = reduceMotion ? 0 : clamp((-drag.velocityPx / ITEM_HEIGHT) * 0.14, -4, 4);
    animateToSlot(offset.get() + inertiaSteps, true);
  };

  const handleSelectSlot = (slotIndex: number) => {
    if (disabled || suppressNextClickRef.current) return;
    animateToSlot(slotIndex, true);
  };

  const stepByValid = (delta: number) => {
    if (disabled || !validIndices.length) return;
    if (effectiveLoop) {
      const targetSlot = Math.round(offset.get()) + delta;
      animateToSlot(targetSlot, true);
      return;
    }
    const pos = validIndices.indexOf(activeIndex);
    const currentPos = pos >= 0 ? pos : 0;
    const nextPos = clamp(currentPos + delta, 0, validIndices.length - 1);
    animateToSlot(validIndices[nextPos], true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    switch (event.key) {
      case "ArrowUp":
        event.preventDefault();
        stepByValid(1);
        break;
      case "ArrowDown":
        event.preventDefault();
        stepByValid(-1);
        break;
      case "PageUp":
        event.preventDefault();
        stepByValid(5);
        break;
      case "PageDown":
        event.preventDefault();
        stepByValid(-5);
        break;
      case "Home":
        event.preventDefault();
        if (validIndices.length) animateToSlot(validIndices[0], true);
        break;
      case "End":
        event.preventDefault();
        if (validIndices.length) animateToSlot(validIndices[validIndices.length - 1], true);
        break;
      case "ArrowLeft":
        if (onNavigateColumn) {
          event.preventDefault();
          onNavigateColumn(-1);
        }
        break;
      case "ArrowRight":
        if (onNavigateColumn) {
          event.preventDefault();
          onNavigateColumn(1);
        }
        break;
      case "Enter":
        if (onConfirm) {
          event.preventDefault();
          onConfirm();
        }
        break;
    }
  };

  const activeOption = options[activeIndex] ?? options[0];
  const validNumericValues = validIndices.reduce<number[]>((acc, idx) => {
    const val = options[idx]?.value;
    if (typeof val === "number") acc.push(val);
    return acc;
  }, []);
  const numericMin = validNumericValues.length ? Math.min(...validNumericValues) : 0;
  const numericMax = validNumericValues.length ? Math.max(...validNumericValues) : Math.max(0, options.length - 1);
  const numericNow = typeof activeOption?.value === "number" ? (activeOption.value as number) : activeIndex;

  return (
    <div
      ref={(node) => {
        containerRef.current = node;
        columnRef?.(node);
      }}
      role="spinbutton"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={numericMin}
      aria-valuemax={numericMax}
      aria-valuenow={numericNow}
      aria-valuetext={activeOption?.label ?? ""}
      aria-disabled={disabled || undefined}
      aria-keyshortcuts="ArrowUp ArrowDown PageUp PageDown Home End ArrowLeft ArrowRight"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className={[
        "relative h-50 min-w-13.5 flex-1 touch-none select-none overflow-hidden rounded-[var(--radius-panel)] outline-none perspective-[640px] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2 focus-visible:bg-[color-mix(in_srgb,var(--focus)_6%,transparent)]",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-grab active:cursor-grabbing",
      ].join(" ")}
    >
      <div className="relative h-full w-full mask-[linear-gradient(to_bottom,transparent,black_22%,black_78%,transparent)] transform-3d">
        {VISIBLE_DELTA.map((delta) => {
          const slotIndex = centerSlot + delta;
          if (!effectiveLoop && (slotIndex < 0 || slotIndex >= options.length)) return null;
          const optionIndex = effectiveLoop ? wrapIndex(slotIndex, options.length) : slotIndex;
          const option = options[optionIndex];
          if (!option) return null;

          return (
            <WheelSlot
              key={slotIndex}
              slotIndex={slotIndex}
              offset={offset}
              option={option}
              reduceMotion={reduceMotion}
              columnDisabled={disabled}
              onSelectSlot={handleSelectSlot}
            />
          );
        })}
      </div>
    </div>
  );
}

export function WheelClock<T extends TimeValueType = "string">({
  valueType = "string" as T,
  selectionMode = "single",
  value,
  defaultValue,
  onValueChange,
  range,
  defaultRange,
  onRangeChange,
  hourCycle = "24h",
  minuteStep = 1,
  secondStep = 1,
  showSeconds = false,
  minTime,
  maxTime,
  allowOvernight = false,
  showSelectedTime = true,
  showFooter = false,
  showNow = true,
  nowLabel = "Now",
  doneLabel = "Done",
  onConfirm,
  disabled = false,
  ariaLabel = "Time wheel clock",
  className,
}: WheelClockProps<T>) {
  const safeMinuteStep = clamp(Math.trunc(minuteStep) || 1, 1, 30);
  const safeSecondStep = clamp(Math.trunc(secondStep) || 1, 1, 30);

  const [internalSingle, setInternalSingle] = useState<TimeValueFor<T> | undefined>(defaultValue);
  const [internalRange, setInternalRange] = useState<TimeRangeFor<T>>(defaultRange ?? {});
  const [activeEdge, setActiveEdge] = useState<WheelClockRangeEdge>("start");
  const columnRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tabRefs = useRef<Record<WheelClockRangeEdge, HTMLButtonElement | null>>({
    start: null,
    end: null,
  });
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const tabListId = useId();
  const layoutGroupId = useId();

  const currentSingle = value !== undefined ? value : internalSingle;
  const currentRange = range !== undefined ? range : internalRange;

  const globalMinParts = useMemo(() => parseTimeToParts(minTime), [minTime]);
  const globalMaxParts = useMemo(() => parseTimeToParts(maxTime), [maxTime]);
  const globalMinSec = globalMinParts ? timePartsToSeconds(globalMinParts) : 0;
  const globalMaxSec = globalMaxParts
    ? timePartsToSeconds(showSeconds ? globalMaxParts : { ...globalMaxParts, seconds: 59 })
    : 86399;

  const parsedSingle = useMemo(() => parseTimeToParts(currentSingle), [currentSingle]);
  const parsedFrom = useMemo(() => parseTimeToParts(currentRange.from), [currentRange.from]);
  const parsedTo = useMemo(() => parseTimeToParts(currentRange.to), [currentRange.to]);

  const activeReferenceRaw = selectionMode === "range"
    ? (activeEdge === "start" ? currentRange.from : currentRange.to)
    : currentSingle;

  // Visual fallback when uncontrolled & empty so drums sit cleanly on a valid initial time
  const defaultAnchor = useMemo(
    () => clampPartsToBounds({ hours: 9, minutes: 0, seconds: 0 }, globalMinSec, globalMaxSec, showSeconds),
    [globalMaxSec, globalMinSec, showSeconds],
  );

  const effectiveMinSec = useMemo(() => {
    if (selectionMode === "range" && activeEdge === "end" && !allowOvernight && parsedFrom) {
      return Math.max(globalMinSec, timePartsToSeconds(showSeconds ? parsedFrom : { ...parsedFrom, seconds: 0 }));
    }
    return globalMinSec;
  }, [activeEdge, allowOvernight, globalMinSec, parsedFrom, selectionMode, showSeconds]);

  const effectiveMaxSec = globalMaxSec;

  const activeParts: TimeParts = useMemo(() => {
    if (selectionMode === "range") {
      const raw = activeEdge === "start" ? parsedFrom : (parsedTo ?? parsedFrom);
      return clampPartsToBounds(raw ?? defaultAnchor, effectiveMinSec, effectiveMaxSec, showSeconds);
    }
    return clampPartsToBounds(parsedSingle ?? defaultAnchor, effectiveMinSec, effectiveMaxSec, showSeconds);
  }, [
    activeEdge,
    defaultAnchor,
    effectiveMaxSec,
    effectiveMinSec,
    parsedFrom,
    parsedSingle,
    parsedTo,
    selectionMode,
    showSeconds,
  ]);

  const commitParts = useCallback((nextRaw: TimeParts) => {
    const stepped = snapPartsToSteps(nextRaw, safeMinuteStep, safeSecondStep, showSeconds);
    const clamped = clampPartsToBounds(stepped, effectiveMinSec, effectiveMaxSec, showSeconds);

    if (selectionMode === "single") {
      const serialized = serializeTimeValue(clamped, valueType, showSeconds, currentSingle);
      if (value === undefined) setInternalSingle(serialized);
      onValueChange?.(serialized);
      return;
    }

    if (activeEdge === "start") {
      const nextFrom = serializeTimeValue(clamped, valueType, showSeconds, currentRange.from);
      let nextTo = currentRange.to;

      if (!allowOvernight && parsedTo) {
        const clampedSec = timePartsToSeconds(clamped);
        const currentToSec = timePartsToSeconds(showSeconds ? parsedTo : { ...parsedTo, seconds: 0 });
        if (currentToSec < clampedSec) {
          nextTo = serializeTimeValue(clamped, valueType, showSeconds, currentRange.to);
        }
      }

      const nextRange: TimeRangeFor<T> = { ...currentRange, from: nextFrom, to: nextTo };
      if (range === undefined) setInternalRange(nextRange);
      onRangeChange?.(nextRange);
    } else {
      const nextTo = serializeTimeValue(clamped, valueType, showSeconds, currentRange.to ?? currentRange.from);
      const ensuredFrom = currentRange.from ?? serializeTimeValue(
        clampPartsToBounds(parsedFrom ?? defaultAnchor, globalMinSec, globalMaxSec, showSeconds),
        valueType,
        showSeconds,
        currentRange.from,
      );
      const nextRange: TimeRangeFor<T> = { ...currentRange, from: ensuredFrom, to: nextTo };
      if (range === undefined) setInternalRange(nextRange);
      onRangeChange?.(nextRange);
    }
  }, [
    activeEdge,
    allowOvernight,
    currentRange,
    currentSingle,
    defaultAnchor,
    effectiveMaxSec,
    effectiveMinSec,
    globalMaxSec,
    globalMinSec,
    onRangeChange,
    onValueChange,
    parsedFrom,
    parsedTo,
    range,
    safeMinuteStep,
    safeSecondStep,
    selectionMode,
    showSeconds,
    value,
    valueType,
  ]);

  const activePeriod: "AM" | "PM" = activeParts.hours >= 12 ? "PM" : "AM";

  const hourOptions = useMemo<WheelOption<number>[]>(() => {
    if (hourCycle === "12h") {
      const base = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
      return base.map((h12) => {
        const h24 = activePeriod === "AM" ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
        const minInHour = h24 * 3600;
        const maxInHour = h24 * 3600 + 3599;
        const isDisabled = maxInHour < effectiveMinSec || minInHour > effectiveMaxSec;
        return { value: h12, label: pad2(h12), disabled: isDisabled };
      });
    }

    return Array.from({ length: 24 }, (_, h24) => {
      const minInHour = h24 * 3600;
      const maxInHour = h24 * 3600 + 3599;
      const isDisabled = maxInHour < effectiveMinSec || minInHour > effectiveMaxSec;
      return { value: h24, label: pad2(h24), disabled: isDisabled };
    });
  }, [activePeriod, effectiveMaxSec, effectiveMinSec, hourCycle]);

  const minuteOptions = useMemo<WheelOption<number>[]>(() => {
    const list: WheelOption<number>[] = [];
    for (let m = 0; m < 60; m += safeMinuteStep) {
      const minInMinute = activeParts.hours * 3600 + m * 60;
      const maxInMinute = minInMinute + (showSeconds ? 59 : 0);
      const isDisabled = maxInMinute < effectiveMinSec || minInMinute > effectiveMaxSec;
      list.push({ value: m, label: pad2(m), disabled: isDisabled });
    }
    return list;
  }, [activeParts.hours, effectiveMaxSec, effectiveMinSec, safeMinuteStep, showSeconds]);

  const secondOptions = useMemo<WheelOption<number>[]>(() => {
    const list: WheelOption<number>[] = [];
    for (let s = 0; s < 60; s += safeSecondStep) {
      const secTotal = activeParts.hours * 3600 + activeParts.minutes * 60 + s;
      const isDisabled = secTotal < effectiveMinSec || secTotal > effectiveMaxSec;
      list.push({ value: s, label: pad2(s), disabled: isDisabled });
    }
    return list;
  }, [activeParts.hours, activeParts.minutes, effectiveMaxSec, effectiveMinSec, safeSecondStep]);

  const periodOptions = useMemo<WheelOption<"AM" | "PM">[]>(() => {
    const amDisabled = 11 * 3600 + 3599 < effectiveMinSec || 0 > effectiveMaxSec;
    const pmDisabled = 23 * 3600 + 3599 < effectiveMinSec || 12 * 3600 > effectiveMaxSec;
    return [
      { value: "AM", label: "AM", disabled: amDisabled },
      { value: "PM", label: "PM", disabled: pmDisabled },
    ];
  }, [effectiveMaxSec, effectiveMinSec]);

  const activeHourValue = hourCycle === "12h"
    ? (activeParts.hours % 12 === 0 ? 12 : activeParts.hours % 12)
    : activeParts.hours;

  const totalColumns = 2 + (showSeconds ? 1 : 0) + (hourCycle === "12h" ? 1 : 0);

  const navigateColumn = (currentIdx: number, direction: -1 | 1) => {
    const nextIdx = clamp(currentIdx + direction, 0, totalColumns - 1);
    columnRefs.current[nextIdx]?.focus();
  };

  const handleNow = () => {
    const nowParts = getCurrentTimeParts(safeMinuteStep, safeSecondStep, showSeconds);
    commitParts(nowParts);
  };

  const singleDisplayParts = parsedSingle ?? activeParts;

  let colIdx = 0;
  const hourColIdx = colIdx++;
  const minuteColIdx = colIdx++;
  const secondColIdx = showSeconds ? colIdx++ : -1;
  const periodColIdx = hourCycle === "12h" ? colIdx++ : -1;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-value-reference={activeReferenceRaw ? "set" : "unset"}
      className={[
        "box-border flex w-full max-w-[320px] flex-col gap-3 rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--text)] shadow-[var(--shadow-resting)]",
        className,
      ].filter(Boolean).join(" ")}
    >
      {selectionMode === "range" ? (
        <div
          id={tabListId}
          role="tablist"
          aria-label="Select time range boundary"
          className="grid grid-cols-2 gap-1 rounded-[var(--radius-panel)] border border-[color-mix(in_srgb,var(--border)_75%,transparent)] bg-[var(--surface-muted)] p-1"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              const nextEdge: WheelClockRangeEdge = activeEdge === "start" ? "end" : "start";
              setActiveEdge(nextEdge);
              tabRefs.current[nextEdge]?.focus();
            }
          }}
        >
          {(["start", "end"] as const).map((edge) => {
            const selected = activeEdge === edge;
            const edgeParts = edge === "start" ? parsedFrom : parsedTo;
            return (
              <button
                key={edge}
                ref={(node) => { tabRefs.current[edge] = node; }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                disabled={disabled}
                onClick={() => setActiveEdge(edge)}
                className={[
                  "relative z-0 flex flex-col items-start rounded-[var(--radius-compact)] px-3 py-1.5 text-left outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] motion-reduce:duration-[0.01ms]",
                  disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                ].join(" ")}
              >
                {selected ? (
                  <motion.span
                    layoutId={`wheel-clock-edge-${layoutGroupId}`}
                    transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-[var(--radius-compact)] bg-[var(--surface)] shadow-[var(--shadow-control)]"
                  />
                ) : null}
                <span className="[font-size:calc(0.6875rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                  {edge === "start" ? "Start" : "End"}
                </span>
                <span className="[font-size:calc(0.875rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] tabular-nums text-[var(--text)]">
                  {edgeParts ? (
                    <RollingTimeText
                      parts={edgeParts}
                      hourCycle={hourCycle}
                      showSeconds={showSeconds}
                    />
                  ) : "--:--"}
                </span>
              </button>
            );
          })}
        </div>
      ) : showSelectedTime ? (
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex flex-col">
            <span className="[font-size:calc(0.6875rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] uppercase tracking-[0.04em] text-[var(--text-secondary)]">
              Selected time
            </span>
            <span
              className="[font-size:calc(1.125rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] tabular-nums tracking-[-0.02em] text-[var(--text)]"
              aria-live="polite"
            >
              <RollingTimeText
                parts={singleDisplayParts}
                hourCycle={hourCycle}
                showSeconds={showSeconds}
              />
            </span>
          </div>
          {showNow && !showFooter ? (
            <Button
              type="button"
              size="small"
              variant="text"
              tone="secondary"
              disabled={disabled}
              onClick={handleNow}
            >
              {nowLabel}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="relative flex items-center justify-center gap-1 px-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 rounded-[var(--radius-item)] border border-[color-mix(in_srgb,var(--border)_82%,transparent)] bg-[color-mix(in_srgb,var(--surface)_68%,var(--surface-muted))]"
        />

        <WheelColumn
          columnRef={(node) => { columnRefs.current[hourColIdx] = node; }}
          options={hourOptions}
          value={activeHourValue}
          loop
          disabled={disabled}
          ariaLabel={selectionMode === "range" ? `${activeEdge === "start" ? "Start" : "End"} hours` : "Hours"}
          onNavigateColumn={(dir) => navigateColumn(hourColIdx, dir)}
          onConfirm={onConfirm}
          onValueChange={(nextHourVal) => {
            const nextH24 = hourCycle === "12h"
              ? activePeriod === "AM"
                ? (nextHourVal === 12 ? 0 : nextHourVal)
                : (nextHourVal === 12 ? 12 : nextHourVal + 12)
              : nextHourVal;
            commitParts({ ...activeParts, hours: nextH24 });
          }}
        />

        <span
          aria-hidden="true"
          className="relative z-10 select-none pb-0.5 [font-size:calc(1rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] text-[var(--text-secondary)]"
        >
          :
        </span>

        <WheelColumn
          columnRef={(node) => { columnRefs.current[minuteColIdx] = node; }}
          options={minuteOptions}
          value={activeParts.minutes}
          loop
          disabled={disabled}
          ariaLabel={selectionMode === "range" ? `${activeEdge === "start" ? "Start" : "End"} minutes` : "Minutes"}
          onNavigateColumn={(dir) => navigateColumn(minuteColIdx, dir)}
          onConfirm={onConfirm}
          onValueChange={(nextMin) => commitParts({ ...activeParts, minutes: nextMin })}
        />

        {showSeconds ? (
          <>
            <span
              aria-hidden="true"
              className="relative z-10 select-none pb-0.5 [font-size:calc(1rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] text-[var(--text-secondary)]"
            >
              :
            </span>
            <WheelColumn
              columnRef={(node) => { columnRefs.current[secondColIdx] = node; }}
              options={secondOptions}
              value={activeParts.seconds}
              loop
              disabled={disabled}
              ariaLabel={selectionMode === "range" ? `${activeEdge === "start" ? "Start" : "End"} seconds` : "Seconds"}
              onNavigateColumn={(dir) => navigateColumn(secondColIdx, dir)}
              onConfirm={onConfirm}
              onValueChange={(nextSec) => commitParts({ ...activeParts, seconds: nextSec })}
            />
          </>
        ) : null}

        {hourCycle === "12h" ? (
          <WheelColumn
            columnRef={(node) => { columnRefs.current[periodColIdx] = node; }}
            options={periodOptions}
            value={activePeriod}
            loop={false}
            disabled={disabled}
            ariaLabel={selectionMode === "range" ? `${activeEdge === "start" ? "Start" : "End"} AM or PM` : "AM or PM"}
            onNavigateColumn={(dir) => navigateColumn(periodColIdx, dir)}
            onConfirm={onConfirm}
            onValueChange={(nextPeriod) => {
              const shiftedHours = nextPeriod === "AM"
                ? (activeParts.hours >= 12 ? activeParts.hours - 12 : activeParts.hours)
                : (activeParts.hours < 12 ? activeParts.hours + 12 : activeParts.hours);
              commitParts({ ...activeParts, hours: shiftedHours });
            }}
          />
        ) : null}
      </div>

      {showFooter ? (
        <div className="flex items-center justify-between gap-2 border-t border-[color-mix(in_srgb,var(--border)_65%,transparent)] pt-3">
          <div>
            {showNow ? (
              <Button
                type="button"
                size="small"
                variant="text"
                tone="secondary"
                disabled={disabled}
                onClick={handleNow}
              >
                {nowLabel}
              </Button>
            ) : null}
          </div>
          {onConfirm ? (
            <Button
              type="button"
              size="small"
              variant="filled"
              tone="primary"
              disabled={disabled}
              onClick={onConfirm}
            >
              {doneLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
