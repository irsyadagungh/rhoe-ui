"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type SegmentedControlSize = "small" | "medium" | "large";
export type SegmentedControlVariant = "filled" | "bordered";

export interface SegmentedControlItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
}

export interface SegmentedControlProps {
  items: readonly SegmentedControlItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: SegmentedControlVariant;
  size?: SegmentedControlSize;
  fullWidth?: boolean;
  disabled?: boolean;
  name?: string;
  ariaLabel?: string;
  className?: string;
}

const trackSizeClasses: Record<SegmentedControlSize, string> = {
  small: "p-[3px] rounded-[13px]",
  medium: "p-1 rounded-[16px]",
  large: "p-[5px] rounded-[19px]",
};

const indicatorRadiusBySize: Record<SegmentedControlSize, number> = {
  small: 10,
  medium: 12,
  large: 14,
};

const trackVariantClasses: Record<SegmentedControlVariant, string> = {
  filled: "bg-[var(--surface-muted)] border border-transparent",
  bordered: "bg-[var(--surface)] border border-[var(--border)]",
};

const indicatorVariantClasses: Record<SegmentedControlVariant, string> = {
  filled:
    "bg-[var(--surface)] shadow-[var(--shadow-control)] ring-1 ring-[color-mix(in_srgb,var(--border)_70%,transparent)]",
  bordered:
    "bg-[var(--surface-muted)] ring-1 ring-[color-mix(in_srgb,var(--text)_8%,var(--border))]",
};

const itemSizeClasses: Record<SegmentedControlSize, string> = {
  small: "min-h-[28px] px-3 text-xs gap-1.5 rounded-[10px]",
  medium: "min-h-[34px] px-4 [font-size:calc(0.8125rem*var(--font-scale))] gap-1.5 rounded-[12px]",
  large: "min-h-[38px] px-5 text-sm gap-2 rounded-[14px]",
};

export function SegmentedControl({
  items,
  value,
  defaultValue,
  onValueChange,
  variant = "filled",
  size = "medium",
  fullWidth = false,
  disabled = false,
  name,
  ariaLabel = "Options",
  className,
}: SegmentedControlProps) {
  const indicatorId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const itemRefs = useRef(new Map<string, HTMLButtonElement>());

  const firstEnabled =
    items.find((item) => !item.disabled)?.value ?? items[0]?.value ?? "";
  const [internalValue, setInternalValue] = useState<string>(
    defaultValue ?? firstEnabled,
  );

  const requested = value ?? internalValue;
  const activeValue = items.some((item) => item.value === requested)
    ? requested
    : firstEnabled;

  const select = (nextValue: string) => {
    if (disabled) return;
    const target = items.find((item) => item.value === nextValue);
    if (!target || target.disabled) return;
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const enabledIndices = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx !== -1);
    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(index);
    let nextIdx: number | undefined;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      const nextPos =
        currentPos === -1 ? 0 : (currentPos + 1) % enabledIndices.length;
      nextIdx = enabledIndices[nextPos];
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      const prevPos =
        currentPos === -1
          ? 0
          : (currentPos - 1 + enabledIndices.length) % enabledIndices.length;
      nextIdx = enabledIndices[prevPos];
    } else if (event.key === "Home") {
      nextIdx = enabledIndices[0];
    } else if (event.key === "End") {
      nextIdx = enabledIndices[enabledIndices.length - 1];
    } else {
      return;
    }

    if (nextIdx === undefined) return;
    event.preventDefault();
    const nextItem = items[nextIdx];
    if (!nextItem) return;
    select(nextItem.value);
    itemRefs.current.get(nextItem.value)?.focus();
  };

  const indicatorTransition = reduceMotion
    ? { duration: 0 }
    : motionTokens.spring.snappy;

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={[
        fullWidth ? "flex w-full" : "inline-flex w-fit max-w-full",
        "items-center select-none transition-colors duration-[var(--duration-fast)]",
        trackVariantClasses[variant],
        trackSizeClasses[size],
        disabled ? "cursor-not-allowed opacity-50" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {name ? <input type="hidden" name={name} value={activeValue} /> : null}
      {items.map((item, index) => {
        const active = item.value === activeValue;
        const itemDisabled = disabled || Boolean(item.disabled);

        return (
          <button
            key={item.value}
            ref={(node) => {
              if (node) itemRefs.current.set(item.value, node);
              else itemRefs.current.delete(item.value);
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={item.ariaLabel}
            disabled={itemDisabled}
            tabIndex={active ? 0 : -1}
            onClick={() => select(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={[
              "relative z-0 inline-flex items-center justify-center whitespace-nowrap [font-weight:var(--font-weight-medium)] tracking-[-0.01em] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] [webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-45",
              fullWidth ? "min-w-0 flex-1" : "",
              itemSizeClasses[size],
              active
                ? "text-[var(--text)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text)]",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {active ? (
              <motion.span
                aria-hidden="true"
                layoutId={indicatorId}
                style={{ borderRadius: indicatorRadiusBySize[size] }}
                transition={indicatorTransition}
                className={[
                  "pointer-events-none absolute inset-0 rounded-[inherit]",
                  indicatorVariantClasses[variant],
                ].join(" ")}
              />
            ) : null}
            {item.icon ? (
              <span
                aria-hidden="true"
                className="relative z-10 inline-flex shrink-0 items-center justify-center [&_svg]:size-3.5"
              >
                {item.icon}
              </span>
            ) : null}
            <span className="relative z-10 truncate">{item.label}</span>
            {item.badge ? (
              <span
                className={[
                  "relative z-10 inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 [font-size:calc(0.625rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] leading-none text-[var(--text)]",
                  variant === "bordered" && active
                    ? "bg-[var(--surface)]"
                    : "bg-[color-mix(in_srgb,var(--primary)_10%,transparent)]",
                ].join(" ")}
              >
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
