"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button, type ButtonSize } from "../button/button";
import { useMotionSnapshot } from "../lib/motion-tokens";
import { TextReveal } from "../text-reveal/text-reveal";
import "../foundation.css";

export type TagInputVariant = "filled" | "bordered";
export type TagInputSize = ButtonSize;
export type TagInputPlacement = "bottom" | "top";
export type TagInputLayout = "wrap" | "scroll";

interface CharacterItem {
  id: number;
  value: string;
  isNew: boolean;
  delay: number;
}

export interface TagInputProps {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (tags: string[]) => void;
  placeholder?: string;
  label?: ReactNode;
  hint?: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  variant?: TagInputVariant;
  size?: TagInputSize;
  tagPlacement?: TagInputPlacement;
  tagLayout?: TagInputLayout;
  maxTags?: number;
  allowDuplicates?: boolean;
  delimiters?: readonly string[];
  validateTag?: (tag: string) => boolean;
  commitOnBlur?: boolean;
  clearable?: boolean;
  clearLabel?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  prefixIcon?: ReactNode;
  leadingIcon?: ReactNode;
  name?: string;
  ariaLabel?: string;
  className?: string;
}

const DEFAULT_DELIMITERS = ["Enter", ",", "Tab"] as const;

export function TagInput({
  value,
  defaultValue = [],
  onValueChange,
  placeholder = "Type and press Enter...",
  label,
  hint,
  description,
  error,
  variant = "filled",
  size = "medium",
  tagPlacement = "bottom",
  tagLayout = "wrap",
  maxTags,
  allowDuplicates = false,
  delimiters = DEFAULT_DELIMITERS,
  validateTag,
  commitOnBlur = true,
  clearable = false,
  clearLabel = "Clear all tags",
  disabled = false,
  readOnly = false,
  required = false,
  prefixIcon,
  leadingIcon,
  name,
  ariaLabel,
  className,
}: TagInputProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const inputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const tagListRef = useRef<HTMLDivElement>(null);

  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const [internalTags, setInternalTags] = useState<string[]>(() => [
    ...defaultValue,
  ]);
  const [draft, setDraft] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [feedbackKey, setFeedbackKey] = useState(0);

  const [characterState, setCharacterState] = useState<{
    value: string;
    items: CharacterItem[];
    nextId: number;
  }>(() => ({
    value: "",
    items: [],
    nextId: 0,
  }));

  if (characterState.value !== draft) {
    const previousItems = characterState.items;
    const previousCharacters = previousItems.map((item) => item.value);
    const nextCharacters = Array.from(draft);
    const sequenceLengths = Array.from(
      { length: previousCharacters.length + 1 },
      () => Array<number>(nextCharacters.length + 1).fill(0),
    );

    for (
      let previousIndex = previousCharacters.length - 1;
      previousIndex >= 0;
      previousIndex -= 1
    ) {
      for (
        let nextIndex = nextCharacters.length - 1;
        nextIndex >= 0;
        nextIndex -= 1
      ) {
        sequenceLengths[previousIndex][nextIndex] =
          previousCharacters[previousIndex] === nextCharacters[nextIndex]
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

    setCharacterState({ value: draft, items, nextId });
  }

  const settleCharacter = (characterId: number) => {
    setCharacterState((currentState) => {
      const item = currentState.items.find(
        (character) => character.id === characterId,
      );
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

  const tags = useMemo(
    () => (value ? [...value] : internalTags),
    [internalTags, value],
  );
  const atLimit = maxTags !== undefined && tags.length >= maxTags;
  const resolvedHelper = hint ?? description;
  const resolvedIcon = prefixIcon ?? leadingIcon;

  const syncVisualScroll = () => {
    if (overlayRef.current && inputRef.current) {
      overlayRef.current.scrollLeft = inputRef.current.scrollLeft;
    }
  };

  useLayoutEffect(() => {
    syncVisualScroll();
  }, [draft]);

  const prevCountRef = useRef(tags.length);
  useEffect(() => {
    if (
      tagLayout === "scroll" &&
      tags.length > prevCountRef.current &&
      tagListRef.current
    ) {
      tagListRef.current.scrollTo({
        left: tagListRef.current.scrollWidth,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
    prevCountRef.current = tags.length;
  }, [reduceMotion, tagLayout, tags.length]);

  const updateTags = (next: string[]) => {
    if (value === undefined) setInternalTags(next);
    onValueChange?.(next);
  };

  const triggerRejectedFeedback = () => {
    setFeedbackKey((prev) => prev + 1);
  };

  const addTokens = (rawTokens: string[]) => {
    if (disabled || readOnly) return;
    const next = [...tags];
    let changed = false;
    let rejected = false;

    for (const raw of rawTokens) {
      const cleaned = raw.trim();
      if (!cleaned) continue;
      if (maxTags !== undefined && next.length >= maxTags) {
        rejected = true;
        break;
      }
      if (
        !allowDuplicates &&
        next.some(
          (existing) => existing.toLowerCase() === cleaned.toLowerCase(),
        )
      ) {
        rejected = true;
        continue;
      }
      next.push(cleaned);
      changed = true;
    }

    if (changed) {
      updateTags(next);
      setDraft("");
      setHighlightedIndex(null);
    } else if (rejected) {
      triggerRejectedFeedback();
    }
  };

  const removeAt = (index: number) => {
    if (disabled || readOnly) return;
    const next = tags.filter((_, idx) => idx !== index);
    updateTags(next);
    setHighlightedIndex(null);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;

    if (delimiters.includes(event.key)) {
      if (event.key === "Tab" && !draft.trim()) {
        setHighlightedIndex(null);
        return;
      }
      if (draft.trim()) {
        event.preventDefault();
        addTokens([draft]);
      } else if (event.key === ",") {
        event.preventDefault();
      }
      return;
    }

    if (event.key === "Backspace" && draft.length === 0 && tags.length > 0) {
      event.preventDefault();
      if (highlightedIndex !== null) {
        removeAt(highlightedIndex);
      } else {
        setHighlightedIndex(tags.length - 1);
      }
      return;
    }

    if (event.key === "Delete" && highlightedIndex !== null) {
      event.preventDefault();
      removeAt(highlightedIndex);
      return;
    }

    if (event.key === "ArrowLeft" && draft.length === 0 && tags.length > 0) {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        prev === null ? tags.length - 1 : Math.max(0, prev - 1),
      );
      return;
    }

    if (event.key === "ArrowRight" && highlightedIndex !== null) {
      event.preventDefault();
      if (highlightedIndex >= tags.length - 1) {
        setHighlightedIndex(null);
      } else {
        setHighlightedIndex(highlightedIndex + 1);
      }
      return;
    }

    if (event.key === "Escape" && highlightedIndex !== null) {
      // Consume the event so a parent overlay does not close while a chip is highlighted.
      event.preventDefault();
      setHighlightedIndex(null);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;
    const text = event.clipboardData.getData("text");
    if (!text) return;
    if (/[,;\n\r\t]/.test(text)) {
      event.preventDefault();
      const parts = text.split(/[,;\n\r\t]+/);
      addTokens(parts);
    }
  };

  const sizeClass = {
    small: "min-h-10 px-3 [font-size:calc(0.8125rem*var(--font-scale))]",
    medium: "min-h-[46px] px-3.5 [font-size:calc(0.875rem*var(--font-scale))]",
    large: "min-h-[52px] px-4 [font-size:calc(0.9375rem*var(--font-scale))]",
  }[size];

  const appearanceClass = error
    ? "border-[var(--danger-surface-foreground)] bg-[color-mix(in_srgb,var(--danger-surface)_36%,var(--surface))] focus-within:border-[var(--danger-surface-foreground)]"
    : variant === "filled"
      ? "border-transparent bg-[var(--surface-muted)] focus-within:border-[var(--focus)]"
      : "border-[var(--border)] bg-[color-mix(in_srgb,var(--surface-muted)_58%,var(--surface))] focus-within:border-[var(--focus)]";

  const chipDefaultClass =
    variant === "filled"
      ? "bg-[var(--surface-muted)] text-[var(--text)] ring-1 ring-inset ring-[color-mix(in_srgb,var(--border)_60%,transparent)]"
      : "bg-[var(--surface-muted)] text-[var(--text)]";

  const chipTransition = reduceMotion
    ? { duration: 0 }
    : motionTokens.spring.snappy;

  const describedBy =
    [error ? errorId : resolvedHelper ? hintId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  const hasDraft = draft.length > 0;
  const hasAnimatingCharacters = characterState.items.some((item) => item.isNew);
  const displayCharacter = (character: string) =>
    character === " " ? "\u00a0" : character;

  const tagStrip = (
    <AnimatePresence initial={false}>
      {tags.length > 0 ? (
        <motion.div
          key="tag-strip"
          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
          transition={
            reduceMotion ? { duration: 0 } : motionTokens.spring.smooth
          }
          className="overflow-hidden"
        >
          <div
            ref={tagListRef}
            role="list"
            aria-label={typeof label === "string" ? `${label} tags` : "Selected tags"}
            className={[
              "flex items-center gap-1.5 py-0.5",
              tagLayout === "scroll"
                ? "flex-nowrap overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                : "flex-wrap",
            ].join(" ")}
          >
            <AnimatePresence initial={false}>
              {tags.map((tag, index) => {
                const isInvalid = validateTag ? !validateTag(tag) : false;
                const isHighlighted = highlightedIndex === index;

                return (
                  <motion.span
                    key={allowDuplicates ? `${tag}-${index}` : tag}
                    role="listitem"
                    layout={!reduceMotion && tagLayout === "wrap"}
                    initial={
                      reduceMotion
                        ? false
                        : {
                            opacity: 0,
                            scale: 0.88,
                            filter: `blur(${motionTokens.blur.subtle}px)`,
                          }
                    }
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.88,
                            filter: `blur(${motionTokens.blur.subtle}px)`,
                          }
                    }
                    transition={chipTransition}
                    className={[
                      "inline-flex max-w-full shrink-0 items-center gap-1 rounded-full py-0.5 leading-none [font-weight:var(--font-weight-semibold)] transition-colors duration-[var(--duration-fast)]",
                      size === "small"
                        ? "h-6 pr-1 pl-2.5 [font-size:calc(0.6875rem*var(--font-scale))]"
                        : "h-7 pr-1.5 pl-3 text-xs",
                      isInvalid
                        ? "bg-[var(--danger-surface)] text-[var(--danger-surface-foreground)] ring-1 ring-[color-mix(in_srgb,var(--danger)_30%,transparent)]"
                        : isHighlighted
                          ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                          : chipDefaultClass,
                    ].join(" ")}
                  >
                    <span className="max-w-48 overflow-hidden text-ellipsis whitespace-nowrap">
                      <TextReveal key={tag} by="word">
                        {tag}
                      </TextReveal>
                    </span>
                    {!readOnly && !disabled ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label={`Remove ${tag}`}
                        onClick={() => removeAt(index)}
                        className={[
                          "grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-[var(--focus)]",
                          isHighlighted
                            ? "text-[var(--primary-foreground)]/80 hover:bg-[var(--primary-foreground)]/15 hover:text-[var(--primary-foreground)]"
                            : isInvalid
                              ? "text-[var(--danger-surface-foreground)]/75 hover:bg-[color-mix(in_srgb,var(--danger)_14%,transparent)]"
                              : "text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--text)_10%,transparent)] hover:text-[var(--text)]",
                        ].join(" ")}
                      >
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    ) : null}
                  </motion.span>
                );
              })}
            </AnimatePresence>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return (
    <div
      className={["grid w-full gap-2", className].filter(Boolean).join(" ")}
    >
      {label ? (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={inputId}
            className="[font-size:calc(0.8125rem*var(--font-scale))] leading-[1.4] [font-weight:var(--font-weight-semibold)] text-[var(--text)]"
          >
            {label}
            {required ? <span aria-hidden="true"> *</span> : null}
          </label>
          {maxTags !== undefined ? (
            <span className="text-xs tabular-nums text-[var(--text-secondary)]">
              {tags.length}/{maxTags}
            </span>
          ) : null}
        </div>
      ) : null}

      {name
        ? tags.map((tag, idx) => (
            <input
              key={`${tag}-${idx}`}
              type="hidden"
              name={name}
              value={tag}
            />
          ))
        : null}

      {tagPlacement === "top" ? tagStrip : null}

      <div
        onClick={() => {
          if (!disabled) inputRef.current?.focus();
        }}
        className={[
          "grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'prefix_input_trailing'] items-center gap-2 overflow-hidden rounded-[var(--radius-control)] border text-[var(--text)] transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-standard)] motion-reduce:duration-[0.01ms]",
          sizeClass,
          appearanceClass,
          disabled ? "cursor-not-allowed opacity-[0.52]" : "cursor-text",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {resolvedIcon ? (
          <span
            aria-hidden="true"
            className="[grid-area:prefix] grid shrink-0 place-items-center text-[var(--text-secondary)] [&>svg]:size-[18px]"
          >
            {resolvedIcon}
          </span>
        ) : null}

        <div className="relative [grid-area:input] flex h-full min-w-0 items-center overflow-hidden">
          <div
            ref={overlayRef}
            key={feedbackKey}
            aria-hidden="true"
            className={[
              "pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-nowrap leading-[1.5] tracking-[-0.01em] text-[var(--text)] [font-feature-settings:'kern'_0,'liga'_0,'clig'_0] [font-kerning:none] [font-variant-ligatures:none] select-none",
              feedbackKey > 0 &&
                "animate-[rhoe-input-value-error-feedback_var(--duration-standard)_var(--ease-enter)] motion-reduce:animate-[rhoe-input-value-error-feedback-reduced_var(--duration-fast)_var(--ease-standard)]",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span data-input-value>
              {hasAnimatingCharacters
                ? characterState.items.map((item) => (
                    <span
                      key={item.id}
                      onAnimationEnd={() => settleCharacter(item.id)}
                      style={{
                        animationDelay: item.delay
                          ? `${item.delay}ms`
                          : undefined,
                      }}
                      className={
                        item.isNew
                          ? "inline-block animate-[rhoe-input-character-reveal_var(--duration-reveal)_var(--ease-enter)_both] will-change-[transform,opacity] motion-reduce:inline motion-reduce:animate-none motion-reduce:transform-none"
                          : undefined
                      }
                    >
                      {displayCharacter(item.value)}
                    </span>
                  ))
                : characterState.items
                    .map((item) => displayCharacter(item.value))
                    .join("")}
            </span>
          </div>

          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={draft}
            disabled={disabled}
            readOnly={readOnly || atLimit}
            required={required && tags.length === 0}
            aria-label={!label ? (ariaLabel ?? placeholder) : undefined}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            placeholder={
              atLimit ? "Tag limit reached" : placeholder
            }
            style={
              hasDraft
                ? {
                    color: "transparent",
                    WebkitTextFillColor: "transparent",
                  }
                : undefined
            }
            onChange={(event) => {
              setDraft(event.currentTarget.value);
              if (highlightedIndex !== null) setHighlightedIndex(null);
              requestAnimationFrame(syncVisualScroll);
            }}
            onScroll={syncVisualScroll}
            onBlur={() => {
              setHighlightedIndex(null);
              if (commitOnBlur && draft.trim()) {
                addTokens([draft]);
              }
            }}
            onKeyDown={(event) => {
              handleKeyDown(event);
              requestAnimationFrame(syncVisualScroll);
            }}
            onKeyUp={() => requestAnimationFrame(syncVisualScroll)}
            onClick={() => requestAnimationFrame(syncVisualScroll)}
            onPaste={handlePaste}
            className={[
              "relative z-[1] h-full w-full min-w-0 appearance-none border-0 bg-transparent p-0 leading-[1.5] tracking-[-0.01em] text-[var(--text)] caret-[var(--focus)] outline-none placeholder:text-[var(--text-secondary)] placeholder:opacity-100 [font-feature-settings:'kern'_0,'liga'_0,'clig'_0] [font-kerning:none] [font-variant-ligatures:none] disabled:cursor-not-allowed",
              hasDraft &&
                "!text-transparent ![-webkit-text-fill-color:transparent] ![text-shadow:none]",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        </div>

        <span className="[grid-area:trailing] inline-flex min-w-0 items-center gap-1">
          {clearable &&
          (tags.length > 0 || hasDraft) &&
          !disabled &&
          !readOnly ? (
            <Button
              className="min-h-[30px] w-[30px] shrink-0 basis-[30px] p-0 [&_svg]:size-4"
              variant="text"
              tone="secondary"
              size="small"
              icon={<X />}
              aria-label={clearLabel}
              onClick={(event) => {
                event.stopPropagation();
                updateTags([]);
                setDraft("");
                setHighlightedIndex(null);
                inputRef.current?.focus();
              }}
            />
          ) : null}
        </span>
      </div>

      {tagPlacement === "bottom" ? tagStrip : null}

      {error ? (
        <p
          id={errorId}
          className="m-0 text-xs leading-[1.5] text-[var(--danger-surface-foreground)]"
        >
          {error}
        </p>
      ) : resolvedHelper ? (
        <p
          id={hintId}
          className="m-0 text-xs leading-[1.5] text-[var(--text-secondary)]"
        >
          {resolvedHelper}
        </p>
      ) : null}
    </div>
  );
}