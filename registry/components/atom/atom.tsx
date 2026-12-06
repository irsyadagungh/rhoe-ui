"use client";

import {
  forwardRef,
  useEffect,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import {
  ATOM_PATTERNS,
  getAtomFrame,
  type AtomCustomFrame,
  type AtomPattern,
} from "./atom-patterns";
import "../foundation.css";

export { ATOM_PATTERNS, type AtomCustomFrame, type AtomPattern };

export type AtomShape = "dot" | "square" | "rounded";
export type AtomSize = "small" | "medium" | "large";
export type AtomTone = "current" | "primary" | "success" | "warning" | "danger" | "muted";
export type AtomGrid = number | { rows: number; cols: number };

export interface AtomProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  pattern?: AtomPattern;
  frames?: readonly AtomCustomFrame[];
  grid?: AtomGrid;
  shape?: AtomShape;
  size?: AtomSize;
  cellSize?: number;
  gap?: number;
  tone?: AtomTone;
  interval?: number;
  speed?: number;
  paused?: boolean;
  restingOpacity?: number;
  label?: string;
  decorative?: boolean;
}

const sizePresets: Record<AtomSize, { cell: number; gap: number }> = {
  small: { cell: 3, gap: 2 },
  medium: { cell: 4.5, gap: 2.5 },
  large: { cell: 6, gap: 3.5 },
};

const shapeRadiusClasses: Record<AtomShape, string> = {
  dot: "rounded-full",
  square: "rounded-none",
  rounded: "rounded-[25%]",
};

const toneClasses: Record<AtomTone, string> = {
  current: "text-current",
  primary: "text-[var(--primary)]",
  success: "text-[var(--success)]",
  warning: "text-[var(--warning)]",
  danger: "text-[var(--danger)]",
  muted: "text-[var(--text-secondary)]",
};

function resolveGrid(grid: AtomGrid): { rows: number; cols: number } {
  if (typeof grid === "number") {
    const clamped = Math.max(2, Math.min(12, Math.round(grid)));
    return { rows: clamped, cols: clamped };
  }
  return {
    rows: Math.max(2, Math.min(12, Math.round(grid.rows))),
    cols: Math.max(2, Math.min(12, Math.round(grid.cols))),
  };
}

export const Atom = forwardRef<HTMLSpanElement, AtomProps>(function Atom(
  {
    pattern = "thinking",
    frames,
    grid = 5,
    shape = "dot",
    size = "medium",
    cellSize,
    gap,
    tone = "current",
    interval = 110,
    speed = 1,
    paused = false,
    restingOpacity = 0.14,
    label = "Loading",
    decorative = false,
    className,
    style,
    ...props
  },
  ref,
) {
  const { preset } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [tick, setTick] = useState(0);

  const { rows, cols } = resolveGrid(grid);
  const presetDims = sizePresets[size];
  const resolvedCell = cellSize ?? presetDims.cell;
  const resolvedGap = gap ?? presetDims.gap;
  const stepMs = Math.max(30, Math.round(interval / Math.max(0.1, speed)));

  useEffect(() => {
    if (paused || reduceMotion) return;
    const timer = setInterval(() => {
      setTick((prev) => (prev + 1) % 100000);
    }, stepMs);
    return () => clearInterval(timer);
  }, [paused, reduceMotion, stepMs]);

  const activeTick = reduceMotion ? 3 : tick;
  const matrix = useMemo(
    () => getAtomFrame(pattern, rows, cols, activeTick, frames),
    [activeTick, cols, frames, pattern, rows],
  );

  const clampedResting = Math.min(0.6, Math.max(0, restingOpacity));
  const transitionMs = reduceMotion ? 0 : Math.min(260, Math.round(stepMs * 1.15));

  return (
    <span
      ref={ref}
      {...props}
      role={decorative ? undefined : "status"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      data-pattern={pattern}
      data-shape={shape}
      className={[
        "inline-grid shrink-0 align-middle select-none",
        toneClasses[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        gridTemplateRows: `repeat(${rows}, ${resolvedCell}px)`,
        gridTemplateColumns: `repeat(${cols}, ${resolvedCell}px)`,
        gap: `${resolvedGap}px`,
        ...style,
      }}
    >
      {matrix.map((rowValues, r) =>
        rowValues.map((intensity, c) => {
          const opacity = clampedResting + intensity * (1 - clampedResting);
          const scale = reduceMotion ? 1 : 0.72 + intensity * 0.3;
          return (
            <span
              key={`${r}-${c}`}
              aria-hidden="true"
              className={[
                "block bg-current will-change-[opacity,transform]",
                shapeRadiusClasses[shape],
              ].join(" ")}
              style={{
                width: resolvedCell,
                height: resolvedCell,
                opacity: Number(opacity.toFixed(3)),
                transform: `scale(${scale.toFixed(3)})`,
                transition:
                  transitionMs > 0
                    ? `opacity ${transitionMs}ms ease, transform ${transitionMs}ms ease`
                    : undefined,
              }}
            />
          );
        }),
      )}
    </span>
  );
});
