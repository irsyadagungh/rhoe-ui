"use client";

import {
  useId,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { Badge, type BadgeTone } from "../badge/badge";
import {
  Button,
  ButtonLink,
  type ButtonTone,
  type ButtonVariant,
} from "../button/button";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type CardVariant = "bordered" | "filled" | "elevated";

export interface CardAction {
  /** Label rendered inside the footer action button. */
  label: string;
  /** Click handler for button action. */
  onClick?: () => void;
  /** Link destination when rendering an anchor action. */
  href?: string;
  /** Button visual style. Defaults to "bordered". */
  variant?: ButtonVariant;
  /** Semantic color tone. Defaults to "secondary". */
  tone?: ButtonTone;
  /** Optional leading icon inside the button. */
  icon?: ReactNode;
  /** Disables the footer action button. */
  disabled?: boolean;
}

export interface CardProps {
  /** Leading icon rendered in the top-left header slot. */
  icon?: ReactNode;
  /** Card title rendered beside the icon. */
  title: ReactNode;
  /** Optional subtitle rendered directly beneath the title. */
  subtitle?: ReactNode;
  /** Optional badge rendered in the top-right corner of the header. */
  badge?: ReactNode;
  /** Semantic color tone for the header badge. Defaults to "neutral". */
  badgeTone?: BadgeTone;
  /** Main body description text or content. */
  description?: ReactNode;
  /** Optional extra body content rendered below the description. */
  children?: ReactNode;
  /** Left-side footer context (plain text or custom ReactNode). */
  footerContext?: ReactNode;
  /** Optional right-side footer button or link action. */
  action?: CardAction;
  /** Visual surface treatment. Defaults to "bordered". */
  variant?: CardVariant;
  /** Enables a subtle cursor-following radial spotlight over any variant. Defaults to false. */
  spotlight?: boolean;
  /** Enables gentle hover lift even without onClick/href. */
  interactive?: boolean;
  /** Makes the entire card navigate to this URL when clicked. */
  href?: string;
  /** Makes the entire card trigger this handler when clicked. */
  onClick?: () => void;
  /** Accessible label for the whole-card link or button when href/onClick is set. */
  cardAriaLabel?: string;
  /** Additional CSS class names for the card container. */
  className?: string;
  /** Optional inline styles for the card container. */
  style?: CSSProperties;
}

const variantClasses: Record<CardVariant, string> = {
  bordered: "border-[var(--border)] bg-[var(--surface)]",
  /* BACKUP: filled: "border-transparent bg-[var(--surface-muted)]", */
  filled: "border-transparent bg-[var(--surface)]",
  elevated:
    "border-[color-mix(in_srgb,var(--border)_75%,transparent)] bg-[var(--surface)] shadow-[0_4px_14px_-6px_color-mix(in_srgb,var(--text)_10%,transparent)]",
};

export function Card({
  icon,
  title,
  subtitle,
  badge,
  badgeTone = "neutral",
  description,
  children,
  footerContext,
  action,
  variant = "bordered",
  spotlight = false,
  interactive,
  href,
  onClick,
  cardAriaLabel,
  className,
  style,
}: CardProps) {
  const titleId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [hovered, setHovered] = useState(false);

  const pointerX = useMotionValue(-300);
  const pointerY = useMotionValue(-300);
  const spotlightBackground = useMotionTemplate`radial-gradient(260px circle at ${pointerX}px ${pointerY}px, color-mix(in srgb, var(--focus) 12%, transparent), transparent 72%)`;

  const isClickable = Boolean(href || onClick);
  const liftEnabled = interactive ?? isClickable;
  const hasFooter = footerContext !== undefined || action !== undefined;

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!spotlight || reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(event.clientX - rect.left);
    pointerY.set(event.clientY - rect.top);
  };

  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    if (!onClick || href) return;
    if ((event.target as HTMLElement).closest("a, button")) return;
    onClick();
  };

  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!onClick || href) return;
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <motion.article
      aria-labelledby={titleId}
      role={onClick && !href ? "button" : undefined}
      tabIndex={onClick && !href ? 0 : undefined}
      aria-label={onClick && !href ? cardAriaLabel : undefined}
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      whileHover={liftEnabled && !reduceMotion ? { y: -1.5 } : undefined}
      whileTap={isClickable && !reduceMotion ? { y: 0 } : undefined}
      transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
      style={style}
      className={[
        "group relative flex w-full flex-col justify-between overflow-hidden rounded-[var(--radius-shell)] border p-6 text-[var(--text)] transition-[border-color,box-shadow,background-color] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
        variantClasses[variant],
        liftEnabled &&
          variant !== "filled" &&
          "hover:border-[color-mix(in_srgb,var(--text)_16%,var(--border))]",
        isClickable && "cursor-pointer",
        onClick &&
          !href &&
          "focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-3",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Stretched anchor overlay when href is set so footer buttons stay cleanly clickable without nested <a>/<button> */}
      {href ? (
        <a
          href={href}
          aria-label={cardAriaLabel}
          aria-labelledby={cardAriaLabel ? undefined : titleId}
          className="absolute inset-0 z-[1] rounded-[inherit] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-[-2px]"
        />
      ) : null}

      {/* Cursor-following spotlight surface layer */}
      {spotlight && !reduceMotion ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-[var(--duration-standard)]"
          style={{ background: spotlightBackground, opacity: hovered ? 1 : 0 }}
        />
      ) : null}

      <div className="relative z-[2] flex flex-col gap-4 pointer-events-none">
        {/* Row 1: Header — Icon + Title/Subtitle on left, Badge on top-right */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3.5">
            {icon ? (
              <span
                className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-item)] border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] [&_svg]:size-[18px]"
                aria-hidden="true"
              >
                {icon}
              </span>
            ) : null}
            <div className="flex min-w-0 flex-col gap-0.5 pt-0.5">
              <h3
                id={titleId}
                className="truncate [font-size:calc(1rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] leading-snug tracking-[-0.015em] text-[var(--text)]"
              >
                {title}
              </h3>
              {subtitle ? (
                <p className="truncate [font-size:calc(0.8125rem*var(--font-scale))] leading-snug text-[var(--text-secondary)]">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          {badge !== undefined && badge !== null ? (
            <Badge variant="filled" tone={badgeTone} className="shrink-0">
              {badge}
            </Badge>
          ) : null}
        </div>

        {/* Row 2: Content — Description + optional children */}
        {description || children ? (
          <div className="flex flex-col gap-3">
            {description ? (
              <p className="[font-size:calc(0.875rem*var(--font-scale))] leading-relaxed text-[var(--text-secondary)]">
                {description}
              </p>
            ) : null}
            {children ? <div className="pointer-events-auto">{children}</div> : null}
          </div>
        ) : null}
      </div>

      {/* Row 3: Footer — Context on left, optional Action button on right */}
      {hasFooter ? (
        <div className="relative z-[2] mt-5 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4 pointer-events-none">
          <div className="min-w-0 [font-size:calc(0.75rem*var(--font-scale))] text-[var(--text-secondary)] pointer-events-auto">
            {footerContext}
          </div>
          {action ? (
            <div className="shrink-0 pointer-events-auto">
              {action.href ? (
                <ButtonLink
                  href={action.href}
                  size="small"
                  variant={action.variant ?? "bordered"}
                  tone={action.tone ?? "secondary"}
                  icon={action.icon}
                  onClick={(event) => event.stopPropagation()}
                >
                  {action.label}
                </ButtonLink>
              ) : (
                <Button
                  type="button"
                  size="small"
                  variant={action.variant ?? "bordered"}
                  tone={action.tone ?? "secondary"}
                  icon={action.icon}
                  disabled={action.disabled}
                  onClick={(event) => {
                    event.stopPropagation();
                    action.onClick?.();
                  }}
                >
                  {action.label}
                </Button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </motion.article>
  );
}
