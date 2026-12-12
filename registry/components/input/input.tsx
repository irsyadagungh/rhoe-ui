"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ComponentPropsWithoutRef,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Button, type ButtonSize } from "../button/button";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type InputVariant = "filled" | "bordered" | "ghost";
export type InputType = "text" | "email" | "password" | "search" | "tel" | "url";
export type InputSize = ButtonSize;

let lastInteractionWasKeyboard = false;
let focusModalityListenersBound = false;

function ensureFocusModalityListeners() {
  if (focusModalityListenersBound || typeof window === "undefined") return;
  focusModalityListenersBound = true;
  window.addEventListener(
    "pointerdown",
    () => {
      lastInteractionWasKeyboard = false;
    },
    true,
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Meta" || event.key === "Control" || event.key === "Alt" || event.key === "Shift") {
        return;
      }
      lastInteractionWasKeyboard = true;
    },
    true,
  );
}

interface ExpandedSurfaceEntry {
  id: string;
  close: () => void;
}

interface PendingExpandedSurface {
  id: string;
  open: () => void;
  close: () => void;
}

let activeExpandedSurface: ExpandedSurfaceEntry | null = null;
let settlingExpandedSurfaceId: string | null = null;
let settlingSafetyTimer: number | null = null;
let pendingExpandedSurface: PendingExpandedSurface | null = null;
let cancelPendingListener: (() => void) | null = null;

function clearSettlingSafetyTimer() {
  if (settlingSafetyTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(settlingSafetyTimer);
    settlingSafetyTimer = null;
  }
}

function clearPendingExpandedSurfaceListener() {
  cancelPendingListener?.();
  cancelPendingListener = null;
}

function armPendingCancelListener() {
  clearPendingExpandedSurfaceListener();
  if (typeof document === "undefined") return;
  const onPointerDown = () => {
    pendingExpandedSurface = null;
    clearPendingExpandedSurfaceListener();
  };
  document.addEventListener("pointerdown", onPointerDown, { capture: true, once: true });
  cancelPendingListener = () => {
    document.removeEventListener("pointerdown", onPointerDown, { capture: true });
  };
}

export function requestExpandedSurfaceOpen(id: string, open: () => void, close: () => void) {
  if (settlingExpandedSurfaceId === id) {
    settlingExpandedSurfaceId = null;
    clearSettlingSafetyTimer();
  }
  if (activeExpandedSurface && activeExpandedSurface.id !== id) {
    const previous = activeExpandedSurface;
    activeExpandedSurface = null;
    settlingExpandedSurfaceId = previous.id;
    previous.close();
  }
  if (settlingExpandedSurfaceId && settlingExpandedSurfaceId !== id) {
    pendingExpandedSurface = { id, open, close };
    armPendingCancelListener();
    clearSettlingSafetyTimer();
    if (typeof window !== "undefined") {
      const targetSettlingId = settlingExpandedSurfaceId;
      settlingSafetyTimer = window.setTimeout(() => {
        if (settlingExpandedSurfaceId === targetSettlingId) {
          notifyExpandedSurfaceSettled(targetSettlingId);
        }
      }, 500);
    }
    return;
  }
  pendingExpandedSurface = null;
  clearPendingExpandedSurfaceListener();
  activeExpandedSurface = { id, close };
  open();
}

export function notifyExpandedSurfaceClosing(id: string) {
  if (pendingExpandedSurface?.id === id) {
    pendingExpandedSurface = null;
    clearPendingExpandedSurfaceListener();
  }
  if (activeExpandedSurface?.id === id) {
    activeExpandedSurface = null;
    settlingExpandedSurfaceId = id;
    clearSettlingSafetyTimer();
    if (typeof window !== "undefined") {
      settlingSafetyTimer = window.setTimeout(() => {
        if (settlingExpandedSurfaceId === id) {
          notifyExpandedSurfaceSettled(id);
        }
      }, 500);
    }
  }
}

export function notifyExpandedSurfaceSettled(id: string) {
  if (settlingExpandedSurfaceId !== id) return;
  settlingExpandedSurfaceId = null;
  clearSettlingSafetyTimer();
  clearPendingExpandedSurfaceListener();
  const next = pendingExpandedSurface;
  pendingExpandedSurface = null;
  if (next) {
    activeExpandedSurface = { id: next.id, close: next.close };
    next.open();
  }
}

