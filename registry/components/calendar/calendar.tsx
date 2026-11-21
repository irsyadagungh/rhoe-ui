"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import { MorphingText } from "../morphing-text/morphing-text";
import "../foundation.css";

export type CalendarVariant = "compact" | "full";
export type CalendarView = "days" | "months" | "years";
export type CalendarSelectionMode = "single" | "range";

export interface CalendarDateRange {
  from?: Date;
  to?: Date;
}

export interface CalendarProps {
  variant?: CalendarVariant;
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date) => void;
  selectionMode?: CalendarSelectionMode;
  range?: CalendarDateRange;
  defaultRange?: CalendarDateRange;
  onRangeChange?: (range: CalendarDateRange) => void;
  locale?: string;
  weekStartsOn?: 0 | 1;
  ariaLabel?: string;
  /** Show the selected-date header. When hidden, Today appears beside the year. */
  showSelectedDate?: boolean;
  className?: string;
}

type Rect = { x: number; y: number; w: number; h: number };

type Zoom =
  /** Plain crossfade, used for prev/next navigation. */
  | { kind: "fade" }
  /** Zoom around the center of the clicked cell (compact months, years). */
  | { kind: "origin"; dir: 1 | -1; origin: string }
  /** Shared element zoom between a mini calendar and the days grid (full variant). */
  | { kind: "rect"; dir: 1 | -1; rect: Rect; width: number };

const FADE: Zoom = { kind: "fade" };
const LEVEL: Record<CalendarView, number> = { days: 0, months: 1, years: 2 };
const ZOOM_IN_FROM = 0.5;
const ZOOM_OUT_TO = 1.8;

/** Layout constants of the full months grid. They must match the classes in renderMonths. */
const MINI_GAP = 12; // gap-3
const MINI_PAD = 12; // p-3
const MINI_LABEL = 28; // text-sm line height (20) + mb-2 (8)
const MINI_HEADER_RATIO = 25; // weekday row height = grid width / 25

