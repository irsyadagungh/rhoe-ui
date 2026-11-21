"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type HTMLMotionProps,
  type Transition,
} from "motion/react";
import { Button } from "../../components/button/button";
import { useMotionSnapshot } from "../../components/lib/motion-tokens";
import { MorphingText } from "../../components/morphing-text/morphing-text";
import "../../components/foundation.css";

export interface TodoCalendarItem {
  id: string;
  title: string;
  date: Date;
  description?: string;
  completed?: boolean;
}

export interface TodoCalendarProps extends Omit<HTMLMotionProps<"section">, "children" | "defaultValue" | "onChange"> {
  items: readonly TodoCalendarItem[];
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date) => void;
  onItemToggle?: (item: TodoCalendarItem) => void;
  /** Optional action rendered beside the calendar toggle, such as an add-to-do dialog. */
  addTodoAction?: ReactNode;
  locale?: string;
  weekStartsOn?: 0 | 1;
  defaultCalendarOpen?: boolean;
  ariaLabel?: string;
}

type Box = { x: number; y: number; w: number; h: number };

/** How long the highlights keep re-measuring their target after something changes (rows are animating). */
const TRACK_MS = 1100;
/** How long a selection change is allowed to travel with a spring before it follows the cell exactly. */
const TRAVEL_MS = 700;

function springSettleMs(transition: { visualDuration?: number; bounce?: number } | undefined, fallbackSec: number) {
  const duration = transition?.visualDuration ?? fallbackSec;
  const bounce = transition?.bounce ?? 0;
  return Math.round(duration * (1.4 + bounce * 1.6) * 1000) + 80;
}

