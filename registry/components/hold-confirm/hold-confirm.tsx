"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Check, LoaderCircle, Trash2 } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type HTMLMotionProps,
} from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import { MorphingText } from "../morphing-text/morphing-text";
import "../foundation.css";

export type HoldConfirmVariant = "filled" | "bordered";
export type HoldConfirmTone = "neutral" | "success" | "warning" | "danger";
export type HoldConfirmSize = "small" | "medium" | "large";
export type HoldConfirmStatus = "idle" | "loading" | "success";
export type HoldConfirmPhase = HoldConfirmStatus | "holding";

export interface HoldConfirmLabels {
  idle?: string;
  holding?: string;
  loading?: string;
  success?: string;
}

export interface HoldConfirmIcons {
  idle?: ReactNode;
  holding?: ReactNode;
  loading?: ReactNode;
  success?: ReactNode;
}

export interface HoldConfirmProps
  extends Omit<HTMLMotionProps<"button">, "children" | "onProgress"> {
  variant?: HoldConfirmVariant;
  tone?: HoldConfirmTone;
  size?: HoldConfirmSize;
  duration?: number;
  status?: HoldConfirmStatus;
  defaultStatus?: HoldConfirmStatus;
  onStatusChange?: (status: HoldConfirmStatus) => void;
  onConfirm?: () => void | Promise<unknown>;
  onCancel?: () => void;
  onProgress?: (progress: number) => void;
  resetDelay?: number;
  label?: string;
  labels?: HoldConfirmLabels;
  icons?: HoldConfirmIcons | false;
  iconPosition?: "start" | "end";
  children?: ReactNode;
}

const baseButtonClass =
  "relative inline-flex w-fit items-center justify-center overflow-hidden whitespace-nowrap rounded-[var(--radius-control)] border font-[inherit] [font-weight:var(--font-weight-bold)] leading-none select-none touch-none transition-[background-color,border-color,color,opacity,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms] [webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:opacity-[0.48] aria-disabled:cursor-not-allowed aria-disabled:opacity-[0.48]";

const sizeClasses: Record<HoldConfirmSize, string> = {
  small: "min-h-10 px-4 text-xs",
  medium: "min-h-[46px] px-5 [font-size:calc(0.8125rem*var(--font-scale))]",
  large: "min-h-[52px] px-6 text-sm",
};

const baseSurfaceClasses: Record<HoldConfirmVariant, Record<HoldConfirmTone, string>> = {
  filled: {
    neutral:
      "border-transparent bg-[var(--surface-muted)] text-[var(--text)] hover:bg-[color-mix(in_srgb,var(--surface-muted)_82%,var(--text))]",
    success:
      "border-transparent bg-[var(--success-surface)] text-[var(--success-surface-foreground)] hover:bg-[color-mix(in_srgb,var(--success-surface)_86%,var(--success))]",
    warning:
      "border-transparent bg-[var(--warning-surface)] text-[var(--warning-surface-foreground)] hover:bg-[color-mix(in_srgb,var(--warning-surface)_86%,var(--warning))]",
    danger:
      "border-transparent bg-[var(--danger-surface)] text-[var(--danger-surface-foreground)] hover:bg-[color-mix(in_srgb,var(--danger-surface)_86%,var(--danger))]",
  },
  bordered: {
    neutral:
      "border-[color-mix(in_srgb,var(--text)_55%,transparent)] bg-transparent text-[var(--text)] hover:border-[var(--text)] hover:bg-[color-mix(in_srgb,var(--surface-muted)_45%,transparent)]",
    success:
      "border-[color-mix(in_srgb,var(--success)_42%,var(--border))] bg-transparent text-[var(--success-surface-foreground)] hover:border-[var(--success)] hover:bg-[color-mix(in_srgb,var(--success-surface)_45%,transparent)]",
    warning:
      "border-[color-mix(in_srgb,var(--warning)_42%,var(--border))] bg-transparent text-[var(--warning-surface-foreground)] hover:border-[var(--warning)] hover:bg-[color-mix(in_srgb,var(--warning-surface)_45%,transparent)]",
    danger:
      "border-[color-mix(in_srgb,var(--danger)_42%,var(--border))] bg-transparent text-[var(--danger-surface-foreground)] hover:border-[var(--danger)] hover:bg-[color-mix(in_srgb,var(--danger-surface)_45%,transparent)]",
  },
};