export function releaseExpandedSurface(id: string) {
  if (activeExpandedSurface?.id === id) {
    activeExpandedSurface = null;
  }
  if (pendingExpandedSurface?.id === id) {
    pendingExpandedSurface = null;
    clearPendingExpandedSurfaceListener();
  }
  if (settlingExpandedSurfaceId === id) {
    notifyExpandedSurfaceSettled(id);
  }
}

interface CharacterItem {
  id: number;
  value: string;
  isNew: boolean;
  delay: number;
}

export interface InputProps
  extends Omit<ComponentPropsWithoutRef<"input">, "prefix" | "size" | "type" | "value" | "defaultValue"> {
  label?: string;
  hint?: string;
  error?: ReactNode;
  placeholder?: string;
  prefixIcon?: ReactNode;
  suffixIcon?: ReactNode;
  suffixControl?: ReactNode;
  variant?: InputVariant;
  size?: InputSize;
  dense?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  clearLabel?: string;
  maskCharacter?: string;
  animationDuration?: number;
  valueFeedbackKey?: number;
  valueDisplay?: ReactNode;
  /** Allows valueDisplay to contain interactive controls such as removable chips. */
  valueDisplayInteractive?: boolean;
  /** Handles clicks inside an interactive value display. */
  onValueDisplayClick?: MouseEventHandler<HTMLDivElement>;
  clearable?: boolean;
  inputClassName?: string;
  externalTrailing?: ReactNode;
  externalTrailingClassName?: string;
  type?: InputType;
  showPasswordToggle?: boolean;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
  /** Shows the focus border when focused via mouse/pointer click. Defaults to false (keyboard focus still shows the focus border). */
  focusRingOnPointer?: boolean;
  /** Applies the subtle hover background tint on ghost fields. Defaults to true. */
  hoverable?: boolean;
  expanded?: boolean;
  expandedContent?: ReactNode;
  onExpandedSettled?: (expanded: boolean) => void;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({
  id,
  label,
  hint,
  error,
  placeholder,
  prefixIcon,
  suffixIcon,
  suffixControl,
  variant = "filled",
  size = "medium",
  dense = false,
  focusRingOnPointer = false,
  hoverable = true,
  value,
  defaultValue = "",
  disabled,
  required,
  className,
  style,
  onChange,
  onScroll,
  onValueChange,
  clearLabel = "Clear input",
  maskCharacter = "•",
  animationDuration,
  valueFeedbackKey = 0,
  valueDisplay,
  valueDisplayInteractive = false,
  onValueDisplayClick,
  clearable = variant !== "ghost",
  inputClassName,
  externalTrailing,
  externalTrailingClassName,
  type = "text",
  showPasswordToggle = false,
  showPasswordLabel = "Show password",
  hidePasswordLabel = "Hide password",
  expanded = false,
  expandedContent,
  onExpandedSettled,
  "aria-describedby": ariaDescribedBy,
  ...props
}, forwardedRef) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const expandedContainerRef = useRef<HTMLDivElement>(null);
  const expandedHeight = useMotionValue(0);
  const expandedControlRef = useRef<ReturnType<typeof animate> | null>(null);
  const wasExpandedRef = useRef(expanded);
  const expandedRef = useRef(expanded);
  const onExpandedSettledRef = useRef(onExpandedSettled);
  const openingUntilRef = useRef(0);
  const lastExpandedTargetRef = useRef<number | null>(null);
  const [expandedSurfaceOpen, setExpandedSurfaceOpen] = useState(expanded);
  if (expanded && !expandedSurfaceOpen) {
    setExpandedSurfaceOpen(true);
  }
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [focusedModality, setFocusedModality] = useState<"keyboard" | "pointer" | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const currentValue = value ?? internalValue;

  useEffect(() => {
    ensureFocusModalityListeners();
  }, []);
  const [characterState, setCharacterState] = useState<{
    value: string;
    items: CharacterItem[];
    nextId: number;
  }>(() => ({
    value: currentValue,
    items: Array.from(currentValue).map((character, index) => ({
      id: index,
      value: character,
      isNew: false,
      delay: 0,
    })),
    nextId: currentValue.length,
  }));
  const describedBy = [ariaDescribedBy, error ? errorId : hint ? hintId : undefined]
    .filter(Boolean)
    .join(" ") || undefined;
  const hasValue = currentValue.length > 0;
  const controlSize = dense ? "small" : size;
  const controlHeightClass = {
    small: "min-h-10",
    medium: "min-h-[46px]",
    large: "min-h-[52px]",
  }[controlSize];
  const contentHeightClass = {
    small: "min-h-[38px]",
    medium: "min-h-[44px]",
    large: "min-h-[50px]",
  }[controlSize];
  const showFocusBorder =
    focusedModality === "keyboard" || (focusRingOnPointer && focusedModality === "pointer");
  const appearanceClass = error
    ? "border-[var(--danger-surface-foreground)] bg-[color-mix(in_srgb,var(--danger-surface)_36%,var(--surface))]"
    : variant === "ghost"
      ? !disabled && hoverable
        ? "border-transparent bg-transparent hover:bg-[color-mix(in_srgb,var(--surface-muted)_65%,transparent)]"
        : "border-transparent bg-transparent"
      : variant === "filled"
        ? "border-transparent bg-[var(--surface-muted)]"
        : "border-[var(--border)] bg-[color-mix(in_srgb,var(--surface-muted)_58%,var(--surface))]";
  const isPassword = type === "password";
  const resolvedType = isPassword && passwordVisible ? "text" : type;
  const hasCustomFontSize = Boolean(
    inputClassName && /(?:^|\s)text-(?:xs|sm|base|lg|xl|\d+xl|\[[\d.])/.test(inputClassName),
  );
  const hasCustomLeading = Boolean(
    inputClassName && /(?:^|\s)leading-/.test(inputClassName),
  );
  const hasCustomTracking = Boolean(
    inputClassName && /(?:^|\s)tracking-/.test(inputClassName),
  );
  const hasCustomTextColor = Boolean(
    inputClassName && /(?:^|\s)text-(?:\[var\(|current|inherit|transparent|\[#)/.test(inputClassName),
  );
  const fieldTypographyClass = [
    !hasCustomFontSize && "[font-size:calc(0.875rem*var(--font-scale))]",
    !hasCustomLeading && "leading-[1.5]",
    !hasCustomTracking && "tracking-[-0.01em]",
    !hasCustomTextColor && "text-[var(--text)]",
    inputClassName,
  ]
    .filter(Boolean)
    .join(" ");

  if (characterState.value !== currentValue) {
    const previousItems = characterState.items;
    const previousCharacters = previousItems.map((item) => item.value);
    const nextCharacters = Array.from(currentValue);
    const sequenceLengths = Array.from(
      { length: previousCharacters.length + 1 },
      () => Array<number>(nextCharacters.length + 1).fill(0),
    );

    for (let previousIndex = previousCharacters.length - 1; previousIndex >= 0; previousIndex -= 1) {
      for (let nextIndex = nextCharacters.length - 1; nextIndex >= 0; nextIndex -= 1) {
        sequenceLengths[previousIndex][nextIndex] = previousCharacters[previousIndex] === nextCharacters[nextIndex]
          ? (sequenceLengths[previousIndex + 1][nextIndex + 1] ?? 0) + 1
          : Math.max(
              sequenceLengths[previousIndex + 1][nextIndex] ?? 0,
              sequenceLengths[previousIndex][nextIndex + 1] ?? 0,
            );
      }
    }

    const items: CharacterItem[] = [];
    let nextId = characterState.nextId;
    let previousIndex = 0;
    let nextIndex = 0;
    let insertionIndex = 0;

    while (nextIndex < nextCharacters.length) {
      if (
        previousIndex < previousCharacters.length &&
        previousCharacters[previousIndex] === nextCharacters[nextIndex]
      ) {
        items.push({ ...previousItems[previousIndex], isNew: false, delay: 0 });
        previousIndex += 1;
        nextIndex += 1;
      } else if (
        previousIndex < previousCharacters.length &&
        (sequenceLengths[previousIndex + 1][nextIndex] ?? 0) >=
          (sequenceLengths[previousIndex][nextIndex + 1] ?? 0)
      ) {
        previousIndex += 1;
      } else {
        items.push({
          id: nextId,
          value: nextCharacters[nextIndex],
          isNew: !reduceMotion,
          delay: reduceMotion ? 0 : insertionIndex * 25,
        });
        nextId += 1;
        nextIndex += 1;
        insertionIndex += 1;
      }
    }

    setCharacterState({ value: currentValue, items, nextId });
  }

  useImperativeHandle(forwardedRef, () => inputRef.current as HTMLInputElement);

  const updateValue = (nextValue: string) => {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  };

  const clear = () => {
    updateValue("");
    inputRef.current?.focus();
  };

  const syncVisualScroll = () => {
    if (overlayRef.current && inputRef.current) {
      overlayRef.current.scrollLeft = inputRef.current.scrollLeft;
    }
  };

  useLayoutEffect(() => {
    syncVisualScroll();
  }, [currentValue]);

  useLayoutEffect(() => {
    expandedRef.current = expanded;
    onExpandedSettledRef.current = onExpandedSettled;
    const node = expandedContainerRef.current;
    if (!expandedContent || !node) {
      expandedControlRef.current?.stop();
      expandedControlRef.current = null;
      wasExpandedRef.current = false;
      openingUntilRef.current = 0;
      lastExpandedTargetRef.current = null;
      expandedHeight.jump(0);
      return;
    }

    const raw = getComputedStyle(node).getPropertyValue("--input-expanded-height").trim();
    const parsed = Number.parseFloat(raw);
    const target = expanded ? (Number.isFinite(parsed) && parsed > 0 ? parsed : 300) : 0;

    if (lastExpandedTargetRef.current === null) {
      lastExpandedTargetRef.current = target;
      wasExpandedRef.current = expanded;
      expandedHeight.jump(target);
      return;
    }

    if (wasExpandedRef.current === expanded && lastExpandedTargetRef.current === target) {
      return;
    }

    const transitioningOpen = expanded && !wasExpandedRef.current;
    const now = performance.now();
    if (transitioningOpen) openingUntilRef.current = now + 80;
    else if (!expanded) openingUntilRef.current = 0;

    wasExpandedRef.current = expanded;
    lastExpandedTargetRef.current = target;
    expandedControlRef.current?.stop();

    if (reduceMotion) {
      openingUntilRef.current = 0;
      expandedHeight.jump(target);
      if (!expanded) {
        window.requestAnimationFrame(() => {
          if (!expandedRef.current) {
            setExpandedSurfaceOpen(false);
            onExpandedSettledRef.current?.(false);
          }
        });
      }
      return;
    }

    const useMorph = expanded && (transitioningOpen || now <= openingUntilRef.current);
    const transition = useMorph ? motionTokens.spring.morph : motionTokens.spring.smooth;
    expandedControlRef.current = animate(expandedHeight, target, {
      ...transition,
      onComplete: () => {
        if (!expandedRef.current) {
          setExpandedSurfaceOpen(false);
          onExpandedSettledRef.current?.(false);
        }
      },
    });
  });

  useEffect(() => () => {
    expandedControlRef.current?.stop();
  }, []);

  const settleCharacter = (characterId: number) => {
    setCharacterState((currentState) => {
      const item = currentState.items.find((character) => character.id === characterId);
      if (!item?.isNew) return currentState;

      return {
        ...currentState,
        items: currentState.items.map((character) =>
          character.id === characterId
            ? { ...character, isNew: false, delay: 0 }
            : character,
        ),
      };
    });
  };

  const displayCharacter = (character: string) =>
    isPassword && !passwordVisible ? maskCharacter : character === " " ? "\u00a0" : character;
  const hasAnimatingCharacters = characterState.items.some((item) => item.isNew);
  const isSurfaceExpanded = Boolean(expandedContent) && (expanded || expandedSurfaceOpen);

  return (
    <div className={["relative grid w-full gap-2", isSurfaceExpanded && "z-[120]", className].filter(Boolean).join(" ")}>
      {label ? <label className="[font-size:calc(0.8125rem*var(--font-scale))] leading-[1.4] [font-weight:var(--font-weight-semibold)] text-[var(--text)]" htmlFor={inputId}>{label}{required ? <span aria-hidden="true"> *</span> : null}</label> : null}
      <div className={[
        "relative min-w-0",
        expandedContent && controlHeightClass,
        externalTrailing && "grid min-w-0 grid-cols-[minmax(0,1fr)_var(--input-external-width,auto)] items-end gap-[var(--input-external-gap,4px)] transition-[grid-template-columns,gap] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
      ].filter(Boolean).join(" ")}>
        <div
          onPointerDown={() => {
            lastInteractionWasKeyboard = false;
            if (focusedModality === "keyboard") setFocusedModality("pointer");
          }}
          className={[
            "flex flex-col items-start overflow-hidden rounded-[var(--radius-control)] border text-[var(--text)] transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
            expandedContent ? "absolute inset-x-0 top-0 w-full" : "relative",
            controlHeightClass,
            appearanceClass,
            !isSurfaceExpanded && showFocusBorder && !error && "!border-[var(--focus)]",
            disabled && "cursor-not-allowed opacity-[0.52]",
            isSurfaceExpanded ? `z-[120] ${variant === "ghost" ? "!bg-[var(--surface)]" : ""} !border-transparent focus-within:!border-transparent ring-1 ring-inset ring-[color-mix(in_srgb,var(--border)_75%,transparent)] shadow-[var(--shadow-floating)]` : "z-0",
          ].filter(Boolean).join(" ")}
          style={animationDuration
            ? ({ "--input-character-duration": `${animationDuration}ms` } as CSSProperties)
            : undefined}
        >
        <div className={[
          "grid w-full min-w-0 items-center gap-2 px-3.5",
          prefixIcon
            ? "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'prefix_input_trailing']"
            : "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'input_trailing']",
          contentHeightClass,
        ].filter(Boolean).join(" ")}>
          {prefixIcon ? <span className="[grid-area:prefix] grid min-w-5 shrink-0 place-items-center text-[var(--text-secondary)] [&>svg]:size-[18px]" aria-hidden="true">{prefixIcon}</span> : null}
          <div className={[
            "relative [grid-area:input] flex min-w-0 flex-1 items-center overflow-hidden",
            contentHeightClass,
          ].filter(Boolean).join(" ")}>
          <div
            ref={overlayRef}
            className={[
              "absolute inset-0 flex items-center whitespace-nowrap [font-feature-settings:'kern'_0,'liga'_0,'clig'_0] [font-kerning:none] [font-variant-ligatures:none] select-none",
              fieldTypographyClass,
              valueDisplayInteractive ? "z-[2] pointer-events-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "pointer-events-none overflow-hidden",
              valueDisplayInteractive && onValueDisplayClick && "cursor-pointer",
              valueFeedbackKey > 0 && "animate-[rhoe-input-value-error-feedback_var(--duration-standard)_var(--ease-enter)] motion-reduce:animate-[rhoe-input-value-error-feedback-reduced_var(--duration-fast)_var(--ease-standard)]",
            ].filter(Boolean).join(" ")}
            key={valueFeedbackKey}
            aria-hidden={valueDisplayInteractive ? undefined : true}
            onClick={valueDisplayInteractive ? onValueDisplayClick : undefined}
          >
            <span data-input-value>
              {valueDisplay ?? (hasAnimatingCharacters
                ? characterState.items.map((item) => (
                    <span
                      className={item.isNew ? "inline-block animate-[rhoe-input-character-reveal_var(--input-character-duration,var(--duration-reveal))_var(--ease-enter)_both] will-change-[transform,opacity] motion-reduce:inline motion-reduce:animate-none motion-reduce:transform-none motion-reduce:will-change-auto" : undefined}
                      key={item.id}
                      onAnimationEnd={() => settleCharacter(item.id)}
                      style={{ animationDelay: item.delay ? `${item.delay}ms` : undefined }}
                    >
                      {displayCharacter(item.value)}
                    </span>
                  ))
                : characterState.items.map((item) => displayCharacter(item.value)).join(""))}
            </span>
          </div>
          <input
            {...props}
            ref={inputRef}
            id={inputId}
            className={[
              "relative z-[1] h-full [min-height:inherit] w-full min-w-0 appearance-none border-0 bg-transparent p-0 caret-[var(--focus)] outline-none placeholder:text-[var(--text-secondary)] placeholder:opacity-100 [font-feature-settings:'kern'_0,'liga'_0,'clig'_0] [font-kerning:none] [font-variant-ligatures:none] disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",
              fieldTypographyClass,
              hasValue && "!text-transparent ![-webkit-text-fill-color:transparent] ![text-shadow:none]",
              isPassword && showPasswordToggle && "[&::-webkit-contacts-auto-fill-button]:pointer-events-none [&::-webkit-contacts-auto-fill-button]:invisible [&::-webkit-contacts-auto-fill-button]:absolute [&::-webkit-contacts-auto-fill-button]:right-0 [&::-webkit-credentials-auto-fill-button]:pointer-events-none [&::-webkit-credentials-auto-fill-button]:invisible [&::-webkit-credentials-auto-fill-button]:absolute [&::-webkit-credentials-auto-fill-button]:right-0",
            ].filter(Boolean).join(" ")}
            style={hasValue ? {
              ...style,
              color: "transparent",
              WebkitTextFillColor: "transparent",
            } : style}
            type={resolvedType}
            value={currentValue}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            aria-placeholder={placeholder}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            onChange={(event) => {
              updateValue(event.currentTarget.value);
              onChange?.(event);
              requestAnimationFrame(syncVisualScroll);
            }}
            onScroll={(event) => {
              syncVisualScroll();
              onScroll?.(event);
            }}
            onKeyDown={(event) => {
              props.onKeyDown?.(event);
              requestAnimationFrame(syncVisualScroll);
            }}
            onKeyUp={(event) => {
              props.onKeyUp?.(event);
              requestAnimationFrame(syncVisualScroll);
            }}
            onClick={(event) => {
              props.onClick?.(event);
              requestAnimationFrame(syncVisualScroll);
            }}
            onFocus={(event) => {
              setFocusedModality(lastInteractionWasKeyboard ? "keyboard" : "pointer");
              props.onFocus?.(event);
              requestAnimationFrame(syncVisualScroll);
            }}
            onBlur={(event) => {
              setFocusedModality(null);
              props.onBlur?.(event);
            }}
          />
          </div>
          <span className="[grid-area:trailing] inline-flex min-w-0 items-center gap-2">
            {suffixIcon ? <span className="grid shrink-0 place-items-center text-[var(--text-secondary)] [&>svg]:size-[18px]" aria-hidden="true">{suffixIcon}</span> : null}
            {suffixControl ? <span className="inline-flex shrink-0 items-center">{suffixControl}</span> : null}
            {isPassword && showPasswordToggle && !disabled ? (
            <Button
              className="w-[30px] min-h-[30px] shrink-0 basis-[30px] p-0 [&_svg]:size-4"
              variant="text"
              tone="secondary"
              size="small"
              icon={passwordVisible ? <EyeOff /> : <Eye />}
              aria-label={passwordVisible ? hidePasswordLabel : showPasswordLabel}
              aria-pressed={passwordVisible}
              onClick={() => {
                setPasswordVisible((visible) => !visible);
                inputRef.current?.focus();
              }}
            />
            ) : null}
            {clearable && hasValue && !disabled ? (
            <Button
              className="w-[30px] min-h-[30px] shrink-0 basis-[30px] p-0 [&_svg]:size-4"
              variant="text"
              tone="secondary"
              size="small"
              icon={<X />}
              aria-label={clearLabel}
              onClick={clear}
            />
            ) : null}
          </span>
        </div>
        {expandedContent ? (
          <motion.div
            ref={expandedContainerRef}
            className="w-full shrink-0 overflow-hidden"
            style={{ height: expandedHeight }}
            aria-hidden={!expanded}
            inert={!expanded}
          >
            <div className="h-full min-h-0">{expandedContent}</div>
          </motion.div>
        ) : null}
        </div>
        {externalTrailing ? <div className={[
          "inline-flex min-w-0 items-center gap-1 overflow-hidden",
          controlSize === "small" && "h-10 min-h-10",
          controlSize === "medium" && "h-[46px] min-h-[46px]",
          controlSize === "large" && "h-[52px] min-h-[52px]",
          externalTrailingClassName,
        ].filter(Boolean).join(" ")}>{externalTrailing}</div> : null}
      </div>
      {error ? <p className="m-0 text-xs leading-[1.5] text-[var(--danger-surface-foreground)]" id={errorId}>{error}</p> : hint ? <p className="m-0 text-xs leading-[1.5] text-[var(--text-secondary)]" id={hintId}>{hint}</p> : null}
    </div>
  );
});
