"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export interface TabsItem {
  value: string;
  label: string;
  icon?: ReactNode;
  content: ReactNode;
  /** Disables interaction and skips this tab during keyboard navigation. */
  disabled?: boolean;
}

export interface TabsProps {
  items: TabsItem[];
  value?: string;
  defaultValue?: string;
  variant?: "flat" | "grouped";
  ariaLabel?: string;
  className?: string;
  listClassName?: string;
  panelClassName?: string;
  animatePanelHeight?: boolean;
  onValueChange?: (value: string) => void;
}

export function Tabs({
  items,
  value,
  defaultValue,
  variant = "flat",
  ariaLabel = "Tabs",
  className,
  listClassName,
  panelClassName,
  animatePanelHeight = false,
  onValueChange,
}: TabsProps) {
  const id = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useLayoutEffect(() => {
    motionTokensRef.current = motionTokens;
  }, [motionTokens]);
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());
  const indicatorReady = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelContentRef = useRef<HTMLDivElement>(null);
  const panelMeasured = useRef(false);
  const firstEnabled = items.find((item) => !item.disabled)?.value ?? items[0]?.value ?? "";
  const [internalValue, setInternalValue] = useState(
    defaultValue ?? firstEnabled,
  );
  const requestedValue = value ?? internalValue;
  const activeValue = items.some((item) => item.value === requestedValue && !item.disabled)
    ? requestedValue
    : firstEnabled;
  const activeItem = items.find((item) => item.value === activeValue);
  const indicatorX = useMotionValue(0);
  const indicatorY = useMotionValue(0);
  const indicatorWidth = useMotionValue(0);
  const indicatorHeight = useMotionValue(0);
  const indicatorOpacity = useMotionValue(0);
  const panelHeight = useMotionValue<number | string>("auto");

  const select = (nextValue: string) => {
    const target = items.find((item) => item.value === nextValue);
    if (!target || target.disabled) return;
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  };

  const moveFocus = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx !== -1);
    if (!enabledIndices.length) return;

    let nextIndex: number | undefined;
    const enabledPos = enabledIndices.indexOf(currentIndex);

    if (event.key === "ArrowRight") {
      nextIndex = enabledIndices[(enabledPos + 1) % enabledIndices.length];
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        enabledIndices[(enabledPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === "Home") {
      nextIndex = enabledIndices[0];
    } else if (event.key === "End") {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    } else {
      return;
    }

    event.preventDefault();
    const nextValue = nextIndex !== undefined ? items[nextIndex]?.value : undefined;
    if (!nextValue) return;
    select(nextValue);
    tabRefs.current.get(nextValue)?.focus();
  };

  useLayoutEffect(() => {
    const list = listRef.current;
    const tab = tabRefs.current.get(activeValue);

    if (!list || !tab) {
      indicatorReady.current = false;
      indicatorOpacity.jump(0);
      return;
    }

    const listRect = list.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    const nextX = tabRect.left - listRect.left;
    const nextY = tabRect.top - listRect.top;
    const transition = reduceMotion
      ? { duration: 0 }
      : motionTokensRef.current.spring.morph;

    if (!indicatorReady.current || reduceMotion) {
      indicatorX.jump(nextX);
      indicatorY.jump(nextY);
      indicatorWidth.jump(tabRect.width);
      indicatorHeight.jump(tabRect.height);
    } else {
      animate(indicatorX, nextX, transition);
      animate(indicatorY, nextY, transition);
      animate(indicatorWidth, tabRect.width, transition);
      animate(indicatorHeight, tabRect.height, transition);
    }

    indicatorReady.current = true;
    indicatorOpacity.jump(1);
  }, [activeValue, indicatorHeight, indicatorOpacity, indicatorWidth, indicatorX, indicatorY, items, reduceMotion, variant]);

  useLayoutEffect(() => {
    if (!animatePanelHeight) return;
    const panel = panelRef.current;
    const content = panelContentRef.current;
    if (!panel || !content) return;
    let stopAnimation = () => {};

    const measure = () => {
      const computed = getComputedStyle(panel);
      const verticalChrome =
        parseFloat(computed.paddingTop) +
        parseFloat(computed.paddingBottom) +
        parseFloat(computed.borderTopWidth) +
        parseFloat(computed.borderBottomWidth);
      const nextHeight = content.getBoundingClientRect().height + verticalChrome;
      stopAnimation();

      if (!panelMeasured.current || reduceMotion) {
        panelMeasured.current = true;
        panelHeight.jump(nextHeight);
        return;
      }

      const controls = animate(
        panelHeight,
        nextHeight,
        motionTokensRef.current.spring.smooth,
      );
      stopAnimation = () => controls.stop();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);

    return () => {
      observer.disconnect();
      stopAnimation();
    };
  }, [activeValue, animatePanelHeight, panelHeight, reduceMotion]);

  if (!items.length || !activeItem) return null;

  const activeIndex = items.findIndex((item) => item.value === activeValue);

  return (
    <div className={["min-w-0", className].filter(Boolean).join(" ")}>
      <div
        ref={listRef}
        className={[
          variant === "grouped" ? "relative flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-muted)] p-[3px]" : "relative flex max-w-full gap-1 overflow-x-auto border-b border-[var(--border)]",
          listClassName,
        ]
          .filter(Boolean)
          .join(" ")}
        role="tablist"
        aria-label={ariaLabel}
      >
        <motion.span
          className={
            variant === "grouped"
              ? "pointer-events-none absolute top-0 left-0 rounded-[max(0px,calc(var(--radius-control)_-_3px))] bg-[var(--surface)] shadow-[var(--shadow-control)]"
              : "pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-t-full bg-[var(--text)]"
          }
          style={{
            x: indicatorX,
            y: variant === "grouped" ? indicatorY : 0,
            width: indicatorWidth,
            height: variant === "grouped" ? indicatorHeight : undefined,
            opacity: indicatorOpacity,
          }}
          aria-hidden="true"
        />
        {items.map((item, index) => {
          const active = item.value === activeValue;

          return (
            <button
              ref={(element) => {
                if (element) tabRefs.current.set(item.value, element);
                else tabRefs.current.delete(item.value);
              }}
              className={["relative z-[1] inline-flex shrink-0 items-center justify-center gap-[7px] rounded-[max(0px,calc(var(--radius-control)_-_3px))] border-0 bg-transparent px-3 [font-size:calc(0.8125rem*var(--font-scale))] leading-none [font-weight:var(--font-weight-medium)] whitespace-nowrap text-[var(--text-secondary)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-[0.45] disabled:hover:text-[var(--text-secondary)]", variant === "grouped" ? "min-h-10" : "min-h-9", active && "text-[var(--text)]"].filter(Boolean).join(" ")}
              id={`${id}-tab-${index}`}
              role="tab"
              type="button"
              disabled={item.disabled}
              tabIndex={active ? 0 : -1}
              aria-selected={active}
              aria-controls={active ? `${id}-panel-${index}` : undefined}
              onClick={() => select(item.value)}
              onKeyDown={(event) => moveFocus(event, index)}
              key={item.value}
            >
              {item.icon ? (
                <span className="inline-flex shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
              ) : null}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
      <motion.div
        ref={panelRef}
        className={[
          "min-w-0 pt-[18px] outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
          animatePanelHeight ? "overflow-hidden" : undefined,
          panelClassName,
        ]
          .filter(Boolean)
          .join(" ")}
        id={`${id}-panel-${activeIndex}`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${activeIndex}`}
        tabIndex={0}
        style={{ height: animatePanelHeight ? panelHeight : undefined }}
      >
        <div ref={panelContentRef}>{activeItem.content}</div>
      </motion.div>
    </div>
  );
}