const fillLayerClasses: Record<HoldConfirmVariant, Record<HoldConfirmTone, string>> = {
  filled: {
    neutral: "bg-[var(--primary)] text-[var(--primary-foreground)]",
    success: "bg-[var(--success)] text-[var(--success-foreground)]",
    warning: "bg-[var(--warning)] text-[var(--warning-foreground)]",
    danger: "bg-[var(--danger)] text-[var(--danger-foreground)]",
  },
  bordered: {
    neutral: "bg-[var(--primary)] text-[var(--primary-foreground)]",
    success: "bg-[var(--success)] text-[var(--success-foreground)]",
    warning: "bg-[var(--warning)] text-[var(--warning-foreground)]",
    danger: "bg-[var(--danger)] text-[var(--danger-foreground)]",
  },
};

const loadingSurfaceClasses: Record<HoldConfirmVariant, Record<HoldConfirmTone, string>> = {
  filled: {
    neutral: "border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]",
    success: "border-transparent bg-[var(--success)] text-[var(--success-foreground)]",
    warning: "border-transparent bg-[var(--warning)] text-[var(--warning-foreground)]",
    danger: "border-transparent bg-[var(--danger)] text-[var(--danger-foreground)]",
  },
  bordered: {
    neutral: "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]",
    success: "border-[var(--success)] bg-[var(--success)] text-[var(--success-foreground)]",
    warning: "border-[var(--warning)] bg-[var(--warning)] text-[var(--warning-foreground)]",
    danger: "border-[var(--danger)] bg-[var(--danger)] text-[var(--danger-foreground)]",
  },
};

const successSurfaceClasses: Record<HoldConfirmVariant, string> = {
  filled: "border-transparent bg-[var(--success-surface)] text-[var(--success-surface-foreground)]",
  bordered: "border-[var(--success)] bg-[var(--success-surface)] text-[var(--success-surface-foreground)]",
};

function renderStateIcon(
  phase: HoldConfirmPhase,
  icons: HoldConfirmIcons | false | undefined,
  reduceMotion: boolean,
) {
  if (icons === false) return null;

  let node: ReactNode = null;
  if (phase === "loading") {
    node = icons?.loading ?? <LoaderCircle />;
  } else if (phase === "success") {
    node = icons?.success ?? <Check />;
  } else if (phase === "holding") {
    node = icons?.holding ?? icons?.idle ?? <Trash2 />;
  } else {
    node = icons?.idle ?? <Trash2 />;
  }

  return (
    <span className="relative grid size-[18px] shrink-0 place-items-center" aria-hidden="true">
      <motion.span
        key={phase === "holding" ? "idle" : phase}
        className="grid place-items-center [&>svg]:size-[18px]"
        initial={reduceMotion ? false : { opacity: 0.4, scale: 0.72 }}
        animate={{
          opacity: 1,
          scale: 1,
          rotate: phase === "loading" && !reduceMotion ? 360 : 0,
        }}
        transition={
          phase === "loading" && !reduceMotion
            ? {
                opacity: { duration: 0.16 },
                scale: { duration: 0.16 },
                rotate: { duration: 0.85, ease: "linear", repeat: Infinity },
              }
            : { duration: reduceMotion ? 0 : 0.18 }
        }
      >
        {node}
      </motion.span>
    </span>
  );
}

