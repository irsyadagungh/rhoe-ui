"use client";

import {
  useId,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { Badge, type BadgeTone } from "../badge/badge";
import { MorphingText } from "../morphing-text/morphing-text";
import { RollingNumber } from "../rolling-number/rolling-number";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type MetricCardVariant = "bordered" | "filled" | "elevated" | "ghost";

export interface MetricCardProps {
  /** Metric label displayed at the top-left of the card. */
  label: string;
  /** Numeric value animated with RollingNumber. */
  value: number;
  /** Supporting context displayed beneath the value. */
  context: string;
  /** Optional text prefix rendered directly before value (e.g. "$"). */
  prefix?: string;
  /** Optional text suffix rendered directly after value (e.g. "%", "ms", "/mo"). */
  suffix?: string;
  /** Optional badge text rendered at the top-right (e.g. "+18.4%", "Live"). */
  badge?: string;
  /** Semantic color tone for the optional badge. Defaults to "neutral". */
  badgeTone?: BadgeTone;
  /** Number formatting options forwarded to RollingNumber. */
  format?: Intl.NumberFormatOptions;
  /** Locale forwarded to RollingNumber. Defaults to "en-US". */
  locale?: Intl.LocalesArgument;
  /** Visual surface treatment. Defaults to "bordered". */
  variant?: MetricCardVariant;
  /** Enables a subtle cursor-following radial spotlight over any variant. Defaults to false. */
  spotlight?: boolean;
  /** Enables gentle hover lift on pointer hover (defaults to true for clickable non-ghost cards). */
  interactive?: boolean;
  /** Makes the metric card clickable/selectable (e.g. to switch an associated chart). */
  onClick?: () => void;
  /** Marks this metric card as selected with visual emphasis and aria-pressed="true". */
  selected?: boolean;
  /** Optional accessible label override when the card is clickable. */
  ariaLabel?: string;
  /** Additional CSS class names for the card container. */
  className?: string;
  /** Optional inline styles for the card container. */
  style?: CSSProperties;
}

const variantClasses: Record<MetricCardVariant, string> = {
  bordered: "rounded-[var(--radius-shell)] border border-[var(--border)] bg-[var(--surface)]",
  /* BACKUP: filled: "border-transparent bg-[var(--surface-muted)]", */
  filled: "rounded-[var(--radius-shell)] border border-transparent bg-[var(--surface)]",
  elevated:
    "rounded-[var(--radius-shell)] border border-[color-mix(in_srgb,var(--border)_75%,transparent)] bg-[var(--surface)] shadow-[0_4px_14px_-6px_color-mix(in_srgb,var(--text)_10%,transparent)]",
  ghost: "rounded-none border-0 bg-transparent shadow-none",
};

export function MetricCard({
  label,
  value,
  context,
  prefix,
  suffix,
  badge,
  badgeTone = "neutral",
  format,
  locale = "en-US",
  variant = "bordered",
  spotlight = false,
  interactive,
  onClick,
  selected = false,
  ariaLabel,
  className,
  style,
}: MetricCardProps) {
  const labelId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [hovered, setHovered] = useState(false);

  const pointerX = useMotionValue(-300);
  const pointerY = useMotionValue(-300);
  const spotlightBackground = useMotionTemplate`radial-gradient(240px circle at ${pointerX}px ${pointerY}px, color-mix(in srgb, var(--focus) 12%, transparent), transparent 72%)`;

  const isClickable = Boolean(onClick);
  const isGhost = variant === "ghost";
  const liftEnabled = interactive ?? (isClickable && !isGhost);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!spotlight || reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(event.clientX - rect.left);
    pointerY.set(event.clientY - rect.top);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!onClick) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <motion.article
      aria-labelledby={ariaLabel ? undefined : labelId}
      aria-label={ariaLabel}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-pressed={isClickable ? selected : undefined}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      whileHover={liftEnabled && !reduceMotion ? { y: -1.5 } : undefined}
      whileTap={isClickable && !isGhost && !reduceMotion ? { y: 0 } : undefined}
      transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
      style={style}
      className={[
        "relative flex w-full flex-col justify-between gap-4 overflow-hidden p-5 text-left text-[var(--text)] transition-[border-color,box-shadow,background-color] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
        variantClasses[variant],
        liftEnabled &&
          variant !== "filled" &&
          !isGhost &&
          !selected &&
          "hover:border-[color-mix(in_srgb,var(--text)_16%,var(--border))]",
        isGhost &&
          isClickable &&
          !selected &&
          "hover:bg-[color-mix(in_srgb,var(--surface-muted)_45%,transparent)]",
        selected &&
          !isGhost &&
          "border-[var(--focus)] ring-1 ring-[color-mix(in_srgb,var(--focus)_28%,transparent)]",
        selected &&
          isGhost &&
          "bg-[color-mix(in_srgb,var(--surface-muted)_65%,transparent)]",
        isClickable &&
          "cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-[-2px]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {spotlight && !reduceMotion ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-[var(--duration-standard)]"
          style={{ background: spotlightBackground, opacity: hovered ? 1 : 0 }}
        />
      ) : null}

      <div className="relative z-[1] flex items-center justify-between gap-3">
        <p
          id={labelId}
          className="truncate [font-size:calc(0.8125rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]"
        >
          {label}
        </p>
        {badge ? (
          <Badge variant="filled" tone={badgeTone} className="shrink-0">
            <MorphingText value={badge} />
          </Badge>
        ) : null}
      </div>

      <div className="relative z-[1] flex flex-col gap-1.5">
        <div className="flex items-baseline gap-1 text-[var(--text)]">
          {prefix ? (
            <span className="[font-size:calc(1.375rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] leading-none text-[var(--text-secondary)]">
              {prefix}
            </span>
          ) : null}
          <RollingNumber
            value={value}
            locale={locale}
            format={format}
            className="[font-size:calc(2.125rem*var(--font-scale))] [font-weight:var(--font-weight-bold)] leading-none tracking-[-0.03em] text-[var(--text)]"
          />
          {suffix ? (
            <span className="[font-size:calc(0.9375rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] leading-none text-[var(--text-secondary)]">
              {suffix}
            </span>
          ) : null}
        </div>

        <p className="[font-size:calc(0.75rem*var(--font-scale))] leading-snug text-[var(--text-secondary)]">
          <MorphingText value={context} />
        </p>
      </div>
    </motion.article>
  );
}
