"use client";

import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type EmptyStateVariant = "subtle" | "bordered" | "dashed";
export type EmptyStateSize = "small" | "medium" | "large";
export type EmptyStateAlign = "center" | "start";
export type EmptyStateHeadingLevel = "h2" | "h3" | "h4";

export interface EmptyStateProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  /** Leading visual icon or illustration emblem. */
  icon?: ReactNode;
  /** Primary heading explaining the empty or zero state. */
  title: ReactNode;
  /** Semantic heading element level for `title`. Defaults to "h3". */
  headingLevel?: EmptyStateHeadingLevel;
  /** Optional supporting explanation or next-step guidance. */
  description?: ReactNode;
  /** Primary action control (for example, a Button to create an item or reset filters). */
  action?: ReactNode;
  /** Optional secondary supporting action. */
  secondaryAction?: ReactNode;
  /** Surface container style. Defaults to "bordered". */
  variant?: EmptyStateVariant;
  /** Padding and typography scale. Defaults to "medium". */
  size?: EmptyStateSize;
  /** Content alignment inside the empty state container. Defaults to "center". */
  align?: EmptyStateAlign;
  /** Optional additional custom content rendered below the actions. */
  children?: ReactNode;
}

const variantClasses: Record<EmptyStateVariant, string> = {
  subtle: "bg-transparent border border-transparent",
  bordered: "bg-[var(--surface)] border border-[var(--border)]",
  dashed: "bg-[color-mix(in_srgb,var(--surface)_60%,transparent)] border border-dashed border-[var(--border)]",
};

const sizeConfig: Record<
  EmptyStateSize,
  {
    padding: string;
    iconBox: string;
    title: string;
    description: string;
    gap: string;
  }
> = {
  small: {
    padding: "px-5 py-7",
    iconBox: "size-10 rounded-[var(--radius-compact)] [&_svg]:size-[18px]",
    title: "[font-size:calc(0.90625rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)]",
    description: "[font-size:calc(0.8125rem*var(--font-scale))]",
    gap: "gap-2.5",
  },
  medium: {
    padding: "px-6 py-10",
    iconBox: "size-12 rounded-[var(--radius-item)] [&_svg]:size-5",
    title: "[font-size:calc(1rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)]",
    description: "[font-size:calc(0.84375rem*var(--font-scale))]",
    gap: "gap-3",
  },
  large: {
    padding: "px-8 py-14",
    iconBox: "size-14 rounded-[var(--radius-panel)] [&_svg]:size-6",
    title: "[font-size:calc(1.125rem*var(--font-scale))] [font-weight:var(--font-weight-bold)]",
    description: "[font-size:calc(0.90625rem*var(--font-scale))]",
    gap: "gap-3.5",
  },
};

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  {
    icon,
    title,
    headingLevel = "h3",
    description,
    action,
    secondaryAction,
    variant = "bordered",
    size = "medium",
    align = "center",
    children,
    className,
    ...props
  },
  ref,
) {
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const scale = sizeConfig[size];
  const isCentered = align === "center";
  const Heading = headingLevel;

  return (
    <div
      ref={ref}
      className={[
        "w-full rounded-[var(--radius-surface)] font-[inherit] text-[var(--text)]",
        variantClasses[variant],
        scale.padding,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter }
        }
        className={[
          "flex flex-col",
          scale.gap,
          isCentered ? "items-center text-center" : "items-start text-left",
        ].join(" ")}
      >
        {icon ? (
          <div
            aria-hidden="true"
            className={[
              "inline-flex shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)]",
              scale.iconBox,
            ].join(" ")}
          >
            {icon}
          </div>
        ) : null}

        <div className={["flex flex-col gap-1.5", isCentered ? "items-center" : "items-start"].join(" ")}>
          <Heading className={["m-0 tracking-[-0.015em] text-[var(--text)]", scale.title].join(" ")}>
            {title}
          </Heading>
          {description ? (
            <p
              className={[
                "m-0 max-w-[42ch] leading-relaxed text-[var(--text-secondary)]",
                scale.description,
              ].join(" ")}
            >
              {description}
            </p>
          ) : null}
        </div>

        {action || secondaryAction ? (
          <div
            className={[
              "mt-2 flex flex-wrap items-center gap-2.5",
              isCentered ? "justify-center" : "justify-start",
            ].join(" ")}
          >
            {action}
            {secondaryAction}
          </div>
        ) : null}

        {children ? <div className="mt-1 w-full">{children}</div> : null}
      </motion.div>
    </div>
  );
});
