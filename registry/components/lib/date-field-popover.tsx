"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Button } from "../button/button";
import {
  Input,
  notifyExpandedSurfaceClosing,
  notifyExpandedSurfaceSettled,
  releaseExpandedSurface,
  requestExpandedSurfaceOpen,
  type InputSize,
} from "../input/input";
import { useMotionSnapshot } from "./motion-tokens";
import "../foundation.css";

export interface DateFieldPopoverProps {
  label?: ReactNode;
  valueText?: string;
  valueDisplay?: ReactNode;
  placeholder: string;
  ariaLabel?: string;
  disabled?: boolean;
  errorMessage?: ReactNode;
  variant?: "filled" | "bordered" | "ghost";
  size?: InputSize;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  calendarWidth?: "full" | "three-quarter" | number;
  panelWidth?: "full" | "three-quarter" | number;
  prefixIcon?: ReactNode;
  openLabel?: string;
  closeLabel?: string;
  dialogLabel?: string;
  scaleBaseWidth?: number | false;
  children: ReactNode | ((helpers: { close: () => void }) => ReactNode);
}

export function DateFieldPopover({
  label,
  valueText,
  valueDisplay,
  placeholder,
  ariaLabel,
  disabled = false,
  errorMessage,
  variant = "filled",
  size = "medium",
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  calendarWidth = "full",
  panelWidth: panelWidthProp,
  prefixIcon,
  openLabel = "Open calendar",
  closeLabel = "Close calendar",
  dialogLabel,
  scaleBaseWidth = 320,
  children,
}: DateFieldPopoverProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [contentHeight, setContentHeight] = useState(432);
  const [panelWidth, setPanelWidth] = useState(320);
  const [fieldWidth, setFieldWidth] = useState(320);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wasExpandedRef = useRef(false);
  const surfaceId = useId();
  const labelId = useId();
  const contentId = useId();
  const expanded = open ?? internalOpen;
  const [elevated, setElevated] = useState(expanded);
  if (expanded && !elevated) {
    setElevated(true);
  }
  const expandedRef = useRef(expanded);
  const panelHeightMotion = useMotionValue(0);
  const panelOpacityMotion = useMotionValue(0);
  const animControlsRef = useRef<Array<ReturnType<typeof animate>>>([]);
  const prevAnimExpandedRef = useRef(expanded);
  const openingUntilRef = useRef(0);
  const lastTargetHeightRef = useRef<number | null>(null);

  const commitExpanded = useCallback((next: boolean) => {
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  }, [onOpenChange, open]);

  const setExpanded = useCallback((next: boolean) => {
    if (disabled) return;
    if (next) {
      if (expanded) return;
      requestExpandedSurfaceOpen(
        surfaceId,
        () => commitExpanded(true),
        () => {
          notifyExpandedSurfaceClosing(surfaceId);
          commitExpanded(false);
        },
      );
      return;
    }
    if (!expanded) {
      releaseExpandedSurface(surfaceId);
      return;
    }
    notifyExpandedSurfaceClosing(surfaceId);
    commitExpanded(false);
  }, [commitExpanded, disabled, expanded, surfaceId]);

  const close = useCallback(() => {
    setExpanded(false);
  }, [setExpanded]);

  useEffect(() => () => {
    releaseExpandedSurface(surfaceId);
  }, [surfaceId]);

  useEffect(() => {
    if (wasExpandedRef.current && !expanded) {
      inputRef.current?.focus({ preventScroll: true });
    }
    wasExpandedRef.current = expanded;
  }, [expanded]);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const measure = () => setContentHeight(content.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => setFieldWidth(root.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const measure = () => setPanelWidth(panel.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setExpanded(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [close, expanded, setExpanded]);

  const toggle = () => {
    if (!disabled) setExpanded(!expanded);
  };
  const narrower = panelWidth < fieldWidth - 1;
  const resolvedPanelWidth = panelWidthProp ?? calendarWidth;
  const scaleFactor = scaleBaseWidth === false
    ? 1
    : Math.min(Math.max(panelWidth / scaleBaseWidth, 0.01), 1);
  const surface = variant === "ghost"
    ? "var(--surface)"
    : variant === "filled"
      ? "var(--surface-muted)"
      : "color-mix(in srgb, var(--surface-muted) 58%, var(--surface))";
  const targetHeight = expanded ? contentHeight * scaleFactor : 0;

  useLayoutEffect(() => {
    expandedRef.current = expanded;
    const targetOpacity = expanded ? 1 : 0;

    if (lastTargetHeightRef.current === null) {
      lastTargetHeightRef.current = targetHeight;
      prevAnimExpandedRef.current = expanded;
      panelHeightMotion.jump(targetHeight);
      panelOpacityMotion.jump(targetOpacity);
      return;
    }

    if (prevAnimExpandedRef.current === expanded && lastTargetHeightRef.current === targetHeight) {
      return;
    }

    const transitioningOpen = expanded && !prevAnimExpandedRef.current;
    const now = performance.now();
    if (transitioningOpen) openingUntilRef.current = now + 80;
    else if (!expanded) openingUntilRef.current = 0;

    prevAnimExpandedRef.current = expanded;
    lastTargetHeightRef.current = targetHeight;
    animControlsRef.current.forEach((control) => control.stop());
    animControlsRef.current = [];

    if (reduceMotion) {
      openingUntilRef.current = 0;
      panelHeightMotion.jump(targetHeight);
      panelOpacityMotion.jump(targetOpacity);
      if (!expanded) {
        window.requestAnimationFrame(() => {
          if (!expandedRef.current) {
            setElevated(false);
            notifyExpandedSurfaceSettled(surfaceId);
          }
        });
      }
      return;
    }

    const useMorph = expanded && (transitioningOpen || now <= openingUntilRef.current);
    const heightTransition = useMorph ? motionTokens.spring.morph : motionTokens.spring.smooth;
    const opacityTransition = expanded
      ? { duration: motionTokens.duration.fast, ease: motionTokens.ease.enter }
      : { duration: motionTokens.duration.standard, ease: motionTokens.ease.standard };

    animControlsRef.current = [
      animate(panelHeightMotion, targetHeight, {
        ...heightTransition,
        onComplete: () => {
          if (!expandedRef.current) {
            setElevated(false);
            notifyExpandedSurfaceSettled(surfaceId);
          }
        },
      }),
      animate(panelOpacityMotion, targetOpacity, opacityTransition),
    ];
  }, [expanded, motionTokens, panelHeightMotion, panelOpacityMotion, reduceMotion, surfaceId, targetHeight]);

  useEffect(() => () => {
    animControlsRef.current.forEach((control) => control.stop());
  }, []);

  return (
    <div
      ref={rootRef}
      className={["group relative z-0 w-full data-[open]:z-[120]", className].filter(Boolean).join(" ")}
      data-open={elevated || undefined}
    >
      {label && typeof label !== "string" ? (
        <span id={labelId} className="mb-2 block [font-size:calc(0.8125rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] leading-[1.4] text-[var(--text)]">{label}</span>
      ) : null}
      <Input
        ref={inputRef}
        className={[
          "[&_input]:cursor-pointer [&_input:focus-visible]:!outline-2 [&_input:focus-visible]:!outline-[var(--focus)] [&_input:focus-visible]:!outline-offset-[-2px] [&>div>div:first-child]:transition-[border-radius,border-color,background-color] [&>div>div:first-child]:duration-[var(--duration-standard)] [&>div>div:first-child]:ease-[var(--ease-standard)] motion-reduce:[&>div>div:first-child]:duration-[0.01ms]",
          elevated && "[&>div>div:first-child]:!rounded-bl-none [&>div>div:first-child]:!border-[color-mix(in_srgb,var(--border)_75%,transparent)] [&>div>div:first-child]:!border-b-transparent [&>div>div:first-child]:focus-within:!border-[color-mix(in_srgb,var(--border)_75%,transparent)] [&>div>div:first-child]:focus-within:!border-b-transparent",
          elevated && variant === "ghost" && "[&>div>div:first-child]:!bg-[var(--surface)]",
          elevated && !narrower && "[&>div>div:first-child]:!rounded-br-none",
        ].filter(Boolean).join(" ")}
        label={typeof label === "string" ? label : undefined}
        value={valueText ?? ""}
        valueDisplay={valueDisplay}
        placeholder={placeholder}
        variant={variant}
        size={size}
        disabled={disabled}
        error={errorMessage}
        readOnly
        clearable={false}
        aria-label={ariaLabel}
        aria-labelledby={label && typeof label !== "string" ? labelId : undefined}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        aria-controls={contentId}
        prefixIcon={prefixIcon ?? <CalendarDays />}
        suffixControl={(
          <Button
            className="min-h-[34px] w-[34px] shrink-0 basis-[34px] rounded-full p-0 [&_svg]:size-3.5"
            variant="text"
            tone="secondary"
            size="small"
            disabled={disabled}
            icon={(
              <motion.span
                className="grid place-items-center"
                initial={false}
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
              >
                <ChevronDown />
              </motion.span>
            )}
            aria-label={expanded ? closeLabel : openLabel}
            aria-expanded={expanded}
            onClick={toggle}
          />
        )}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggle();
          }
        }}
      />
      <motion.div
        ref={panelRef}
        id={contentId}
        role="dialog"
        aria-label={dialogLabel ?? ariaLabel ?? "Choose date"}
        aria-hidden={!expanded}
        {...(!expanded ? { inert: true } : {})}
        className="absolute left-0 top-full z-[120] max-w-full"
        style={{
          width: resolvedPanelWidth === "full" ? "100%" : resolvedPanelWidth === "three-quarter" ? "75%" : Number.isFinite(resolvedPanelWidth) ? `${Math.max(1, resolvedPanelWidth)}px` : "100%",
          height: panelHeightMotion,
          opacity: panelOpacityMotion,
        }}
      >
        {narrower && <span aria-hidden="true" className="pointer-events-none absolute left-full top-0 h-[var(--radius-surface)] w-[var(--radius-surface)]" style={{ background: `radial-gradient(circle at 100% 100%, transparent var(--radius-surface), ${surface} calc(var(--radius-surface) + 0.5px))` }} />}
        <div className="h-full overflow-hidden rounded-b-[var(--radius-surface)]" style={{ background: surface, boxShadow: elevated ? "inset 1px 0 color-mix(in srgb, var(--border) 75%, transparent), inset -1px 0 color-mix(in srgb, var(--border) 75%, transparent), inset 0 -1px color-mix(in srgb, var(--border) 75%, transparent), var(--shadow-floating)" : undefined }}>
          <div
            ref={contentRef}
            style={scaleBaseWidth === false
              ? undefined
              : {
                  width: `${100 / scaleFactor}%`,
                  transform: `scale(${scaleFactor})`,
                  transformOrigin: "top left",
                }}
          >
            {typeof children === "function" ? children({ close }) : children}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
