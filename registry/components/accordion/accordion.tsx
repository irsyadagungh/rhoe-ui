"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type AccordionVariant = "flush" | "bordered" | "separated";

export interface AccordionItem {
  value: string;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  meta?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

interface AccordionCommonProps {
  items: readonly AccordionItem[];
  variant?: AccordionVariant;
  className?: string;
}

export interface SingleAccordionProps extends AccordionCommonProps {
  type?: "single";
  collapsible?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface MultipleAccordionProps extends AccordionCommonProps {
  type: "multiple";
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
}

export type AccordionProps = SingleAccordionProps | MultipleAccordionProps;

export function Accordion(props: AccordionProps) {
  const { items, variant = "flush", className } = props;
  const baseId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const isMultiple = props.type === "multiple";
  const collapsible = props.type === "multiple" ? true : (props.collapsible ?? true);

  const [internalSingle, setInternalSingle] = useState<string>(() =>
    !isMultiple ? (props.defaultValue ?? "") : "",
  );
  const [internalMultiple, setInternalMultiple] = useState<string[]>(() =>
    isMultiple && props.defaultValue ? [...props.defaultValue] : [],
  );

  const expandedValues: string[] = isMultiple
    ? props.value !== undefined
      ? [...props.value]
      : internalMultiple
    : (() => {
        const current = props.value !== undefined ? props.value : internalSingle;
        return current ? [current] : [];
      })();

  const toggle = (itemValue: string) => {
    if (props.type === "multiple") {
      const exists = expandedValues.includes(itemValue);
      const next = exists
        ? expandedValues.filter((val) => val !== itemValue)
        : [...expandedValues, itemValue];
      if (props.value === undefined) setInternalMultiple(next);
      props.onValueChange?.(next);
    } else {
      const isOpen = expandedValues[0] === itemValue;
      if (isOpen && !collapsible) return;
      const next = isOpen ? "" : itemValue;
      if (props.value === undefined) setInternalSingle(next);
      props.onValueChange?.(next);
    }
  };

  const panelTransition = reduceMotion
    ? { duration: 0 }
    : motionTokens.spring.smooth;
  const chevronTransition = reduceMotion
    ? { duration: 0 }
    : motionTokens.spring.snappy;

  const rootClass =
    variant === "bordered"
      ? "divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)]"
      : variant === "separated"
        ? "flex flex-col gap-2.5"
        : "divide-y divide-[var(--border)] border-y border-[var(--border)]";

  return (
    <div className={["w-full", rootClass, className].filter(Boolean).join(" ")}>
      {items.map((item) => {
        const open = expandedValues.includes(item.value);
        const triggerId = `${baseId}-trigger-${item.value}`;
        const contentId = `${baseId}-panel-${item.value}`;

        const itemWrapperClass =
          variant === "separated"
            ? "overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)] transition-colors"
            : "";

        const triggerPaddingClass =
          variant === "flush" ? "py-3.5 px-1" : "px-4 py-3.5";
        const contentPaddingClass =
          variant === "flush" ? "pb-4 px-1" : "px-4 pb-4";

        return (
          <div key={item.value} className={itemWrapperClass}>
            <h3 className="m-0 [font-weight:var(--font-weight-regular)]">
              <button
                id={triggerId}
                type="button"
                disabled={item.disabled}
                aria-expanded={open}
                aria-controls={contentId}
                onClick={() => toggle(item.value)}
                className={[
                  "flex w-full items-center justify-between gap-3 text-left transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-45",
                  triggerPaddingClass,
                  variant !== "flush"
                    ? "hover:bg-[color-mix(in_srgb,var(--surface-muted)_45%,transparent)]"
                    : "group",
                ].join(" ")}
              >
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  {item.icon ? (
                    <span
                      aria-hidden="true"
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-compact)] bg-[var(--surface-muted)] text-[var(--text-secondary)] [&_svg]:size-4"
                    >
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate [font-size:calc(0.875rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] tracking-[-0.01em] text-[var(--text)]">
                      {item.title}
                    </span>
                    {item.subtitle ? (
                      <span className="mt-0.5 block truncate text-xs text-[var(--text-secondary)]">
                        {item.subtitle}
                      </span>
                    ) : null}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-2.5">
                  {item.meta ? (
                    <span className="text-xs [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text-secondary)]">
                      {item.meta}
                    </span>
                  ) : null}
                  <motion.span
                    aria-hidden="true"
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={chevronTransition}
                    className="inline-flex size-5 items-center justify-center text-[var(--text-secondary)]"
                  >
                    <ChevronDown className="size-4" />
                  </motion.span>
                </span>
              </button>
            </h3>

            <AnimatePresence initial={false}>
              {open ? (
                <motion.div
                  id={contentId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={panelTransition}
                  className="overflow-hidden"
                >
                  <div
                    className={[
                      "[font-size:calc(0.84375rem*var(--font-scale))] leading-relaxed text-[var(--text-secondary)]",
                      contentPaddingClass,
                      item.icon ? "pl-11" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {item.content}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