function localDate(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function firstOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfWeek(date: Date, weekStartsOn: 0 | 1) {
  const offset = (date.getDay() - weekStartsOn + 7) % 7;
  return addDays(date, -offset);
}

function buildWeekDays(weekStart: Date) {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

function monthWeeks(month: Date, weekStartsOn: 0 | 1) {
  const start = startOfWeek(firstOfMonth(month), weekStartsOn);
  return Array.from({ length: 6 }, (_, week) => (
    Array.from({ length: 7 }, (__, day) => addDays(start, week * 7 + day))
  ));
}

function isSameDay(first: Date, second: Date) {
  return first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate();
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function weekKey(week: readonly Date[]) {
  return dateKey(week[0] ?? new Date(0));
}

function cx(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/**
 * A box (x, y, width, height) that follows a target with a spring.
 * `place(box, true)` jumps straight to the box, `place(box, false)` lets the spring travel there.
 */
function useBoxFollower(reduceMotion: boolean, springConfig: Transition) {
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const targetW = useMotionValue(0);
  const targetH = useMotionValue(0);
  const x = useSpring(targetX, springConfig);
  const y = useSpring(targetY, springConfig);
  const width = useSpring(targetW, springConfig);
  const height = useSpring(targetH, springConfig);

  const place = useCallback(
    (box: Box, immediate: boolean) => {
      targetX.set(box.x);
      targetY.set(box.y);
      targetW.set(box.w);
      targetH.set(box.h);
      if (immediate || reduceMotion) {
        x.jump(box.x);
        y.jump(box.y);
        width.jump(box.w);
        height.jump(box.h);
      }
    },
    [height, reduceMotion, targetH, targetW, targetX, targetY, width, x, y],
  );

  return { style: { x, y, width, height }, place };
}

/** Animates its own height to match its content, so content can appear, change and vanish smoothly. */
function AutoHeight({
  openTransition,
  closeTransition,
  className,
  children,
}: {
  openTransition: Transition;
  closeTransition: Transition;
  className?: string;
  children: ReactNode;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [heightState, setHeightState] = useState<{ current: number | undefined; expanding: boolean }>({
    current: undefined,
    expanding: false,
  });

  useEffect(() => {
    const element = innerRef.current;
    if (!element) return;
    const report = () => {
      const next = Math.ceil(element.getBoundingClientRect().height);
      setHeightState((prev) => {
        if (prev.current === next) return prev;
        return {
          current: next,
          expanding: prev.current !== undefined && next > prev.current,
        };
      });
    };
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      className={cx("overflow-hidden", className)}
      initial={false}
      animate={{ height: heightState.current ?? "auto" }}
      transition={heightState.expanding ? openTransition : closeTransition}
    >
      <div ref={innerRef} className="relative flow-root">
        {children}
      </div>
    </motion.div>
  );
}

export function TodoCalendar({
  items,
  value,
  defaultValue,
  onValueChange,
  onItemToggle,
  addTodoAction,
  locale = "en-US",
  weekStartsOn = 0,
  defaultCalendarOpen = false,
  ariaLabel = "To-do calendar",
  className,
  ...props
}: TodoCalendarProps) {
  const today = useMemo(() => localDate(new Date()), []);
  const initialDate = useMemo(
    () => localDate(value ?? defaultValue ?? today),
    // The initial value is intentionally captured once. Controlled updates are synchronized below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [internalValue, setInternalValue] = useState(initialDate);
  const selectedDate = value ? localDate(value) : internalValue;
  const [cursorMonth, setCursorMonth] = useState(firstOfMonth(initialDate));
  const [stripWeekStart, setStripWeekStart] = useState(() => startOfWeek(initialDate, weekStartsOn));
  const [controlledStamp, setControlledStamp] = useState(value?.getTime());
  const [calendarOpen, setCalendarOpen] = useState(defaultCalendarOpen);
  const [animateGrid, setAnimateGrid] = useState(false);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [hoverVisible, setHoverVisible] = useState(false);
  const [ready, setReady] = useState(false);
  // False while the selected date's cell is not on screen (another month/week is shown).
  const [selectedVisible, setSelectedVisible] = useState(false);
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useEffect(() => {
    motionTokensRef.current = motionTokens;
  }, [motionTokens]);

  const gridRef = useRef<HTMLDivElement>(null);
  const stripViewportRef = useRef<HTMLDivElement>(null);
  const stripTrackRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(false);
  const selectedVisibleRef = useRef(false);
  const hoverJumpRef = useRef(false);
  const travelUntilRef = useRef(0);
  const collapseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gridSettleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedDateRef = useRef(selectedDate);
  const stripWeekStartRef = useRef(stripWeekStart);

  const stripOffset = useMotionValue(0);
  const stripAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const stripShiftingRef = useRef(false);
  const suppressStripClickRef = useRef(false);
  const stripWheelCooldownRef = useRef(0);
  const stripDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    dragging: boolean;
    lockedVertical: boolean;
  } | null>(null);

  useEffect(() => {
    selectedDateRef.current = selectedDate;
  }, [selectedDate]);

  useEffect(() => {
    stripWeekStartRef.current = stripWeekStart;
  }, [stripWeekStart]);

  const selectedFollower = useBoxFollower(reduceMotion, motionTokens.spring.snappy);
  const hoverFollower = useBoxFollower(reduceMotion, motionTokens.spring.smooth);
  const placeSelected = selectedFollower.place;
  const placeHover = hoverFollower.place;
  const selectedDisplayX = useTransform(
    [selectedFollower.style.x, stripOffset],
    ([baseX, ox]: number[]) => (baseX ?? 0) + (ox ?? 0),
  );
  const hoverDisplayX = useTransform(
    [hoverFollower.style.x, stripOffset],
    ([baseX, ox]: number[]) => (baseX ?? 0) + (ox ?? 0),
  );

  if (value && value.getTime() !== controlledStamp) {
    setControlledStamp(value.getTime());
    setCursorMonth(firstOfMonth(value));
    const nextStripWeek = startOfWeek(value, weekStartsOn);
    setStripWeekStart((prev) => (prev.getTime() === nextStripWeek.getTime() ? prev : nextStripWeek));
  }

  const clearCollapseTimer = useCallback(() => {
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  }, []);

  const clearGridSettleTimer = useCallback(() => {
    if (gridSettleTimerRef.current) {
      clearTimeout(gridSettleTimerRef.current);
      gridSettleTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    clearCollapseTimer();
    clearGridSettleTimer();
  }, [clearCollapseTimer, clearGridSettleTimer]);

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }),
    [locale],
  );
  const monthFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }),
    [locale],
  );
  const weekdayFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: "short" }),
    [locale],
  );
  const accessibleDateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    [locale],
  );

  const weeks = useMemo(
    () => monthWeeks(cursorMonth, weekStartsOn),
    [cursorMonth, weekStartsOn],
  );
  const stripWeeks = useMemo(
    () => [
      buildWeekDays(addDays(stripWeekStart, -7)),
      buildWeekDays(stripWeekStart),
      buildWeekDays(addDays(stripWeekStart, 7)),
    ],
    [stripWeekStart],
  );
  const stripWeek = stripWeeks[1]!;
  const activeWeekIndex = weeks.findIndex((week) => isSameDay(week[0]!, stripWeekStart));
  const needsExtraRow = activeWeekIndex < 0 && !calendarOpen;
  const monthVisibleWeeks = needsExtraRow ? [stripWeek, ...weeks] : weeks;
  const visibleWeeks = calendarOpen || animateGrid ? monthVisibleWeeks : [stripWeek];
  const activeRow = calendarOpen || animateGrid ? (needsExtraRow ? 0 : activeWeekIndex) : 0;

  const selectedKey = dateKey(selectedDate);
  const lastSelectedKeyRef = useRef(selectedKey);
  const selectedItems = items.filter((item) => isSameDay(item.date, selectedDate));
  const itemDates = useMemo(() => new Set(items.map((item) => dateKey(item.date))), [items]);
  const weekdays = useMemo(() => {
    const start = startOfWeek(new Date(2024, 0, 7), weekStartsOn);
    return Array.from({ length: 7 }, (_, index) => weekdayFormatter.format(addDays(start, index)));
  }, [weekdayFormatter, weekStartsOn]);

  /** Position of a day cell inside the shared grid container, measured from the real DOM. */
  const measure = useCallback((key: string | null): Box | null => {
    const grid = gridRef.current;
    if (!grid || !key) return null;
    const scope = !calendarOpen && stripTrackRef.current ? stripTrackRef.current : grid;
    const cell = scope.querySelector<HTMLElement>(`[data-day-key="${key}"]`);
    if (!cell) return null;
    const gridBox = grid.getBoundingClientRect();
    const box = cell.getBoundingClientRect();
    const isInStrip = !calendarOpen && stripTrackRef.current?.contains(cell);
    const ox = isInStrip ? stripOffset.get() : 0;
    return {
      x: box.left - gridBox.left - ox,
      y: box.top - gridBox.top,
      w: box.width,
      h: box.height,
    };
  }, [calendarOpen, stripOffset]);

  // Reset stripOffset synchronously when the visible week or open state switches so there is zero jump.
  const stripWeekStamp = stripWeekStart.getTime();
  const prevLayoutTriggerRef = useRef({ stamp: stripWeekStamp, open: calendarOpen });
  useLayoutEffect(() => {
    const prev = prevLayoutTriggerRef.current;
    if (prev.stamp === stripWeekStamp && prev.open === calendarOpen) return;
    prevLayoutTriggerRef.current = { stamp: stripWeekStamp, open: calendarOpen };
    stripAnimRef.current?.stop();
    stripAnimRef.current = null;
    stripShiftingRef.current = false;
    stripOffset.jump(0);
    const selectedBox = measure(selectedKey);
    if (selectedBox) {
      placeSelected(selectedBox, true);
    }
  }, [calendarOpen, measure, placeSelected, selectedKey, stripOffset, stripWeekStamp]);

  /**
   * Keeps the two highlights on their cells while rows expand, collapse, or resize.
   */
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    if (selectedKey !== lastSelectedKeyRef.current) {
      lastSelectedKeyRef.current = selectedKey;
      travelUntilRef.current = performance.now() + TRAVEL_MS;
    }

    let forceHoverJump = hoverJumpRef.current;
    hoverJumpRef.current = false;
    let frame = 0;
    const end = performance.now() + TRACK_MS;

    const sync = () => {
      const selectedBox = measure(selectedKey);
      if (selectedBox) {
        const wasReady = readyRef.current;
        const wasVisible = selectedVisibleRef.current;
        const travelling = performance.now() < travelUntilRef.current;
        placeSelected(selectedBox, !wasReady || !wasVisible || !travelling);
        if (!wasReady) {
          readyRef.current = true;
          setReady(true);
        }
        if (!wasVisible) {
          selectedVisibleRef.current = true;
          setSelectedVisible(true);
        }
      } else if (selectedVisibleRef.current) {
        selectedVisibleRef.current = false;
        setSelectedVisible(false);
      }

      if (hoveredDate) {
        const hoverBox = measure(hoveredDate);
        if (hoverBox) {
          placeHover(hoverBox, forceHoverJump);
          forceHoverJump = false;
        }
      }
    };

    const tick = () => {
      sync();
      if (performance.now() < end) frame = requestAnimationFrame(tick);
    };
    tick();

    const observer = new ResizeObserver(sync);
    observer.observe(grid);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [
    animateGrid,
    calendarOpen,
    cursorMonth,
    hoveredDate,
    hoverVisible,
    measure,
    placeHover,
    placeSelected,
    selectedKey,
    stripWeekStamp,
  ]);

  const shiftStripWeek = useCallback((direction: -1 | 1) => {
    if (stripShiftingRef.current) return;
    clearCollapseTimer();
    clearGridSettleTimer();
    setAnimateGrid(false);
    setHoverVisible(false);

    if (reduceMotion) {
      setStripWeekStart((prev) => addDays(prev, direction * 7));
      return;
    }

    const width = stripViewportRef.current?.clientWidth || 360;
    const targetX = direction === 1 ? -width : width;
    stripShiftingRef.current = true;
    stripAnimRef.current?.stop();
    stripAnimRef.current = animate(stripOffset, targetX, {
      type: "spring",
      visualDuration: motionTokensRef.current.spring.snappy.visualDuration,
      bounce: motionTokensRef.current.bounce.subtle,
      onComplete: () => {
        stripShiftingRef.current = false;
        setStripWeekStart((prev) => addDays(prev, direction * 7));
      },
    });
  }, [clearCollapseTimer, clearGridSettleTimer, reduceMotion, stripOffset]);

  // Horizontal trackpad / wheel swipe across the week strip
  useEffect(() => {
    const viewport = stripViewportRef.current;
    if (!viewport || calendarOpen) return;

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 12) return;
      event.preventDefault();
      const now = performance.now();
      if (now < stripWheelCooldownRef.current || stripShiftingRef.current) return;
      stripWheelCooldownRef.current = now + 320;
      shiftStripWeek(event.deltaX > 0 ? 1 : -1);
    };

    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", handleWheel);
  }, [calendarOpen, shiftStripWeek]);

  useEffect(() => () => {
    stripAnimRef.current?.stop();
  }, []);

  const handleStripPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (calendarOpen || event.button !== 0 || stripShiftingRef.current) return;
    stripAnimRef.current?.stop();
    stripDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      dragging: false,
      lockedVertical: false,
    };
  };

  const handleStripPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = stripDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || drag.lockedVertical) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        drag.lockedVertical = true;
        return;
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        drag.dragging = true;
        clearCollapseTimer();
        clearGridSettleTimer();
        setAnimateGrid(false);
        setHoverVisible(false);
        event.currentTarget.setPointerCapture(event.pointerId);
      } else {
        return;
      }
    }

    const now = performance.now();
    const dt = Math.max(now - drag.lastTime, 1);
    drag.velocityX = ((event.clientX - drag.lastX) / dt) * 1000;
    drag.lastX = event.clientX;
    drag.lastTime = now;

    const width = stripViewportRef.current?.clientWidth || 360;
    const clamped = Math.max(-width, Math.min(width, dx));
    stripOffset.set(clamped);
  };

  const finishStripDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = stripDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    stripDragRef.current = null;

    if (!drag.dragging) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    suppressStripClickRef.current = true;
    requestAnimationFrame(() => {
      suppressStripClickRef.current = false;
    });

    const width = stripViewportRef.current?.clientWidth || 360;
    const currentOffset = stripOffset.get();
    const threshold = width * 0.22;

    if (reduceMotion) {
      stripOffset.jump(0);
      if (currentOffset <= -threshold || drag.velocityX <= -340) {
        setStripWeekStart((prev) => addDays(prev, 7));
      } else if (currentOffset >= threshold || drag.velocityX >= 340) {
        setStripWeekStart((prev) => addDays(prev, -7));
      }
      return;
    }

    if (currentOffset <= -threshold || drag.velocityX <= -340) {
      stripShiftingRef.current = true;
      stripAnimRef.current = animate(stripOffset, -width, {
        type: "spring",
        visualDuration: motionTokens.spring.snappy.visualDuration,
        bounce: motionTokens.bounce.subtle,
        onComplete: () => {
          stripShiftingRef.current = false;
          setStripWeekStart((prev) => addDays(prev, 7));
        },
      });
    } else if (currentOffset >= threshold || drag.velocityX >= 340) {
      stripShiftingRef.current = true;
      stripAnimRef.current = animate(stripOffset, width, {
        type: "spring",
        visualDuration: motionTokens.spring.snappy.visualDuration,
        bounce: motionTokens.bounce.subtle,
        onComplete: () => {
          stripShiftingRef.current = false;
          setStripWeekStart((prev) => addDays(prev, -7));
        },
      });
    } else {
      stripAnimRef.current = animate(stripOffset, 0, {
        type: "spring",
        visualDuration: motionTokens.spring.snappy.visualDuration,
        bounce: motionTokens.bounce.crisp,
      });
    }
  };

  const selectDate = (date: Date) => {
    if (suppressStripClickRef.current) return;
    const next = localDate(date);
    clearCollapseTimer();
    if (value === undefined) setInternalValue(next);
    setCursorMonth(firstOfMonth(next));
    const nextStripWeek = startOfWeek(next, weekStartsOn);
    setStripWeekStart((prev) => (prev.getTime() === nextStripWeek.getTime() ? prev : nextStripWeek));
    setHoverVisible(false);
    onValueChange?.(next);
  };

  const toggleCalendar = () => {
    setHoverVisible(false);
    clearCollapseTimer();
    clearGridSettleTimer();
    stripAnimRef.current?.stop();
    stripShiftingRef.current = false;
    stripOffset.jump(0);

    const settleMs = reduceMotion
      ? 0
      : springSettleMs(
          !calendarOpen ? motionTokens.spring.morph : motionTokens.spring.smooth,
          motionTokens.duration.considered,
        );

    if (!calendarOpen) {
      // Anchor the expanded month to the strip week currently on screen so surrounding rows unfold cleanly.
      const selectedWeek = startOfWeek(selectedDate, weekStartsOn);
      const targetMonth = isSameDay(selectedWeek, stripWeekStart)
        ? firstOfMonth(selectedDate)
        : firstOfMonth(addDays(stripWeekStart, 3));
      setCursorMonth(targetMonth);
      setAnimateGrid(!reduceMotion);
      setCalendarOpen(true);
      if (!reduceMotion) {
        gridSettleTimerRef.current = setTimeout(() => {
          gridSettleTimerRef.current = null;
          setAnimateGrid(false);
        }, settleMs);
      }
      return;
    }

    const nextStripWeek = startOfWeek(selectedDate, weekStartsOn);
    setStripWeekStart((prev) => (prev.getTime() === nextStripWeek.getTime() ? prev : nextStripWeek));
    setAnimateGrid(!reduceMotion);
    setCalendarOpen(false);
    const selectedMonth = firstOfMonth(selectedDate);
    if (reduceMotion) {
      if (selectedMonth.getTime() !== cursorMonth.getTime()) {
        setCursorMonth(selectedMonth);
      }
      return;
    }

    collapseTimerRef.current = setTimeout(() => {
      collapseTimerRef.current = null;
      setAnimateGrid(false);
      setCursorMonth(firstOfMonth(selectedDateRef.current));
    }, settleMs);
  };

  const panelSpring = calendarOpen ? motionTokens.spring.morph : motionTokens.spring.smooth;
  const heightTransition: Transition = reduceMotion
    ? { duration: 0 }
    : {
        height: panelSpring,
        opacity: {
          duration: motionTokens.duration.fast,
          ease: calendarOpen ? motionTokens.ease.enter : motionTokens.ease.standard,
        },
      };

  const rowHeightTransition: Transition = animateGrid ? heightTransition : { duration: 0 };

  const stripSpring = calendarOpen ? motionTokens.spring.smooth : motionTokens.spring.morph;
  const stripControlTransition: Transition = reduceMotion
    ? { duration: 0 }
    : {
        width: stripSpring,
        marginLeft: stripSpring,
        marginRight: stripSpring,
        opacity: {
          duration: motionTokens.duration.fast,
          ease: motionTokens.ease.standard,
        },
      };

  const highlightFade: Transition = reduceMotion
    ? { duration: 0 }
    : { duration: motionTokens.duration.fast, ease: motionTokens.ease.standard };

  const renderDayCell = (date: Date, options: { inMonthGrid: boolean; focusable: boolean }) => {
    const key = dateKey(date);
    const selected = isSameDay(date, selectedDate);
    const outside = date.getMonth() !== cursorMonth.getMonth();
    const hasItems = itemDates.has(key);

    return (
      <button
        key={key}
        type="button"
        role="gridcell"
        data-day-key={key}
        aria-label={accessibleDateFormatter.format(date)}
        aria-selected={selected}
        tabIndex={options.focusable ? 0 : -1}
        onClick={() => selectDate(date)}
        onPointerEnter={() => {
          if (stripDragRef.current?.dragging || stripShiftingRef.current) return;
          if (selected) {
            setHoverVisible(false);
            return;
          }
          hoverJumpRef.current = !hoverVisible;
          setHoveredDate(key);
          setHoverVisible(true);
        }}
        className={cx(
          "relative grid min-h-14 place-items-center rounded-[var(--radius-panel)] px-1 py-2 text-sm font-semibold outline-none transition-colors duration-[var(--duration-standard)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] sm:min-h-16",
          "focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]",
          outside && options.inMonthGrid && "text-[color-mix(in_srgb,var(--text-secondary)_48%,transparent)]",
          selected && "text-[var(--primary-foreground)]",
        )}
      >
        <span className="relative z-1 grid place-items-center gap-1">
          {!options.inMonthGrid ? (
            <span className="text-[0.62rem] uppercase tracking-[0.08em] opacity-70">
              {weekdayFormatter.format(date).slice(0, 2)}
            </span>
          ) : null}
          <span>{date.getDate()}</span>
          {hasItems ? <span className="size-1 rounded-full bg-current" aria-hidden="true" /> : null}
        </span>
      </button>
    );
  };

  return (
    <motion.section
      {...props}
      aria-label={ariaLabel}
      className={cx(
        "w-full max-w-[34rem] overflow-hidden rounded-[var(--radius-shell)] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--text)] shadow-[var(--shadow-resting)] sm:p-6",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            Selected date
          </p>
          <MorphingText
            value={dateFormatter.format(selectedDate)}
            className="max-w-full text-2xl font-semibold leading-tight sm:text-[1.75rem]"
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {addTodoAction}
          <Button
            variant="bordered"
            tone="secondary"
            size="small"
            icon={<CalendarDays />}
            aria-label={calendarOpen ? "Show week strip" : "Open compact calendar"}
            aria-expanded={calendarOpen}
            onClick={toggleCalendar}
          />
        </div>
      </header>

      <div className="mt-4">
        <motion.div
          className="overflow-hidden"
          initial={false}
          animate={{ height: calendarOpen ? "auto" : 0, opacity: calendarOpen ? 1 : 0 }}
          transition={heightTransition}
          aria-hidden={!calendarOpen}
        >
          <div className="flex items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-1">
              <Button
                variant="text"
                tone="secondary"
                size="small"
                icon={<ChevronLeft />}
                aria-label="Previous month"
                tabIndex={calendarOpen ? 0 : -1}
                onClick={() => setCursorMonth((month) => addMonths(month, -1))}
              />
              <Button
                variant="text"
                tone="secondary"
                size="small"
                icon={<ChevronRight />}
                aria-label="Next month"
                tabIndex={calendarOpen ? 0 : -1}
                onClick={() => setCursorMonth((month) => addMonths(month, 1))}
              />
            </div>
            <MorphingText value={monthFormatter.format(cursorMonth)} className="text-sm font-semibold" />
            <Button
              variant="text"
              tone="secondary"
              size="small"
              label="Today"
              tabIndex={calendarOpen ? 0 : -1}
              onClick={() => selectDate(today)}
            />
          </div>
          <div className="grid grid-cols-7 pb-1" role="row">
            {weekdays.map((weekday) => (
              <span
                key={weekday}
                role="columnheader"
                className="grid h-8 place-items-center text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]"
              >
                {weekday.slice(0, 2)}
              </span>
            ))}
          </div>
        </motion.div>

        <div className="flex items-center">
          <motion.div
            className={cx("shrink-0", (calendarOpen || animateGrid) && "overflow-hidden")}
            initial={false}
            animate={{
              width: calendarOpen ? 0 : "auto",
              marginRight: calendarOpen ? 0 : 4,
              opacity: calendarOpen ? 0 : 1,
            }}
            transition={stripControlTransition}
            aria-hidden={calendarOpen}
          >
            <Button
              variant="text"
              tone="secondary"
              size="small"
              icon={<ChevronLeft />}
              aria-label="Previous week"
              tabIndex={calendarOpen ? -1 : 0}
              onClick={() => shiftStripWeek(-1)}
            />
          </motion.div>

          {/* The highlights live inside the shared grid so expand, collapse, and horizontal strip swipes stay continuous. */}
          <div
            ref={gridRef}
            className="relative isolate flex min-w-0 flex-1 flex-col overflow-hidden"
            role="grid"
            aria-label={calendarOpen ? monthFormatter.format(cursorMonth) : `Week of ${accessibleDateFormatter.format(stripWeekStart)}`}
            onPointerLeave={() => setHoverVisible(false)}
          >
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-0 rounded-[var(--radius-panel)] bg-[color-mix(in_srgb,var(--surface-muted)_24%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--focus)_22%,transparent)]"
              style={{ ...hoverFollower.style, x: hoverDisplayX }}
              initial={false}
              animate={{ opacity: ready && hoverVisible ? 1 : 0 }}
              transition={highlightFade}
            />
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-0 rounded-[var(--radius-panel)] bg-[var(--primary)]"
              style={{ ...selectedFollower.style, x: selectedDisplayX }}
              initial={false}
              animate={{ opacity: ready && selectedVisible ? 1 : 0 }}
              transition={highlightFade}
            />

            {visibleWeeks.map((week, index) => {
              const visible = calendarOpen || index === activeRow;
              const isInteractiveStrip = !calendarOpen && index === activeRow;
              return (
                <motion.div
                  key={weekKey(week)}
                  role="row"
                  className={cx("overflow-hidden", !visible && "pointer-events-none")}
                  initial={animateGrid && index !== activeRow ? { height: 0, opacity: 0 } : false}
                  animate={{ height: visible ? "auto" : 0, opacity: visible ? 1 : 0 }}
                  transition={rowHeightTransition}
                  aria-hidden={!visible}
                >
                  {isInteractiveStrip ? (
                    <div
                      ref={stripViewportRef}
                      className="w-full touch-pan-y overflow-hidden select-none"
                      onPointerDown={handleStripPointerDown}
                      onPointerMove={handleStripPointerMove}
                      onPointerUp={finishStripDrag}
                      onPointerCancel={finishStripDrag}
                      onKeyDown={(event) => {
                        if (event.key === "PageUp") {
                          event.preventDefault();
                          shiftStripWeek(-1);
                        } else if (event.key === "PageDown") {
                          event.preventDefault();
                          shiftStripWeek(1);
                        }
                      }}
                    >
                      <div className="w-full -translate-x-full">
                        <motion.div
                          ref={stripTrackRef}
                          className="flex w-full"
                          style={{ x: stripOffset }}
                        >
                          {stripWeeks.map((stripCandidate, weekIdx) => {
                            const isCenter = weekIdx === 1;
                            return (
                              <div
                                key={weekKey(stripCandidate)}
                                aria-hidden={!isCenter}
                                className="grid w-full shrink-0 grid-cols-7 gap-1 pb-1"
                              >
                                {stripCandidate.map((date) =>
                                  renderDayCell(date, { inMonthGrid: false, focusable: isCenter }),
                                )}
                              </div>
                            );
                          })}
                        </motion.div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-7 gap-1 pb-1">
                      {week.map((date) =>
                        renderDayCell(date, { inMonthGrid: calendarOpen, focusable: visible }),
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          <motion.div
            className={cx("shrink-0", (calendarOpen || animateGrid) && "overflow-hidden")}
            initial={false}
            animate={{
              width: calendarOpen ? 0 : "auto",
              marginLeft: calendarOpen ? 0 : 4,
              opacity: calendarOpen ? 0 : 1,
            }}
            transition={stripControlTransition}
            aria-hidden={calendarOpen}
          >
            <Button
              variant="text"
              tone="secondary"
              size="small"
              icon={<ChevronRight />}
              aria-label="Next week"
              tabIndex={calendarOpen ? -1 : 0}
              onClick={() => shiftStripWeek(1)}
            />
          </motion.div>
        </div>
      </div>

      {/* Agenda sits below the calendar so changing dates never shifts the calendar height/position above. */}
      <AutoHeight
        openTransition={reduceMotion ? { duration: 0 } : motionTokens.spring.morph}
        closeTransition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
        className="-mx-1 px-1"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {selectedItems.length ? (
            <motion.ul
              key={selectedKey}
              className="mt-3 grid gap-2 border-t border-[var(--border)] pb-1 pt-4"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: reduceMotion
                  ? { duration: 0 }
                  : {
                      opacity: { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter },
                      y: motionTokens.spring.snappy,
                    },
              }}
              exit={reduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : {
                    opacity: 0,
                    y: -6,
                    transition: {
                      opacity: { duration: motionTokens.duration.fast, ease: motionTokens.ease.standard },
                      y: motionTokens.spring.smooth,
                    },
                  }}
              aria-label={`Agenda for ${accessibleDateFormatter.format(selectedDate)}`}
            >
              {selectedItems.map((item) => {
                const content = (
                  <>
                    <span
                      className={cx(
                        "grid size-5 shrink-0 place-items-center rounded-full border",
                        item.completed
                          ? "border-[var(--success-surface-foreground)] bg-[var(--success-surface)] text-[var(--success-surface-foreground)]"
                          : "border-[var(--border)] text-transparent",
                      )}
                      aria-hidden="true"
                    >
                      <Check size={13} strokeWidth={2.4} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cx("block text-sm font-semibold", item.completed && "text-[var(--text-secondary)] line-through")}>{item.title}</span>
                      {item.description ? <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">{item.description}</span> : null}
                    </span>
                  </>
                );

                return (
                  <li key={item.id}>
                    {onItemToggle ? (
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 rounded-[var(--radius-panel)] bg-[var(--surface-muted)] px-3.5 py-3 text-left outline-none transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[color-mix(in_srgb,var(--surface-muted)_82%,var(--text))] focus-visible:ring-2 focus-visible:ring-[var(--focus)] motion-reduce:duration-[0.01ms]"
                        aria-pressed={item.completed}
                        onClick={() => onItemToggle(item)}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className="flex items-center gap-3 rounded-[var(--radius-panel)] bg-[var(--surface-muted)] px-3.5 py-3">{content}</div>
                    )}
                  </li>
                );
              })}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      </AutoHeight>
    </motion.section>
  );
}
