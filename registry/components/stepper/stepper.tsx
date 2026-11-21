"use client";

import {
  forwardRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { AlertCircle, Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type StepperOrientation = "horizontal" | "vertical";
export type StepperSize = "small" | "medium";
export type StepperStepStatus = "completed" | "active" | "upcoming" | "error";

export interface StepperStep {
  /** Optional stable identifier. */
  id?: string;
  /** Step title. */
  title: ReactNode;
  /** Optional supporting description. */
  description?: ReactNode;
  /** Optional custom icon replacing the numeric index when active or upcoming. */
  icon?: ReactNode;
  /** Optional tag/note beside the title (e.g. "Optional"). */
  optional?: ReactNode;
  /** Explicit status override; otherwise derived from `activeStep`. */
  status?: StepperStepStatus;
  /** Disables interaction on this step. */
  disabled?: boolean;
}

export interface StepperProps extends Omit<ComponentPropsWithoutRef<"ol">, "children"> {
  /** Ordered sequence of steps. */
  steps: readonly StepperStep[];
  /** Controlled 0-indexed active step. Pass `steps.length` to mark all steps completed. */
  activeStep?: number;
  /** Initial uncontrolled 0-indexed active step. Defaults to 0. */
  defaultStep?: number;
  /** Called when a clickable step is selected. */
  onStepChange?: (stepIndex: number) => void;
  /** Layout direction. Defaults to "horizontal". */
  orientation?: StepperOrientation;
  /** Indicator and typography scale. Defaults to "medium". */
  size?: StepperSize;
  /** Enables clicking steps to jump directly. Defaults to false unless explicitly enabled. */
  clickable?: boolean;
  /** When clickable, permits selecting steps ahead of the current step. Defaults to true. */
  allowFutureSteps?: boolean;
  /** Accessible label describing the step sequence. Defaults to "Progress steps". */
  ariaLabel?: string;
}

export const Stepper = forwardRef<HTMLOListElement, StepperProps>(function Stepper(
  {
    steps,
    activeStep,
    defaultStep = 0,
    onStepChange,
    orientation = "horizontal",
    size = "medium",
    clickable = false,
    allowFutureSteps = true,
    ariaLabel = "Progress steps",
    className,
    ...props
  },
  ref,
) {
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const [internalStep, setInternalStep] = useState(defaultStep);
  const currentStep = activeStep !== undefined ? activeStep : internalStep;

  const isVertical = orientation === "vertical";
  const circleSizeClass = size === "small" ? "size-7 text-xs" : "size-8 [font-size:calc(0.8125rem*var(--font-scale))]";
  const titleSizeClass = size === "small" ? "[font-size:calc(0.8125rem*var(--font-scale))]" : "[font-size:calc(0.875rem*var(--font-scale))]";
  const descSizeClass = size === "small" ? "[font-size:calc(0.71875rem*var(--font-scale))]" : "text-xs";

  const connectorTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.smooth;
  const iconTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.snappy;

  const resolveStatus = (step: StepperStep, index: number): StepperStepStatus => {
    if (step.status) return step.status;
    if (index < currentStep) return "completed";
    if (index === currentStep) return "active";
    return "upcoming";
  };

  const handleSelect = (index: number, step: StepperStep) => {
    if (!clickable || step.disabled) return;
    if (!allowFutureSteps && index > currentStep) return;
    if (activeStep === undefined) setInternalStep(index);
    onStepChange?.(index);
  };

  return (
    <ol
      ref={ref}
      aria-label={ariaLabel}
      className={[
        "m-0 flex w-full p-0 list-none font-[inherit]",
        isVertical ? "flex-col gap-0" : "flex-row items-start",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {steps.map((step, index) => {
        const status = resolveStatus(step, index);
        const isLast = index === steps.length - 1;
        const canClick =
          clickable && !step.disabled && (allowFutureSteps || index <= currentStep);

        const connectorFilled =
          status === "completed" ||
          (index < currentStep && status !== "error");

        const circleClass = [
          "relative z-10 inline-flex shrink-0 items-center justify-center rounded-full border [font-weight:var(--font-weight-semibold)] tabular-nums transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
          circleSizeClass,
          status === "completed"
            ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
            : status === "active"
              ? "border-[var(--primary)] bg-[var(--surface)] text-[var(--text)] ring-4 ring-[color-mix(in_srgb,var(--primary)_14%,transparent)]"
              : status === "error"
                ? "border-[var(--danger)] bg-[var(--danger-surface)] text-[var(--danger-surface-foreground)]"
                : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)]",
        ].join(" ");

        const statusText =
          status === "completed"
            ? "Completed"
            : status === "active"
              ? "Current step"
              : status === "error"
                ? "Error"
                : "Upcoming";

        const indicator = (
          <span aria-hidden="true" className={circleClass}>
            <AnimatePresence mode="wait" initial={false}>
              {status === "completed" ? (
                <motion.span
                  key="check"
                  initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                  transition={iconTransition}
                  className="inline-flex items-center justify-center"
                >
                  <Check className={size === "small" ? "size-3.5" : "size-4"} strokeWidth={2.4} />
                </motion.span>
              ) : status === "error" ? (
                <motion.span
                  key="error"
                  initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                  transition={iconTransition}
                  className="inline-flex items-center justify-center"
                >
                  <AlertCircle className={size === "small" ? "size-3.5" : "size-4"} />
                </motion.span>
              ) : (
                <motion.span
                  key="index"
                  initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { scale: 0.85, opacity: 0 }}
                  transition={iconTransition}
                  className="inline-flex items-center justify-center [&_svg]:size-3.5"
                >
                  {step.icon ?? index + 1}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        );

        const labelBlock = (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={[
                  "[font-weight:var(--font-weight-semibold)] leading-snug tracking-[-0.01em]",
                  titleSizeClass,
                  status === "error"
                    ? "text-[var(--danger-surface-foreground)]"
                    : status === "upcoming"
                      ? "text-[var(--text-secondary)]"
                      : "text-[var(--text)]",
                ].join(" ")}
              >
                {step.title}
              </span>
              <span className="sr-only"> ({statusText})</span>
              {step.optional ? (
                <span className="[font-size:calc(0.6875rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)] opacity-80">
                  {step.optional}
                </span>
              ) : null}
            </div>
            {step.description ? (
              <p
                className={[
                  "m-0 mt-0.5 leading-relaxed text-[var(--text-secondary)]",
                  descSizeClass,
                ].join(" ")}
              >
                {step.description}
              </p>
            ) : null}
          </div>
        );

        if (isVertical) {
          const railLeftClass = size === "small" ? "left-[13px]" : "left-[15px]";
          const railTopClass = size === "small" ? "top-[34px]" : "top-[38px]";

          return (
            <li
              key={step.id ?? index}
              aria-current={status === "active" ? "step" : undefined}
              className={["relative flex", isLast ? "pb-1" : "pb-6"].join(" ")}
            >
              {!isLast ? (
                <div
                  aria-hidden="true"
                  className={[
                    "pointer-events-none absolute bottom-1.5 w-[2px] overflow-hidden rounded-full bg-[var(--border)]",
                    railLeftClass,
                    railTopClass,
                  ].join(" ")}
                >
                  <motion.div
                    key="vertical-fill"
                    className="absolute inset-0 origin-top rounded-full bg-[var(--primary)]"
                    initial={false}
                    animate={{ scaleX: 1, scaleY: connectorFilled ? 1 : 0 }}
                    transition={connectorTransition}
                  />
                </div>
              ) : null}

              {canClick ? (
                <button
                  type="button"
                  onClick={() => handleSelect(index, step)}
                  className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-compact)] text-left focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-4"
                >
                  {indicator}
                  <div className="pt-0.5">{labelBlock}</div>
                </button>
              ) : (
                <div className="flex items-start gap-3">
                  {indicator}
                  <div className="pt-0.5">{labelBlock}</div>
                </div>
              )}
            </li>
          );
        }

        // Horizontal orientation
        const hRailTopClass = size === "small" ? "top-[13px]" : "top-[15px]";
        const hRailLeftClass = size === "small" ? "left-[38px]" : "left-[42px]";

        return (
          <li
            key={step.id ?? index}
            aria-current={status === "active" ? "step" : undefined}
            className={[
              "relative flex min-w-0 flex-col",
              isLast ? "shrink-0" : "flex-1",
            ].join(" ")}
          >
            {!isLast ? (
              <div
                aria-hidden="true"
                className={[
                  "pointer-events-none absolute right-2.5 h-[2px] overflow-hidden rounded-full bg-[var(--border)]",
                  hRailTopClass,
                  hRailLeftClass,
                ].join(" ")}
              >
                <motion.div
                  key="horizontal-fill"
                  className="absolute inset-0 origin-left rounded-full bg-[var(--primary)]"
                  initial={false}
                  animate={{ scaleX: connectorFilled ? 1 : 0, scaleY: 1 }}
                  transition={connectorTransition}
                />
              </div>
            ) : null}

            {canClick ? (
              <button
                type="button"
                onClick={() => handleSelect(index, step)}
                className="flex cursor-pointer flex-col items-start rounded-[var(--radius-compact)] pr-3 text-left focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-4"
              >
                {indicator}
                <div className="mt-2.5">{labelBlock}</div>
              </button>
            ) : (
              <div className="flex flex-col items-start pr-3">
                {indicator}
                <div className="mt-2.5">{labelBlock}</div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
});
