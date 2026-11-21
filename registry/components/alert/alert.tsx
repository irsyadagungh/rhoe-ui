"use client";

import {
  forwardRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MorphingText } from "../morphing-text/morphing-text";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type AlertTone = "neutral" | "info" | "success" | "warning" | "danger";
export type AlertVariant = "filled" | "bordered" | "accent";

export interface AlertProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  /** Semantic status tone. Defaults to "neutral". */
  tone?: AlertTone;
  /** Visual surface treatment. Defaults to "filled". */
  variant?: AlertVariant;
  /** Optional concise heading for the notice. */
  title?: ReactNode;
  /** Supporting message body. */
  description?: ReactNode;
  /** Optional custom body content rendered below description. */
  children?: ReactNode;
  /** Leading icon. Pass `false` to hide the default semantic icon. */
  icon?: ReactNode | false;
  /** Optional contextual action element (such as a compact button or link). */
  action?: ReactNode;
  /** Shows a dismiss button and animates the alert out when dismissed. Defaults to false. */
  dismissible?: boolean;
  /** Accessible label for the dismiss button. Defaults to "Dismiss alert". */
  dismissLabel?: string;
  /** Controlled visibility state. */
  open?: boolean;
  /** Initial uncontrolled visibility state. Defaults to true. */
  defaultOpen?: boolean;
  /** Called when visibility changes via dismissal. */
  onOpenChange?: (open: boolean) => void;
  /** Called when the dismiss button is activated. */
  onDismiss?: () => void;
}

const defaultIcons: Record<AlertTone, ReactNode> = {
  neutral: <Info />,
  info: <Info />,
  success: <CircleCheck />,
  warning: <TriangleAlert />,
  danger: <CircleAlert />,
};

const toneVariables: Record<AlertTone, string> = {
  neutral:
    "[--alert-accent:var(--text-secondary)] [--alert-bg:var(--surface-muted)] [--alert-fg:var(--text)] [--alert-muted:var(--text-secondary)] [--alert-border:var(--border)]",
  info:
    "[--alert-accent:var(--info)] [--alert-bg:var(--info-surface)] [--alert-fg:var(--info-surface-foreground)] [--alert-muted:color-mix(in_srgb,var(--info-surface-foreground)_82%,transparent)] [--alert-border:color-mix(in_srgb,var(--info-surface-foreground)_34%,transparent)]",
  success:
    "[--alert-accent:var(--success)] [--alert-bg:var(--success-surface)] [--alert-fg:var(--success-surface-foreground)] [--alert-muted:color-mix(in_srgb,var(--success-surface-foreground)_82%,transparent)] [--alert-border:color-mix(in_srgb,var(--success-surface-foreground)_34%,transparent)]",
  warning:
    "[--alert-accent:var(--warning)] [--alert-bg:var(--warning-surface)] [--alert-fg:var(--warning-surface-foreground)] [--alert-muted:color-mix(in_srgb,var(--warning-surface-foreground)_82%,transparent)] [--alert-border:color-mix(in_srgb,var(--warning-surface-foreground)_34%,transparent)]",
  danger:
    "[--alert-accent:var(--danger)] [--alert-bg:var(--danger-surface)] [--alert-fg:var(--danger-surface-foreground)] [--alert-muted:color-mix(in_srgb,var(--danger-surface-foreground)_82%,transparent)] [--alert-border:color-mix(in_srgb,var(--danger-surface-foreground)_34%,transparent)]",
};

const variantClasses: Record<AlertVariant, string> = {
  filled:
    "border border-transparent bg-[var(--alert-bg)] text-[var(--alert-fg)]",
  bordered:
    "border border-[var(--alert-border)] bg-[color-mix(in_srgb,var(--alert-bg)_54%,var(--surface))] text-[var(--alert-fg)]",
  accent:
    "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] pl-[18px]",
};

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  {
    tone = "neutral",
    variant = "filled",
    title,
    description,
    children,
    icon,
    action,
    dismissible = false,
    dismissLabel = "Dismiss alert",
    open,
    defaultOpen = true,
    onOpenChange,
    onDismiss,
    role,
    className,
    ...props
  },
  ref,
) {
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [internalOpen, setInternalOpen] = useState(defaultOpen);

  const isVisible = open !== undefined ? open : internalOpen;
  const resolvedRole =
    role ?? (tone === "danger" || tone === "warning" ? "alert" : "status");
  const resolvedIcon = icon === false ? null : (icon ?? defaultIcons[tone]);

  const handleDismiss = () => {
    if (open === undefined) setInternalOpen(false);
    onOpenChange?.(false);
    onDismiss?.();
  };

  return (
    <AnimatePresence initial={false}>
      {isVisible ? (
        <motion.div
          key="alert"
          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
          transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
          className="w-full overflow-hidden"
        >
          <div
            ref={ref}
            role={resolvedRole}
            aria-atomic="true"
            data-tone={tone}
            data-variant={variant}
            className={[
              "relative flex w-full items-start gap-3 rounded-[var(--radius-panel)] px-4 py-3.5 font-[inherit] [font-size:calc(0.84375rem*var(--font-scale))] leading-relaxed",
              toneVariables[tone],
              variantClasses[variant],
              className,
            ]
              .filter(Boolean)
              .join(" ")}
            {...props}
          >
            {variant === "accent" ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2.5 left-1.5 w-[3px] rounded-full bg-[var(--alert-accent)]"
              />
            ) : null}

            {resolvedIcon ? (
              <span
                aria-hidden="true"
                className={[
                  "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center [&_svg]:size-[17px]",
                  variant === "accent"
                    ? "text-[var(--alert-accent)]"
                    : "text-[var(--alert-fg)]",
                ].join(" ")}
              >
                {resolvedIcon}
              </span>
            ) : null}

            <div className="min-w-0 flex-1">
              {title ? (
                <div className="[font-size:calc(0.875rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] leading-snug tracking-[-0.01em]">
                  {typeof title === "string" ? (
                    <MorphingText value={title} aria-live="off" />
                  ) : (
                    title
                  )}
                </div>
              ) : null}
              {description ? (
                <p
                  className={[
                    "m-0 leading-relaxed",
                    title ? "mt-1" : "",
                    variant === "accent"
                      ? "text-[var(--text-secondary)]"
                      : "text-[var(--alert-muted)]",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {description}
                </p>
              ) : null}
              {children ? (
                <div
                  className={[
                    title || description ? "mt-2" : "",
                    variant === "accent"
                      ? "text-[var(--text-secondary)]"
                      : "text-[var(--alert-muted)]",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {children}
                </div>
              ) : null}
              {action ? <div className="mt-2.5 flex flex-wrap items-center gap-2">{action}</div> : null}
            </div>

            {dismissible ? (
              <button
                type="button"
                aria-label={dismissLabel}
                onClick={handleDismiss}
                className={[
                  "-mr-1 -mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-subtle)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
                  variant === "accent"
                    ? "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                    : "text-[var(--alert-muted)] hover:bg-[color-mix(in_srgb,var(--alert-fg)_12%,transparent)] hover:text-[var(--alert-fg)]",
                ].join(" ")}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
});