function localDate(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function firstOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function addDays(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function moveDateByMonth(date: Date, amount: number) {
  const destination = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const lastDay = new Date(destination.getFullYear(), destination.getMonth() + 1, 0).getDate();
  return new Date(destination.getFullYear(), destination.getMonth(), Math.min(date.getDate(), lastDay));
}

function isSameDay(first: Date, second: Date) {
  return first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate();
}

function isBeforeDay(first: Date, second: Date) {
  return localDate(first).getTime() < localDate(second).getTime();
}

function isBetweenDay(date: Date, from?: Date, to?: Date) {
  if (!from || !to) return false;
  const time = localDate(date).getTime();
  return time > localDate(from).getTime() && time < localDate(to).getTime();
}

function normalizeRange(range?: CalendarDateRange): CalendarDateRange {
  return {
    from: range?.from ? localDate(range.from) : undefined,
    to: range?.to ? localDate(range.to) : undefined,
  };
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function monthDays(month: Date, weekStartsOn: 0 | 1) {
  const start = firstOfMonth(month);
  const offset = (start.getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: 42 }, (_, index) => addDays(start, index - offset));
}

function cx(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Number of columns of the months grid. Mirrors the Tailwind breakpoints used in renderMonths. */
function monthColumns(variant: CalendarVariant) {
  if (variant === "compact" || typeof window === "undefined") return 3;
  if (window.matchMedia("(min-width: 1024px)").matches) return 4;
  if (window.matchMedia("(min-width: 640px)").matches) return 3;
  return 2;
}

/** Center of a cell in a grid, as a CSS transform-origin. */
function gridOrigin(index: number, columns: number, count = 12) {
  const rows = Math.ceil(count / columns);
  const column = index % columns;
  const row = Math.floor(index / columns);
  return `${((column + 0.5) / columns) * 100}% ${((row + 0.5) / rows) * 100}%`;
}

/** Position of a mini calendar's grid inside the page, computed from the months grid layout. */
function miniRect(month: number, width: number): Rect {
  const columns = monthColumns("full");
  const cardWidth = (width - (columns - 1) * MINI_GAP) / columns;
  const gridWidth = cardWidth - MINI_PAD * 2;
  const gridHeight = gridWidth / MINI_HEADER_RATIO + (gridWidth / 7) * 6;
  const cardHeight = MINI_PAD * 2 + MINI_LABEL + gridHeight;
  const column = month % columns;
  const row = Math.floor(month / columns);
  return {
    x: column * (cardWidth + MINI_GAP) + MINI_PAD,
    y: row * (cardHeight + MINI_GAP) + MINI_PAD + MINI_LABEL,
    w: gridWidth,
    h: gridHeight,
  };
}

/** Reports the height of the visible page so the wrapper can animate its own height. */
function MeasuredPage({ onHeight, children }: { onHeight: (height: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const present = useIsPresent();

  useEffect(() => {
    const element = ref.current;
    if (!element || !present) return;
    const report = () => onHeight(element.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  }, [present, onHeight]);

  return <div ref={ref}>{children}</div>;
}

export function Calendar({
  variant = "compact",
  value,
  defaultValue,
  onValueChange,
  selectionMode = "single",
  range,
  defaultRange,
  onRangeChange,
  locale = "en-US",
  weekStartsOn = 0,
  ariaLabel = "Calendar",
  showSelectedDate = true,
  className,
}: CalendarProps) {
  const today = useMemo(() => localDate(new Date()), []);
  const initialRange = normalizeRange(range ?? defaultRange);
  const initialDate = localDate(value ?? initialRange.to ?? initialRange.from ?? defaultValue ?? today);
  const [internalValue, setInternalValue] = useState(initialDate);
  const [internalRange, setInternalRange] = useState<CalendarDateRange>(initialRange);
  const selectedRange = range ? normalizeRange(range) : internalRange;
  const selectedDate = selectionMode === "range"
    ? localDate(selectedRange.to ?? selectedRange.from ?? initialDate)
    : value ? localDate(value) : internalValue;
  const [cursorMonth, setCursorMonth] = useState(firstOfMonth(initialDate));
  const [focusedDate, setFocusedDate] = useState(initialDate);
  const [controlledStamp, setControlledStamp] = useState(value?.getTime());
  const [view, setView] = useState<CalendarView>("days");
  const [zoom, setZoom] = useState<Zoom>(FADE);
  const [height, setHeight] = useState<number | undefined>(undefined);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const calendarId = useId();
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [dayHoverVisible, setDayHoverVisible] = useState(false);

  if (value && value.getTime() !== controlledStamp) {
    const next = localDate(value);
    setControlledStamp(value.getTime());
    setCursorMonth(firstOfMonth(next));
    setFocusedDate(next);
    setZoom(FADE);
  }

  const monthFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "long" }),
    [locale],
  );
  const selectedFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }),
    [locale],
  );
  const rangeFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }),
    [locale],
  );
  const accessibleDateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    [locale],
  );
  const weekdayFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: "short" }),
    [locale],
  );
  const monthLabels = useMemo(
    () => Array.from({ length: 12 }, (_, month) => monthFormatter.format(new Date(2024, month, 1))),
    [monthFormatter],
  );
  const weekdays = useMemo(() => {
    const sunday = new Date(2024, 0, 7);
    return Array.from({ length: 7 }, (_, index) => weekdayFormatter.format(addDays(sunday, index + weekStartsOn)));
  }, [weekdayFormatter, weekStartsOn]);

  const yearPageStart = Math.floor(cursorMonth.getFullYear() / 12) * 12;

  /**
   * Switches view. `anchor` is the index of the clicked cell (month 0 to 11, or the year offset
   * inside the visible 12 year page). `miniGrid` is the mini calendar element that was clicked,
   * when there is one, so the zoom can start from its exact measured position.
   */
  const changeView = (nextView: CalendarView, anchor?: number, miniGrid?: Element | null) => {
    setDayHoverVisible(false);
    if (nextView === view) {
      setZoom(FADE);
      return;
    }
    const dir: 1 | -1 = LEVEL[nextView] < LEVEL[view] ? 1 : -1;

    const wrapper = wrapperRef.current;
    const pageWidth = wrapper ? wrapper.clientWidth - 8 : 0; // wrapper has 4px padding per side
    const monthsDaysSwap =
      variant === "full" &&
      pageWidth > 0 &&
      ((view === "months" && nextView === "days") || (view === "days" && nextView === "months"));

    if (monthsDaysSwap && wrapper) {
      let rect: Rect;
      if (miniGrid) {
        const wrapperBox = wrapper.getBoundingClientRect();
        const box = miniGrid.getBoundingClientRect();
        rect = { x: box.left - wrapperBox.left - 4, y: box.top - wrapperBox.top - 4, w: box.width, h: box.height };
      } else {
        rect = miniRect(anchor ?? cursorMonth.getMonth(), pageWidth);
      }
      setZoom({ kind: "rect", dir, rect, width: pageWidth });
      setView(nextView);
      return;
    }

    const involvesYears = nextView === "years" || view === "years";
    const index = anchor ?? (involvesYears ? cursorMonth.getFullYear() - yearPageStart : cursorMonth.getMonth());
    const origin = gridOrigin(index, involvesYears ? 3 : monthColumns(variant));
    setZoom({ kind: "origin", dir, origin });
    setView(nextView);
  };

  const selectDate = (date: Date) => {
    const next = localDate(date);
    setDayHoverVisible(false);
    if (selectionMode === "range") {
      const current = selectedRange;
      const nextRange = !current.from || current.to
        ? { from: next, to: undefined }
        : isBeforeDay(next, current.from)
          ? { from: next, to: current.from }
          : { from: current.from, to: next };
      if (range === undefined) setInternalRange(nextRange);
      onRangeChange?.(nextRange);
      setCursorMonth(firstOfMonth(next));
      setFocusedDate(next);
      setZoom(FADE);
      return;
    }
    if (value === undefined) setInternalValue(next);
    setCursorMonth(firstOfMonth(next));
    setFocusedDate(next);
    setZoom(FADE);
    onValueChange?.(next);
  };

  const moveDayFocus = (date: Date, origin: HTMLButtonElement) => {
    setFocusedDate(date);
    setCursorMonth(firstOfMonth(date));
    setZoom(FADE);
    const calendar = origin.closest<HTMLElement>("[data-rhoe-calendar]");
    requestAnimationFrame(() => {
      calendar?.querySelector<HTMLButtonElement>(`[data-date-key="${dateKey(date)}"]`)?.focus();
    });
  };

  const handleDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: Date) => {
    let next: Date | undefined;

    if (event.key === "ArrowLeft") next = addDays(date, -1);
    if (event.key === "ArrowRight") next = addDays(date, 1);
    if (event.key === "ArrowUp") next = addDays(date, -7);
    if (event.key === "ArrowDown") next = addDays(date, 7);
    if (event.key === "PageUp") next = moveDateByMonth(date, -1);
    if (event.key === "PageDown") next = moveDateByMonth(date, 1);
    if (event.key === "Home") next = addDays(date, -((date.getDay() - weekStartsOn + 7) % 7));
    if (event.key === "End") next = addDays(date, 6 - ((date.getDay() - weekStartsOn + 7) % 7));

    if (!next) return;
    event.preventDefault();
    moveDayFocus(next, event.currentTarget);
  };

  const navigate = (direction: -1 | 1) => {
    setDayHoverVisible(false);
    setZoom(FADE);
    if (view === "days") {
      const next = addMonths(cursorMonth, direction);
      setCursorMonth(next);
      setFocusedDate(next);
      return;
    }
    if (view === "months") {
      setCursorMonth(new Date(cursorMonth.getFullYear() + direction, cursorMonth.getMonth(), 1));
      return;
    }
    setCursorMonth(new Date(cursorMonth.getFullYear() + direction * 12, cursorMonth.getMonth(), 1));
  };

  const pageKey = view === "days"
    ? `${view}-${cursorMonth.getFullYear()}-${cursorMonth.getMonth()}`
    : view === "months"
      ? `${view}-${cursorMonth.getFullYear()}`
      : `${view}-${yearPageStart}`;

  // Wrapper padding is 4px on each side (see className below), so add 8px to the measured page.
  const handleHeight = useCallback((measured: number) => setHeight(measured + 8), []);

  const zoomTransition = reduceMotion ? { duration: 0 } : { duration: motionTokens.duration.reveal, ease: motionTokens.ease.overlay };
  const heightTransition = reduceMotion ? { duration: 0 } : { duration: motionTokens.duration.reveal, ease: motionTokens.ease.overlay };

  /** Pose of a page that is "zoomed away": either shrunk into a mini calendar or blown up around it. */
  const zoomedPose = (z: Zoom, role: "enter" | "exit") => {
    if (reduceMotion || z.kind === "fade") return { opacity: 0 };

    if (z.kind === "origin") {
      // Zooming in (dir 1): the new page grows from small, the old page grows away.
      const growing = (z.dir === 1) === (role === "exit");
      return { opacity: 0, scale: growing ? ZOOM_OUT_TO : ZOOM_IN_FROM, transformOrigin: z.origin };
    }

    if (z.width <= 0 || z.rect.w <= 0) return { opacity: 0 };

    // Shared element zoom. "small" pose: the whole days page shrunk into the mini calendar's rect.
    // "big" pose: the whole months page enlarged so the mini calendar fills the days page.
    const small = { opacity: 0, x: z.rect.x, y: z.rect.y, scale: z.rect.w / z.width, transformOrigin: "0% 0%" };
    const k = z.width / z.rect.w;
    const big = { opacity: 0, x: -z.rect.x * k, y: -z.rect.y * k, scale: k, transformOrigin: "0% 0%" };

    // dir 1 (months to days): entering page is the days page (small), exiting page is months (big).
    // dir -1 (days to months): entering page is months (big), exiting page is days (small).
    const isDaysPage = (z.dir === 1) === (role === "enter");
    return isDaysPage ? small : big;
  };

  const pageVariants = {
    enter: (z: Zoom) => zoomedPose(z, "enter"),
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      transition: reduceMotion
        ? { duration: 0 }
        : {
            x: zoomTransition,
            y: zoomTransition,
            scale: zoomTransition,
            opacity: { duration: motionTokens.duration.standard, delay: motionTokens.duration.instant, ease: motionTokens.ease.standard },
          },
    },
    exit: (z: Zoom) => ({
      ...zoomedPose(z, "exit"),
      transition: reduceMotion
        ? { duration: 0 }
        : {
            x: zoomTransition,
            y: zoomTransition,
            scale: zoomTransition,
            opacity: { duration: motionTokens.duration.standard, delay: motionTokens.stagger.item, ease: motionTokens.ease.enter },
            transformOrigin: { duration: 0 },
          },
    }),
  };

  const renderDays = (month: Date) => {
    const days = monthDays(month, weekStartsOn);
    const rangeKey = `${selectedRange.from?.getTime() ?? "empty"}-${selectedRange.to?.getTime() ?? "open"}`;
    const rangeIndices = selectionMode === "range" && selectedRange.from
      ? days.flatMap((date, index) => {
          const inRange = isSameDay(date, selectedRange.from!)
            || isSameDay(date, selectedRange.to ?? selectedRange.from!)
            || isBetweenDay(date, selectedRange.from, selectedRange.to);
          return inRange ? [index] : [];
        })
      : [];
    const firstRangeIndex = rangeIndices[0] ?? -1;
    const lastRangeIndex = rangeIndices.at(-1) ?? -1;
    const firstRangeRow = firstRangeIndex >= 0 ? Math.floor(firstRangeIndex / 7) : -1;
    const lastRangeRow = lastRangeIndex >= 0 ? Math.floor(lastRangeIndex / 7) : -1;
    const rangeSegments = firstRangeRow >= 0
      ? Array.from({ length: lastRangeRow - firstRangeRow + 1 }, (_, rowOffset) => {
          const row = firstRangeRow + rowOffset;
          return {
            row,
            startColumn: row === firstRangeRow ? firstRangeIndex % 7 : 0,
            endColumn: row === lastRangeRow ? lastRangeIndex % 7 : 6,
          };
        })
      : [];

    return (
      <div
        className="rounded-[var(--radius-panel)]"
        role="grid"
        aria-label={`${monthFormatter.format(month)} ${month.getFullYear()}`}
      >
        <div className="mb-1 grid grid-cols-7" role="row">
          {weekdays.map((weekday) => (
            <span
              key={weekday}
              className="grid h-8 place-items-center text-[0.68rem] [font-weight:var(--font-weight-semibold)] uppercase tracking-[0.08em] text-[var(--text-secondary)]"
              role="columnheader"
              aria-label={weekday}
            >
              {weekday.slice(0, 2)}
            </span>
          ))}
        </div>
        <div
          className="relative grid grid-cols-7 gap-1"
          role="rowgroup"
          onPointerLeave={() => setDayHoverVisible(false)}
        >
          <span
            className="pointer-events-none absolute inset-0 z-0 grid grid-cols-7 grid-rows-6 gap-1"
            aria-hidden="true"
          >
            {rangeSegments.map((segment, segmentIndex) => (
              <span
                key={`${rangeKey}-${segment.row}`}
                className={cx(
                  "h-full w-full bg-[color-mix(in_srgb,var(--focus)_16%,var(--surface-muted))] will-change-[clip-path]",
                  segmentIndex === 0 && "rounded-l-full",
                  segmentIndex === rangeSegments.length - 1 && "rounded-r-full",
                )}
                style={{
                  gridColumn: `${segment.startColumn + 1} / ${segment.endColumn + 2}`,
                  gridRow: segment.row + 1,
                  animation: reduceMotion
                    ? undefined
                    : "rhoe-calendar-range-reveal var(--duration-standard) var(--ease-enter) both",
                  animationDelay: reduceMotion
                    ? undefined
                    : `${segmentIndex * motionTokens.stagger.line}s`,
                }}
              />
            ))}
          </span>
          {Array.from({ length: Math.ceil(days.length / 7) }, (_, row) => (
            <div key={row} role="row" className="contents">
          {days.slice(row * 7, row * 7 + 7).map((date) => {
            const outside = date.getMonth() !== month.getMonth();
            const rangeStart = selectionMode === "range" && Boolean(selectedRange.from && isSameDay(date, selectedRange.from));
            const rangeEnd = selectionMode === "range" && Boolean(selectedRange.to && isSameDay(date, selectedRange.to));
            const rangeMiddle = selectionMode === "range" && isBetweenDay(date, selectedRange.from, selectedRange.to);
            const selected = selectionMode === "range" ? rangeStart || rangeEnd : isSameDay(date, selectedDate);
            const current = isSameDay(date, today);
            return (
              <button
                key={dateKey(date)}
                type="button"
                data-calendar-day
                data-date-key={dateKey(date)}
                data-selected={selected || undefined}
                role="gridcell"
                aria-label={accessibleDateFormatter.format(date)}
                aria-selected={selected || rangeMiddle}
                tabIndex={isSameDay(date, focusedDate) ? 0 : -1}
                onFocus={() => setFocusedDate(date)}
                onKeyDown={(event) => handleDayKeyDown(event, date)}
                onClick={() => selectDate(date)}
                onPointerEnter={() => {
                  if (selected) {
                    setDayHoverVisible(false);
                    return;
                  }
                  setHoveredDay(dateKey(date));
                  setDayHoverVisible(true);
                }}
                className={cx(
                  "relative z-[1] grid aspect-square min-h-9 place-items-center rounded-full text-sm [font-weight:var(--font-weight-medium)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
                  "focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]",
                  outside && "text-[color-mix(in_srgb,var(--text-secondary)_48%,transparent)]",
                  selected && "text-[var(--primary-foreground)]",
                  current && !selected && "text-[var(--focus)] after:absolute after:bottom-1 after:size-1 after:rounded-full after:bg-current",
                )}
              >
                {hoveredDay === dateKey(date) ? (
                  <motion.span
                    layoutId={`${calendarId}-day-hover`}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--surface-muted)_24%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--focus)_22%,transparent)]"
                    initial={false}
                    animate={{ opacity: dayHoverVisible ? 1 : 0 }}
                    transition={reduceMotion ? { duration: 0 } : {
                      layout: motionTokens.spring.smooth,
                      opacity: { duration: motionTokens.duration.fast, ease: motionTokens.ease.standard },
                    }}
                    aria-hidden="true"
                  />
                ) : null}
                {selected ? (
                  <motion.span
                    layoutId={selectionMode === "single" ? `${calendarId}-selected-day` : undefined}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[var(--primary)]"
                    transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
                    aria-hidden="true"
                  />
                ) : null}
                <span className="relative z-[1]">{date.getDate()}</span>
              </button>
            );
          })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderMonths = () => {
    if (variant === "compact") {
      return (
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={`Months in ${cursorMonth.getFullYear()}`}>
          {monthLabels.map((label, month) => {
            const active = selectedDate.getFullYear() === cursorMonth.getFullYear() && selectedDate.getMonth() === month;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCursorMonth(new Date(cursorMonth.getFullYear(), month, 1));
                  setFocusedDate(new Date(cursorMonth.getFullYear(), month, 1));
                  setZoom({ kind: "origin", dir: 1, origin: gridOrigin(month, 3) });
                  setView("days");
                }}
                className={cx(
                  "min-h-12 rounded-[var(--radius-item)] px-2 text-sm [font-weight:var(--font-weight-medium)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]",
                  active && "bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      );
    }

    // Full variant: each cell is a scaled down copy of the days grid (square cells, 7 columns),
    // so the zoom can enlarge it into the real days page without it turning into another calendar.
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="group" aria-label={`Months in ${cursorMonth.getFullYear()}`}>
        {monthLabels.map((label, month) => {
          const monthDate = new Date(cursorMonth.getFullYear(), month, 1);
          const active = selectedDate.getFullYear() === cursorMonth.getFullYear() && selectedDate.getMonth() === month;
          return (
            <button
              key={label}
              type="button"
              aria-label={`Open ${label} ${cursorMonth.getFullYear()}`}
              aria-pressed={active}
              onClick={(event) => {
                setCursorMonth(monthDate);
                setFocusedDate(monthDate);
                const wrapper = wrapperRef.current;
                const miniGrid = event.currentTarget.querySelector("[data-mini-grid]");
                if (wrapper && miniGrid) {
                  const wrapperBox = wrapper.getBoundingClientRect();
                  const box = miniGrid.getBoundingClientRect();
                  setZoom({
                    kind: "rect",
                    dir: 1,
                    rect: {
                      x: box.left - wrapperBox.left - 4,
                      y: box.top - wrapperBox.top - 4,
                      w: box.width,
                      h: box.height,
                    },
                    width: wrapper.clientWidth - 8,
                  });
                } else {
                  setZoom({ kind: "origin", dir: 1, origin: gridOrigin(month, monthColumns(variant)) });
                }
                setView("days");
              }}
              className={cx(
                "block rounded-[var(--radius-panel)] p-3 text-left outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]",
                active && "bg-[var(--surface-muted)]",
              )}
            >
              <span className={cx("mb-2 block text-sm [font-weight:var(--font-weight-semibold)]", active && "text-[var(--focus)]")}>{label}</span>
              <span data-mini-grid className="block" aria-hidden="true">
                <span className="grid grid-cols-7 items-center" style={{ aspectRatio: `${MINI_HEADER_RATIO} / 1` }}>
                  {weekdays.map((weekday) => (
                    <span key={weekday} className="text-center text-[0.5rem] [font-weight:var(--font-weight-semibold)] leading-none text-[var(--text-secondary)]">
                      {weekday.slice(0, 1)}
                    </span>
                  ))}
                </span>
                <span className="grid grid-cols-7">
                  {monthDays(monthDate, weekStartsOn).map((date) => {
                    const outside = date.getMonth() !== month;
                    const rangeSelected = selectionMode === "range" && Boolean(
                      (selectedRange.from && isSameDay(date, selectedRange.from))
                      || (selectedRange.to && isSameDay(date, selectedRange.to)),
                    );
                    const rangeMiddle = selectionMode === "range" && isBetweenDay(date, selectedRange.from, selectedRange.to);
                    const selected = selectionMode === "range" ? rangeSelected : isSameDay(date, selectedDate);
                    const current = isSameDay(date, today);
                    return (
                      <span
                        key={dateKey(date)}
                        className={cx(
                          "grid aspect-square place-items-center rounded-full text-[0.58rem] [font-weight:var(--font-weight-medium)] leading-none",
                          outside && "text-[color-mix(in_srgb,var(--text-secondary)_48%,transparent)]",
                          rangeMiddle && "bg-[color-mix(in_srgb,var(--focus)_16%,var(--surface-muted))]",
                          selected && "bg-[var(--primary)] text-[var(--primary-foreground)]",
                          current && !selected && "text-[var(--focus)]",
                        )}
                      >
                        {date.getDate()}
                      </span>
                    );
                  })}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  const renderYears = () => (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label={`Years ${yearPageStart} to ${yearPageStart + 11}`}>
      {Array.from({ length: 12 }, (_, index) => yearPageStart + index).map((year) => {
        const active = selectedDate.getFullYear() === year;
        return (
          <button
            key={year}
            type="button"
            aria-pressed={active}
            onClick={() => {
              setCursorMonth(new Date(year, cursorMonth.getMonth(), 1));
              setZoom({ kind: "origin", dir: 1, origin: gridOrigin(year - yearPageStart, 3) });
              setView("months");
            }}
            className={cx(
              "min-h-12 rounded-[var(--radius-item)] px-2 text-sm [font-weight:var(--font-weight-medium)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]",
              active && "bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]",
            )}
          >
            {year}
          </button>
        );
      })}
    </div>
  );

  const goToToday = () => {
    if (selectionMode === "range") {
      const todayRange = { from: today, to: today };
      if (range === undefined) setInternalRange(todayRange);
      onRangeChange?.(todayRange);
    } else {
      selectDate(today);
    }
    changeView("days", today.getMonth());
  };

  return (
    <section
      aria-label={ariaLabel}
      data-rhoe-calendar
      className={cx(
        "w-full overflow-hidden rounded-[var(--radius-shell)] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-resting)]",
        variant === "compact" ? "max-w-[23rem] p-4" : "max-w-[64rem] p-5 sm:p-6",
        className,
      )}
    >
      {showSelectedDate && <header className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-b border-[var(--border)] pb-4">
        <div className="min-w-0 overflow-hidden">
          <p className="mb-1 text-xs [font-weight:var(--font-weight-semibold)] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            {selectionMode === "range" ? "Selected range" : "Selected date"}
          </p>
          <MorphingText
            value={selectionMode === "range"
              ? selectedRange.from
                ? selectedRange.to
                  ? rangeFormatter.formatRange(selectedRange.from, selectedRange.to)
                  : `${rangeFormatter.format(selectedRange.from)} – Select end`
                : "Select a date range"
              : selectedFormatter.format(selectedDate)}
            className={cx(
              "max-w-full [font-weight:var(--font-weight-semibold)]",
              variant === "compact" ? "text-base sm:text-lg" : "text-lg sm:text-xl",
            )}
          />
        </div>
        <button
          type="button"
          onClick={goToToday}
          className="min-h-9 shrink-0 rounded-full px-3 text-sm [font-weight:var(--font-weight-semibold)] text-[var(--text-secondary)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]"
        >
          Today
        </button>
      </header>}

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={() => changeView("months")}
            aria-pressed={view === "months"}
            className="truncate rounded-[var(--radius-compact)] px-2 py-1 text-base [font-weight:var(--font-weight-semibold)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]"
          >
            {monthFormatter.format(cursorMonth)}
          </button>
          <button
            type="button"
            onClick={() => changeView("years")}
            aria-pressed={view === "years"}
            className="rounded-[var(--radius-compact)] px-2 py-1 text-base [font-weight:var(--font-weight-semibold)] text-[var(--text-secondary)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]"
          >
            {view === "years" ? `${yearPageStart}–${yearPageStart + 11}` : cursorMonth.getFullYear()}
          </button>
          {!showSelectedDate && <button type="button" onClick={goToToday} className="min-h-9 shrink-0 rounded-full px-2 text-sm [font-weight:var(--font-weight-semibold)] text-[var(--text-secondary)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]">Today</button>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" aria-label="Previous" onClick={() => navigate(-1)} className="grid size-9 place-items-center rounded-full text-[var(--text-secondary)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]"><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" aria-label="Next" onClick={() => navigate(1)} className="grid size-9 place-items-center rounded-full text-[var(--text-secondary)] outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]"><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </div>

      {/* The 4px padding with a matching negative margin keeps focus rings from being clipped while zooming. */}
      <motion.div
        ref={wrapperRef}
        className="relative -m-1 overflow-hidden p-1"
        initial={false}
        animate={{ height: height ?? "auto" }}
        transition={heightTransition}
      >
        <AnimatePresence initial={false} mode="popLayout" custom={zoom}>
          <motion.div
            key={pageKey}
            custom={zoom}
            variants={pageVariants}
            initial="enter"
            animate="visible"
            exit="exit"
            className="w-full"
            style={{ willChange: "transform, opacity" }}
          >
            <MeasuredPage onHeight={handleHeight}>
              {view === "days" ? renderDays(cursorMonth) : view === "months" ? renderMonths() : renderYears()}
            </MeasuredPage>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
