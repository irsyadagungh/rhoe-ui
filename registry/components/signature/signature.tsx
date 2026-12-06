"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { Eraser, Hand, Info, MousePointerClick, Undo2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "../button/button";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type SignatureVariant = "bordered" | "filled";
export type SignatureDrawMode = "drag" | "trackpad";

export interface SignatureTrackpadInfoState {
  penDown: boolean;
  locked: boolean;
}

export interface SignaturePoint {
  x: number;
  y: number;
  pressure?: number;
  time: number;
}

export type SignatureStroke = SignaturePoint[];

export interface SignatureRef {
  clear: () => void;
  undo: () => void;
  isEmpty: () => boolean;
  getStrokes: () => SignatureStroke[];
  toDataURL: (type?: string, quality?: number) => string;
  toSVG: () => string;
}

export interface SignatureProps
  extends Omit<ComponentPropsWithoutRef<"div">, "onChange"> {
  variant?: SignatureVariant;
  drawMode?: SignatureDrawMode;
  defaultDrawMode?: SignatureDrawMode;
  onDrawModeChange?: (mode: SignatureDrawMode) => void;
  allowModeToggle?: boolean;
  /**
   * Pengali kecepatan kursor virtual di mode trackpad.
   * 1 = normal. Naikkan jika terasa lambat, turunkan jika terlalu cepat.
   */
  trackpadSensitivity?: number;
  trackpadPlaceholder?: string;
  trackpadInfo?:
    | ReactNode
    | false
    | ((state: SignatureTrackpadInfoState) => ReactNode | false);
  trackpadInfoIcon?: ReactNode | false;
  penColor?: string;
  strokeWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  height?: number;
  placeholder?: string;
  showBaseline?: boolean;
  showActions?: boolean;
  undoLabel?: string;
  clearLabel?: string;
  disabled?: boolean;
  readOnly?: boolean;
  onChange?: (strokes: SignatureStroke[]) => void;
  onEnd?: (strokes: SignatureStroke[]) => void;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function cloneStrokes(strokes: SignatureStroke[]): SignatureStroke[] {
  return strokes.map((stroke) => stroke.map((point) => ({ ...point })));
}

function buildSvgPath(stroke: SignatureStroke) {
  if (stroke.length === 0) return "";
  if (stroke.length === 1) {
    const p = stroke[0];
    return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} L ${(p.x + 0.01).toFixed(2)} ${(p.y + 0.01).toFixed(2)}`;
  }
  const commands: string[] = [`M ${stroke[0].x.toFixed(2)} ${stroke[0].y.toFixed(2)}`];
  for (let i = 1; i < stroke.length - 1; i += 1) {
    const midX = (stroke[i].x + stroke[i + 1].x) / 2;
    const midY = (stroke[i].y + stroke[i + 1].y) / 2;
    commands.push(
      `Q ${stroke[i].x.toFixed(2)} ${stroke[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`,
    );
  }
  const last = stroke[stroke.length - 1];
  commands.push(`L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`);
  return commands.join(" ");
}

function drawStrokeOnContext(
  ctx: CanvasRenderingContext2D,
  stroke: SignatureStroke,
  color: string,
  baseWidth: number,
  minWidth: number,
  maxWidth: number,
) {
  if (stroke.length === 0) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (stroke.length === 1) {
    const point = stroke[0];
    const radius = clamp(baseWidth * (point.pressure ?? 0.5) + baseWidth * 0.2, minWidth, maxWidth) / 2;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  let prevWidth = baseWidth;
  for (let i = 1; i < stroke.length; i += 1) {
    const p0 = stroke[i - 1];
    const p1 = stroke[i];
    const p2 = stroke[i + 1];

    const dt = Math.max(1, p1.time - p0.time);
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const velocity = dist / dt;
    const targetWidth =
      p1.pressure !== undefined && p1.pressure > 0 && p1.pressure !== 0.5
        ? clamp(minWidth + (maxWidth - minWidth) * p1.pressure, minWidth, maxWidth)
        : clamp(baseWidth - velocity * 0.45, minWidth, maxWidth);
    const width = prevWidth * 0.7 + targetWidth * 0.3;
    prevWidth = width;

    const startX = i === 1 ? p0.x : (p0.x + p1.x) / 2;
    const startY = i === 1 ? p0.y : (p0.y + p1.y) / 2;
    const endX = p2 ? (p1.x + p2.x) / 2 : p1.x;
    const endY = p2 ? (p1.y + p2.y) / 2 : p1.y;

    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(p1.x, p1.y, endX, endY);
    ctx.stroke();
  }

  ctx.restore();
}

export const Signature = forwardRef<SignatureRef, SignatureProps>(function Signature(
  {
    variant = "bordered",
    drawMode: controlledDrawMode,
    defaultDrawMode = "drag",
    onDrawModeChange,
    allowModeToggle = true,
    trackpadSensitivity = 1,
    trackpadPlaceholder,
    trackpadInfo,
    trackpadInfoIcon,
    penColor,
    strokeWidth = 2.6,
    minWidth,
    maxWidth,
    height = 220,
    placeholder = "Sign here",
    showBaseline = true,
    showActions = true,
    undoLabel = "Undo",
    clearLabel = "Clear",
    disabled = false,
    readOnly = false,
    onChange,
    onEnd,
    className,
    ...props
  },
  ref,
) {
  const [uncontrolledDrawMode, setUncontrolledDrawMode] = useState<SignatureDrawMode>(defaultDrawMode);
  const activeDrawMode = controlledDrawMode ?? uncontrolledDrawMode;

  const [strokeCount, setStrokeCount] = useState(0);
  const [isDrawingDrag, setIsDrawingDrag] = useState(false);
  const [trackpadState, setTrackpadState] = useState<{
    active: boolean;
    penDown: boolean;
    locked: boolean;
  }>({ active: false, penDown: false, locked: false });
  const [virtualPos, setVirtualPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<SignatureStroke[]>([]);
  const activeStrokeRef = useRef<SignatureStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const canvasSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: height });
  const virtualPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lockStartTimeRef = useRef<number>(0);
  const trackpadRef = useRef(trackpadState);
  useLayoutEffect(() => {
    trackpadRef.current = trackpadState;
  }, [trackpadState]);

  const resolvedMinWidth = minWidth ?? Math.max(1.2, strokeWidth * 0.55);
  const resolvedMaxWidth = maxWidth ?? Math.max(strokeWidth * 1.45, strokeWidth + 1.2);

  const resolveInkColor = useCallback(() => {
    if (penColor) return penColor;
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return "#191b19";
    return window.getComputedStyle(canvas).color || "#191b19";
  }, [penColor]);

  /**
   * Rasio antara ukuran tampilan di layar (setelah transform: scale / zoom)
   * dan ukuran layout asli canvas. Bernilai 1 jika tidak ada scaling dari parent.
   */
  const getLayoutScale = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 1, y: 1 };
    const rect = canvas.getBoundingClientRect();
    const layoutW = canvas.offsetWidth || rect.width || 1;
    const layoutH = canvas.offsetHeight || rect.height || 1;
    return {
      x: rect.width > 0 ? rect.width / layoutW : 1,
      y: rect.height > 0 ? rect.height / layoutH : 1,
    };
  }, []);

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height: h } = canvasSizeRef.current;
    const safeWidth = Math.max(1, width);
    const safeHeight = Math.max(1, h);
    const scaleX = canvas.width / safeWidth;
    const scaleY = canvas.height / safeHeight;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.clearRect(0, 0, safeWidth, safeHeight);

    const color = resolveInkColor();
    for (const stroke of strokesRef.current) {
      drawStrokeOnContext(ctx, stroke, color, strokeWidth, resolvedMinWidth, resolvedMaxWidth);
    }
    if (activeStrokeRef.current) {
      drawStrokeOnContext(
        ctx,
        activeStrokeRef.current,
        color,
        strokeWidth,
        resolvedMinWidth,
        resolvedMaxWidth,
      );
    }
  }, [resolveInkColor, resolvedMaxWidth, resolvedMinWidth, strokeWidth]);

  const syncCanvasDimensions = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Pakai ukuran layout (bukan hasil getBoundingClientRect) supaya tidak
    // terpengaruh transform: scale dari parent.
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, canvas.offsetWidth || rect.width);
    const targetHeight = Math.max(1, canvas.offsetHeight || rect.height);
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

    canvasSizeRef.current = { width, height: targetHeight };
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(targetHeight * dpr));
    redrawAll();
  }, [redrawAll]);

  useEffect(() => {
    syncCanvasDimensions();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(syncCanvasDimensions);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [syncCanvasDimensions]);

  useEffect(() => {
    redrawAll();
  }, [penColor, strokeWidth, redrawAll]);

  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      redrawAll();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class", "data-palette"],
    });
    return () => observer.disconnect();
  }, [redrawAll]);

  const setDrawMode = useCallback(
    (next: SignatureDrawMode) => {
      if (controlledDrawMode === undefined) {
        setUncontrolledDrawMode(next);
      }
      onDrawModeChange?.(next);
    },
    [controlledDrawMode, onDrawModeChange],
  );

  const commitActiveStroke = useCallback(() => {
    const active = activeStrokeRef.current;
    if (!active || active.length === 0) {
      activeStrokeRef.current = null;
      return;
    }
    strokesRef.current = [...strokesRef.current, active];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    const snapshot = cloneStrokes(strokesRef.current);
    onChange?.(snapshot);
    onEnd?.(snapshot);
  }, [onChange, onEnd]);

  const clear = useCallback(() => {
    activeStrokeRef.current = null;
    strokesRef.current = [];
    setStrokeCount(0);
    redrawAll();
    onChange?.([]);
  }, [onChange, redrawAll]);

  const undo = useCallback(() => {
    if (activeStrokeRef.current) {
      activeStrokeRef.current = null;
    }
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawAll();
    onChange?.(cloneStrokes(strokesRef.current));
  }, [onChange, redrawAll]);

  const exitTrackpadMode = useCallback(() => {
    commitActiveStroke();
    setTrackpadState({ active: false, penDown: false, locked: false });
    if (typeof document !== "undefined" && document.pointerLockElement === canvasRef.current) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore exit lock errors.
      }
    }
  }, [commitActiveStroke]);

  useEffect(() => {
    if (activeDrawMode !== "trackpad" && trackpadRef.current.active) {
      exitTrackpadMode();
    }
  }, [activeDrawMode, exitTrackpadMode]);

  useEffect(() => {
    if (disabled || readOnly) {
      if (trackpadRef.current.active) exitTrackpadMode();
    }
  }, [disabled, exitTrackpadMode, readOnly]);

  const appendPointToActiveStroke = useCallback(
    (x: number, y: number, pressure?: number) => {
      const point: SignaturePoint = { x, y, pressure, time: performance.now() };
      if (!activeStrokeRef.current) {
        activeStrokeRef.current = [point];
      } else {
        const last = activeStrokeRef.current[activeStrokeRef.current.length - 1];
        if (Math.hypot(x - last.x, y - last.y) < 0.75) return;
        activeStrokeRef.current.push(point);
      }
      redrawAll();
    },
    [redrawAll],
  );

  // Trackpad Pointer Lock global listeners
  useEffect(() => {
    if (!trackpadState.active) return;

    const handlePointerLockChange = () => {
      const isLocked = document.pointerLockElement === canvasRef.current;
      if (isLocked) {
        lockStartTimeRef.current = performance.now();
        setTrackpadState((prev) => (prev.active ? { ...prev, locked: true } : prev));
      } else if (trackpadRef.current.locked) {
        commitActiveStroke();
        setTrackpadState({ active: false, penDown: false, locked: false });
      }
    };

    const handlePointerLockError = () => {
      // Fallback to unlocked hover-follow inside the canvas when lock is blocked (e.g. sandboxed iframe).
      setTrackpadState((prev) => (prev.active ? { ...prev, locked: false } : prev));
    };

    const handleDocumentMouseMove = (event: MouseEvent) => {
      if (!trackpadRef.current.active || !trackpadRef.current.locked) return;
      // Ignore synthetic cursor-warp delta emitted right as Pointer Lock engages.
      if (
        performance.now() - lockStartTimeRef.current < 50 &&
        Math.hypot(event.movementX, event.movementY) > 80
      ) {
        return;
      }
      const { width, height: h } = canvasSizeRef.current;

      // movementX/Y dibagi scale parent agar sesuai ruang layout canvas.
      const layoutScale = getLayoutScale();
      const dx = (event.movementX / layoutScale.x) * trackpadSensitivity;
      const dy = (event.movementY / layoutScale.y) * trackpadSensitivity;

      const nextX = clamp(virtualPosRef.current.x + dx, 2, Math.max(2, width - 2));
      const nextY = clamp(virtualPosRef.current.y + dy, 2, Math.max(2, h - 2));
      virtualPosRef.current = { x: nextX, y: nextY };
      setVirtualPos({ x: nextX, y: nextY });

      if (trackpadRef.current.penDown) {
        appendPointToActiveStroke(nextX, nextY, 0.5);
      }
    };

    const handleDocumentMouseDown = (event: MouseEvent) => {
      if (!trackpadRef.current.active || !trackpadRef.current.locked) return;
      if (event.button !== 0) return;
      event.preventDefault();
      if (trackpadRef.current.penDown) {
        commitActiveStroke();
        setTrackpadState((prev) => ({ ...prev, penDown: false }));
      } else {
        const { x, y } = virtualPosRef.current;
        activeStrokeRef.current = [{ x, y, pressure: 0.5, time: performance.now() }];
        redrawAll();
        setTrackpadState((prev) => ({ ...prev, penDown: true }));
      }
    };

    const handleDocumentKeyDown = (event: KeyboardEvent) => {
      if (!trackpadRef.current.active) return;
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        exitTrackpadMode();
        return;
      }
      if (event.key === " " && !event.repeat) {
        event.preventDefault();
        if (trackpadRef.current.penDown) {
          commitActiveStroke();
          setTrackpadState((prev) => ({ ...prev, penDown: false }));
        } else {
          const { x, y } = virtualPosRef.current;
          activeStrokeRef.current = [{ x, y, pressure: 0.5, time: performance.now() }];
          redrawAll();
          setTrackpadState((prev) => ({ ...prev, penDown: true }));
        }
      }
    };

    document.addEventListener("pointerlockchange", handlePointerLockChange);
    document.addEventListener("pointerlockerror", handlePointerLockError);
    document.addEventListener("mousemove", handleDocumentMouseMove);
    document.addEventListener("mousedown", handleDocumentMouseDown);
    document.addEventListener("keydown", handleDocumentKeyDown);

    return () => {
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      document.removeEventListener("pointerlockerror", handlePointerLockError);
      document.removeEventListener("mousemove", handleDocumentMouseMove);
      document.removeEventListener("mousedown", handleDocumentMouseDown);
      document.removeEventListener("keydown", handleDocumentKeyDown);
    };
  }, [
    appendPointToActiveStroke,
    commitActiveStroke,
    exitTrackpadMode,
    getLayoutScale,
    redrawAll,
    trackpadSensitivity,
    trackpadState.active,
  ]);

  useImperativeHandle(
    ref,
    () => ({
      clear,
      undo,
      isEmpty: () => strokesRef.current.length === 0 && !activeStrokeRef.current,
      getStrokes: () => cloneStrokes(strokesRef.current),
      toDataURL: (type = "image/png", quality) =>
        canvasRef.current ? canvasRef.current.toDataURL(type, quality) : "",
      toSVG: () => {
        const { width, height: h } = canvasSizeRef.current;
        const color = resolveInkColor();
        const paths = strokesRef.current
          .map((stroke) => buildSvgPath(stroke))
          .filter(Boolean)
          .map(
            (d) =>
              `<path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" />`,
          )
          .join("");
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${h}" width="${width}" height="${h}">${paths}</svg>`;
      },
    }),
    [clear, resolveInkColor, strokeWidth, undo],
  );

  // Konversi koordinat layar ke ruang layout canvas (aman terhadap scale/zoom parent).
  const getRelativePoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const { width, height: h } = canvasSizeRef.current;
    const scale = getLayoutScale();
    return {
      x: clamp((clientX - rect.left) / scale.x, 0, width),
      y: clamp((clientY - rect.top) / scale.y, 0, h),
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || readOnly) return;

    const isTouchOrStylus = event.pointerType === "touch" || event.pointerType === "pen";

    // Trackpad mode (for mouse/trackpad pointers): click activates Pointer Lock & pen down.
    if (activeDrawMode === "trackpad" && !isTouchOrStylus) {
      if (event.button !== 0) return;
      event.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.focus();

      if (trackpadRef.current.active) {
        if (!trackpadRef.current.locked) {
          if (trackpadRef.current.penDown) {
            commitActiveStroke();
            setTrackpadState((prev) => ({ ...prev, penDown: false }));
          } else {
            const pt = getRelativePoint(event.clientX, event.clientY);
            virtualPosRef.current = pt;
            setVirtualPos(pt);
            activeStrokeRef.current = [{ ...pt, pressure: 0.5, time: performance.now() }];
            redrawAll();
            setTrackpadState((prev) => ({ ...prev, penDown: true }));
          }
        }
        return;
      }

      const pt = getRelativePoint(event.clientX, event.clientY);
      virtualPosRef.current = pt;
      setVirtualPos(pt);
      activeStrokeRef.current = [{ ...pt, pressure: 0.5, time: performance.now() }];
      redrawAll();

      let locked = false;
      try {
        const result = canvas.requestPointerLock?.() as unknown;
        locked = document.pointerLockElement === canvas;
        if (locked) {
          lockStartTimeRef.current = performance.now();
        }
        if (result && typeof (result as Promise<void>).then === "function") {
          (result as Promise<void>).then(
            () => {
              if (document.pointerLockElement === canvas) {
                lockStartTimeRef.current = performance.now();
                setTrackpadState((prev) => (prev.active ? { ...prev, locked: true } : prev));
              }
            },
            () => {
              setTrackpadState((prev) => (prev.active ? { ...prev, locked: false } : prev));
            },
          );
        }
      } catch {
        locked = false;
      }

      setTrackpadState({ active: true, penDown: true, locked });
      return;
    }

    // Classic drag mode (or touch/stylus input)
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    activePointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events.
    }
    const pt = getRelativePoint(event.clientX, event.clientY);
    activeStrokeRef.current = [{ ...pt, pressure: event.pressure, time: performance.now() }];
    setIsDrawingDrag(true);
    redrawAll();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || readOnly) return;

    // Fallback unlocked trackpad hover-follow
    if (
      activeDrawMode === "trackpad" &&
      trackpadRef.current.active &&
      !trackpadRef.current.locked &&
      event.pointerType === "mouse"
    ) {
      const pt = getRelativePoint(event.clientX, event.clientY);
      virtualPosRef.current = pt;
      setVirtualPos(pt);
      if (trackpadRef.current.penDown) {
        appendPointToActiveStroke(pt.x, pt.y, 0.5);
      }
      return;
    }

    if (activePointerIdRef.current !== event.pointerId) return;
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent];
    for (const sample of coalesced) {
      const pt = getRelativePoint(sample.clientX, sample.clientY);
      appendPointToActiveStroke(pt.x, pt.y, sample.pressure);
    }
  };

  const finishDragStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    activePointerIdRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore.
    }
    setIsDrawingDrag(false);
    commitActiveStroke();
  };

  const hasContent = strokeCount > 0 || isDrawingDrag || trackpadState.active;
  const surfaceClasses =
    variant === "filled"
      ? "border-transparent bg-[var(--surface-muted)]"
      : "border-[var(--border)] bg-[var(--surface)]";

  return (
    <div
      {...props}
      className={["flex w-full flex-col gap-2.5", className].filter(Boolean).join(" ")}
    >
      <div
        ref={containerRef}
        style={{ height }}
        className={[
          "relative w-full overflow-hidden rounded-[var(--radius-panel)] border transition-[border-color,box-shadow,background-color] duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
          surfaceClasses,
          trackpadState.active
            ? "border-[var(--focus)] ring-2 ring-[color-mix(in_srgb,var(--focus)_28%,transparent)]"
            : "",
          disabled ? "cursor-not-allowed opacity-[0.55]" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {showBaseline ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-6 bottom-9 left-6 border-b border-dashed border-[color-mix(in_srgb,var(--text-secondary)_32%,transparent)]"
          />
        ) : null}

        <AnimatePresence>
          {!hasContent && (activeDrawMode === "trackpad" ? (trackpadPlaceholder ?? placeholder) : placeholder) ? (
            <motion.span
              aria-hidden="true"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
              className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-[var(--font-weight-medium)] text-[var(--text-secondary)] select-none"
            >
              {activeDrawMode === "trackpad"
                ? (trackpadPlaceholder ?? `${placeholder} — click to activate trackpad`)
                : placeholder}
            </motion.span>
          ) : null}
        </AnimatePresence>

        <canvas
          ref={canvasRef}
          tabIndex={disabled ? -1 : 0}
          aria-label={placeholder || "Signature canvas"}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDragStroke}
          onPointerCancel={finishDragStroke}
          onPointerLeave={() => {
            if (trackpadRef.current.active && !trackpadRef.current.locked && trackpadRef.current.penDown) {
              commitActiveStroke();
              setTrackpadState((prev) => ({ ...prev, penDown: false }));
            }
          }}
          className={[
            "block h-full w-full touch-none text-[var(--text)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus)]",
            disabled || readOnly ? "cursor-default" : "cursor-crosshair",
          ].join(" ")}
        />

        {trackpadState.active ? (
          <>
            <div
              aria-hidden="true"
              style={{
                // Scale harus berada di dalam transform ini (setelah translate), bukan lewat
                // class scale-*, karena properti `scale` terpisah akan menggeser posisi titik.
                transform: `translate3d(${virtualPos.x}px, ${virtualPos.y}px, 0) translate(-50%, -50%) scale(${trackpadState.penDown ? 1 : 1.1})`,
              }}
              className={[
                "pointer-events-none absolute top-0 left-0 size-3.5 rounded-full border-2 transition-[background-color,border-color] duration-75",
                trackpadState.penDown
                  ? "border-[var(--text)] bg-[var(--text)] shadow-sm"
                  : "border-[var(--text-secondary)] bg-transparent",
              ].join(" ")}
            />
            {trackpadInfo !== false
              ? (() => {
                  const resolvedInfo =
                    typeof trackpadInfo === "function"
                      ? trackpadInfo({
                          penDown: trackpadState.penDown,
                          locked: trackpadState.locked,
                        })
                      : trackpadInfo;

                  if (resolvedInfo === false) return null;

                  const infoContent =
                    resolvedInfo ??
                    `${trackpadState.penDown ? "Drawing" : "Pen lifted"} · Space/Click: toggle pen · Esc/Enter: done`;

                  return (
                    <div className="pointer-events-none absolute inset-x-0 top-2.5 flex items-center justify-center gap-1.5 px-4 text-center text-[11px] font-medium text-[var(--text-secondary)] select-none">
                      {trackpadInfoIcon === false ? null : (
                        <span
                          className="inline-flex shrink-0 items-center [&>svg]:size-3.5"
                          aria-hidden="true"
                        >
                          {trackpadInfoIcon ?? <Info />}
                        </span>
                      )}
                      <span>{infoContent}</span>
                    </div>
                  );
                })()
              : null}
          </>
        ) : null}
      </div>

      {showActions ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {allowModeToggle ? (
              <Button
                type="button"
                variant="bordered"
                size="small"
                disabled={disabled || readOnly}
                icon={activeDrawMode === "trackpad" ? <MousePointerClick /> : <Hand />}
                aria-pressed={activeDrawMode === "trackpad"}
                onClick={() =>
                  setDrawMode(activeDrawMode === "drag" ? "trackpad" : "drag")
                }
              >
                {activeDrawMode === "trackpad" ? "Trackpad mode" : "Drag mode"}
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="text"
              size="small"
              icon={<Undo2 />}
              disabled={disabled || readOnly || strokeCount === 0}
              onClick={undo}
            >
              {undoLabel}
            </Button>
            <Button
              type="button"
              variant="text"
              size="small"
              tone="danger"
              icon={<Eraser />}
              disabled={disabled || readOnly || strokeCount === 0}
              onClick={clear}
            >
              {clearLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
});