export const HoldConfirm = forwardRef<HTMLButtonElement, HoldConfirmProps>(function HoldConfirm(
  {
    variant = "filled",
    tone = "danger",
    size = "medium",
    duration = 1400,
    status: controlledStatus,
    defaultStatus = "idle",
    onStatusChange,
    onConfirm,
    onCancel,
    onProgress,
    resetDelay,
    label,
    labels,
    icons,
    iconPosition = "start",
    children,
    className,
    disabled = false,
    type = "button",
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onKeyDown,
    onKeyUp,
    onBlur,
    ...props
  },
  ref,
) {
  const [uncontrolledStatus, setUncontrolledStatus] = useState<HoldConfirmStatus>(defaultStatus);
  const status = controlledStatus ?? uncontrolledStatus;
  const [isHolding, setIsHolding] = useState(false);

  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useLayoutEffect(() => {
    motionTokensRef.current = motionTokens;
  }, [motionTokens]);

  const progress = useMotionValue(0);
  const clipPath = useTransform(
    progress,
    (value) => `inset(0 ${Math.max(0, 100 - value * 100).toFixed(2)}% 0 0)`,
  );

  const buttonElRef = useRef<HTMLButtonElement | null>(null);
  const animationRef = useRef<ReturnType<typeof animate> | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activeKeyRef = useRef<string | null>(null);
  const completedRef = useRef(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const setMergedRef = useCallback(
    (node: HTMLButtonElement | null) => {
      buttonElRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  const setStatus = useCallback(
    (next: HoldConfirmStatus) => {
      if (controlledStatus === undefined) {
        setUncontrolledStatus(next);
      }
      onStatusChange?.(next);
    },
    [controlledStatus, onStatusChange],
  );

  const clearResetTimer = useCallback(() => {
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const stopAnimation = useCallback(() => {
    animationRef.current?.stop();
    animationRef.current = null;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopAnimation();
      clearResetTimer();
    };
  }, [clearResetTimer, stopAnimation]);

  useEffect(() => {
    if (status !== "idle") {
      stopAnimation();
      setIsHolding(false);
      activePointerIdRef.current = null;
      activeKeyRef.current = null;
      progress.jump(0);
    }
  }, [progress, status, stopAnimation]);

  useEffect(() => {
    if (status === "success" && typeof resetDelay === "number" && resetDelay > 0) {
      clearResetTimer();
      resetTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        setStatus("idle");
      }, resetDelay);
      return clearResetTimer;
    }
    return undefined;
  }, [clearResetTimer, resetDelay, setStatus, status]);

  const completeHold = useCallback(() => {
    completedRef.current = true;
    setIsHolding(false);
    activePointerIdRef.current = null;
    activeKeyRef.current = null;
    stopAnimation();
    progress.jump(1);
    onProgress?.(1);

    if (!onConfirm) {
      setStatus("success");
      return;
    }

    try {
      const result = onConfirm();
      if (result && typeof (result as PromiseLike<unknown>).then === "function") {
        setStatus("loading");
        Promise.resolve(result).then(
          () => {
            if (!mountedRef.current) return;
            setStatus("success");
          },
          () => {
            if (!mountedRef.current) return;
            setStatus("idle");
            progress.jump(0);
            onProgress?.(0);
          },
        );
      } else {
        setStatus("success");
      }
    } catch {
      setStatus("idle");
      progress.jump(0);
      onProgress?.(0);
    }
  }, [onConfirm, onProgress, progress, setStatus, stopAnimation]);

  const cancelHold = useCallback(
    (notify = true) => {
      if (completedRef.current) return;
      const wasHolding = activePointerIdRef.current !== null || activeKeyRef.current !== null;
      activePointerIdRef.current = null;
      activeKeyRef.current = null;
      if (!wasHolding) return;

      setIsHolding(false);
      stopAnimation();

      if (reduceMotion) {
        progress.jump(0);
        onProgress?.(0);
      } else {
        animationRef.current = animate(progress, 0, {
          ...motionTokensRef.current.spring.snappy,
          onUpdate: (latest) => onProgress?.(latest),
        });
      }

      if (notify) {
        onCancel?.();
      }
    },
    [onCancel, onProgress, progress, reduceMotion, stopAnimation],
  );

  const startHold = useCallback(() => {
    if (disabled || status !== "idle") return;
    clearResetTimer();
    stopAnimation();
    completedRef.current = false;
    setIsHolding(true);

    const safeDuration = Math.max(0, duration);
    if (safeDuration === 0) {
      completeHold();
      return;
    }

    const startValue = progress.get();
    const remainingSeconds = (safeDuration * (1 - startValue)) / 1000;

    animationRef.current = animate(progress, 1, {
      duration: Math.max(0.05, remainingSeconds),
      ease: "linear",
      onUpdate: (latest) => onProgress?.(latest),
      onComplete: () => {
        if (!mountedRef.current || completedRef.current) return;
        completeHold();
      },
    });
  }, [clearResetTimer, completeHold, disabled, duration, onProgress, progress, status, stopAnimation]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || disabled || status !== "idle") return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    activePointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported in synthetic environments.
    }
    startHold();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(event);
    if (activePointerIdRef.current !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const tolerance = 14;
    const outside =
      event.clientX < rect.left - tolerance ||
      event.clientX > rect.right + tolerance ||
      event.clientY < rect.top - tolerance ||
      event.clientY > rect.bottom + tolerance;
    if (outside) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if already released.
      }
      cancelHold(true);
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    onPointerUp?.(event);
    if (activePointerIdRef.current !== event.pointerId) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if already released.
    }
    cancelHold(true);
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    onPointerCancel?.(event);
    if (activePointerIdRef.current !== event.pointerId) return;
    cancelHold(true);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled) return;

    if (event.key === "Escape" && isHolding) {
      event.preventDefault();
      cancelHold(true);
      return;
    }

    if (status !== "idle") return;
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      if (activeKeyRef.current === null) {
        activeKeyRef.current = event.key;
        startHold();
      }
    }
  };

  const handleKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    onKeyUp?.(event);
    if (activeKeyRef.current && event.key === activeKeyRef.current) {
      event.preventDefault();
      cancelHold(true);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
    onBlur?.(event);
    cancelHold(true);
  };

  const phase: HoldConfirmPhase =
    status === "idle" && isHolding ? "holding" : status;

  const hasCustomIdle = label !== undefined || labels?.idle !== undefined;
  const idleText = labels?.idle ?? label ?? (typeof children === "string" ? children : undefined) ?? "Delete";
  const defaultLoadingText = hasCustomIdle && idleText !== "Delete" ? "Processing..." : "Deleting...";
  const defaultSuccessText = hasCustomIdle && idleText !== "Delete" ? "Confirmed" : "Deleted";

  const activeText =
    phase === "loading"
      ? (labels?.loading ?? defaultLoadingText)
      : phase === "success"
        ? (labels?.success ?? defaultSuccessText)
        : phase === "holding"
          ? (labels?.holding ?? idleText)
          : idleText;

  const useCustomChildren =
    phase === "idle" &&
    children !== undefined &&
    typeof children !== "string" &&
    labels?.idle === undefined &&
    label === undefined;

  const surfaceClass =
    status === "loading"
      ? loadingSurfaceClasses[variant][tone]
      : status === "success"
        ? successSurfaceClasses[variant]
        : baseSurfaceClasses[variant][tone];

  const renderInnerContent = (forOverlay: boolean) => {
    const iconNode = renderStateIcon(phase, icons, reduceMotion);
    const labelNode = useCustomChildren ? (
      <span>{children}</span>
    ) : forOverlay ? (
      <span className="whitespace-nowrap">{activeText}</span>
    ) : (
      <MorphingText value={activeText} />
    );

    return (
      <span className="relative inline-flex items-center justify-center gap-2">
        {iconNode && iconPosition === "start" ? iconNode : null}
        {labelNode}
        {iconNode && iconPosition === "end" ? iconNode : null}
      </span>
    );
  };

  const hasCustomWidth = Boolean(className && /(?:^|\s)!?w-/.test(className));

  return (
    <motion.button
      ref={setMergedRef}
      {...props}
      type={type}
      disabled={disabled}
      aria-busy={status === "loading" || undefined}
      aria-live="polite"
      data-state={phase}
      animate={{
        scale: isHolding && !reduceMotion ? 0.98 : 1,
      }}
      transition={reduceMotion ? { duration: 0 } : motionTokens.spring.taut}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={handleBlur}
      className={[
        baseButtonClass,
        !hasCustomWidth ? "w-fit" : "",
        sizeClasses[size],
        surfaceClass,
        status !== "idle" ? "cursor-default" : "cursor-pointer",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="relative z-[1] inline-flex items-center justify-center">
        {renderInnerContent(false)}
      </span>

      {status === "idle" ? (
        <motion.span
          aria-hidden="true"
          className={[
            "pointer-events-none absolute inset-0 z-[2] inline-flex items-center justify-center",
            sizeClasses[size],
            fillLayerClasses[variant][tone],
          ].join(" ")}
          style={{ clipPath }}
        >
          {renderInnerContent(true)}
        </motion.span>
      ) : null}
    </motion.button>
  );
});
