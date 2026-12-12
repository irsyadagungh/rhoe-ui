"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { CornerDownLeft, Search, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import { useScrollLock } from "../lib/scroll-lock";
import "../foundation.css";

export interface CommandPaletteItem {
  /** Unique command identifier. */
  id: string;
  /** Primary display label. */
  label: string;
  /** Optional short secondary description. */
  description?: string;
  /** Optional section heading used to group commands. */
  group?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Optional keyboard shortcut keycaps (e.g. ["⌘", "S"] or ["G", "D"]). */
  shortcut?: readonly string[];
  /** Additional search terms matched alongside label, description, and group. */
  keywords?: readonly string[];
  /** Prevents selecting or highlighting this command. */
  disabled?: boolean;
  /** Called when this specific command is executed. */
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  /** Searchable list of commands and navigation destinations. */
  items: readonly CommandPaletteItem[];
  /** Controlled open state. */
  open?: boolean;
  /** Initial uncontrolled open state. Defaults to false. */
  defaultOpen?: boolean;
  /** Called whenever open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Global selection callback called whenever any command is chosen. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Search input placeholder. */
  placeholder?: string;
  /** Message shown when no items match the current query. */
  emptyMessage?: ReactNode;
  /** Registers the global ⌘K / Ctrl+K shortcut to toggle the palette. Defaults to true. */
  shortcut?: boolean;
  /** Closes the palette automatically after executing an item. Defaults to true. */
  closeOnSelect?: boolean;
  /** Optional custom footer content; defaults to keyboard navigation hints. */
  footer?: ReactNode;
  /** Accessible dialog label. Defaults to "Command palette". */
  ariaLabel?: string;
  /** Additional class names on the palette dialog surface. */
  className?: string;
}

function matchesQuery(item: CommandPaletteItem, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  const haystack = [
    item.label,
    item.description ?? "",
    item.group ?? "",
    ...(item.keywords ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return normalizedQuery
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

export function CommandPalette({
  items,
  open,
  defaultOpen = false,
  onOpenChange,
  onSelect,
  placeholder = "Search commands, pages, or actions…",
  emptyMessage = "No matching commands found.",
  shortcut = true,
  closeOnSelect = true,
  footer,
  ariaLabel = "Command palette",
  className,
}: CommandPaletteProps) {
  const listboxId = useId();
  const highlightId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const isOpen = open !== undefined ? open : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (open === undefined) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange],
  );

  useScrollLock(isOpen);

  // Global Cmd+K / Ctrl+K toggle
  useEffect(() => {
    if (!shortcut) return;

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!isOpen);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [shortcut, isOpen, setOpen]);

  // Always allow Escape to close an open dialog and trap Tab focus inside the modal
  useEffect(() => {
    if (!isOpen) return;

    const handleModalKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setQuery("");
        setActiveIndex(0);
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const dialogEl = dialogRef.current;
      if (!dialogEl) return;

      const focusables = Array.from(
        dialogEl.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !dialogEl.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !dialogEl.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleModalKeyDown);
    return () => window.removeEventListener("keydown", handleModalKeyDown);
  }, [isOpen, setOpen]);

  // Focus input when opening, restore previous focus when closing
  useEffect(() => {
    if (isOpen) {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
      const raf = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }

    if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === "function") {
      lastFocusedRef.current.focus();
      lastFocusedRef.current = null;
    }
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((item) => matchesQuery(item, normalized));
  }, [items, query]);

  const groupedEntries = useMemo(() => {
    const groups = new Map<string, Array<{ item: CommandPaletteItem; flatIndex: number }>>();
    filteredItems.forEach((item, flatIndex) => {
      const groupName = item.group ?? "";
      const bucket = groups.get(groupName);
      if (bucket) {
        bucket.push({ item, flatIndex });
      } else {
        groups.set(groupName, [{ item, flatIndex }]);
      }
    });
    return Array.from(groups.entries());
  }, [filteredItems]);

  const safeActiveIndex = useMemo(() => {
    if (filteredItems.length === 0) return -1;
    if (
      activeIndex >= 0 &&
      activeIndex < filteredItems.length &&
      !filteredItems[activeIndex].disabled
    ) {
      return activeIndex;
    }
    return filteredItems.findIndex((item) => !item.disabled);
  }, [filteredItems, activeIndex]);

  // Keep active row scrolled into view
  useEffect(() => {
    if (!isOpen || safeActiveIndex < 0) return;
    const container = listRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(
      `[data-command-index="${safeActiveIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [isOpen, safeActiveIndex]);

  const executeItem = useCallback(
    (item: CommandPaletteItem) => {
      if (item.disabled) return;
      item.onSelect?.();
      onSelect?.(item);
      if (closeOnSelect) {
        setQuery("");
        setActiveIndex(0);
        setOpen(false);
      }
    },
    [onSelect, closeOnSelect, setOpen],
  );

  const moveSelection = (direction: 1 | -1) => {
    if (filteredItems.length === 0) return;
    const total = filteredItems.length;
    let cursor = safeActiveIndex;
    for (let step = 0; step < total; step += 1) {
      cursor = (cursor + direction + total) % total;
      if (!filteredItems[cursor].disabled) {
        setActiveIndex(cursor);
        return;
      }
    }
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSelection(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSelection(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      const firstEnabled = filteredItems.findIndex((item) => !item.disabled);
      if (firstEnabled >= 0) setActiveIndex(firstEnabled);
    } else if (event.key === "End") {
      event.preventDefault();
      for (let i = filteredItems.length - 1; i >= 0; i -= 1) {
        if (!filteredItems[i].disabled) {
          setActiveIndex(i);
          break;
        }
      }
    } else if (event.key === "Enter") {
      const selected = filteredItems[safeActiveIndex];
      if (selected && !selected.disabled) {
        event.preventDefault();
        executeItem(selected);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      setQuery("");
      setActiveIndex(0);
      setOpen(false);
    }
  };

  const handleClose = () => {
    setQuery("");
    setActiveIndex(0);
    setOpen(false);
  };

  if (typeof document === "undefined") return null;

  const activeOptionId =
    safeActiveIndex >= 0 && filteredItems[safeActiveIndex]
      ? `${listboxId}-opt-${filteredItems[safeActiveIndex].id}`
      : undefined;

  const overlayTransition = reduceMotion
    ? { duration: 0 }
    : { duration: motionTokens.duration.fast, ease: motionTokens.ease.overlay };
  const panelTransition = reduceMotion
    ? { duration: 0 }
    : motionTokens.spring.snappy;

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh] sm:pt-[15vh]">
          {/* Backdrop */}
          <motion.div
            aria-hidden="true"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={overlayTransition}
            onClick={handleClose}
            className="fixed inset-0 bg-[var(--backdrop)] backdrop-blur-[2px]"
          />

          {/* Dialog panel */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={reduceMotion ? false : { opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            transition={panelTransition}
            className={[
              "relative z-10 flex w-full max-w-[560px] flex-col overflow-hidden rounded-[var(--radius-overlay)] border border-[var(--border)] bg-[var(--surface-elevated)] font-[inherit] text-[var(--text)] shadow-[var(--shadow-floating)]",
              className,
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
              <Search
                aria-hidden="true"
                className="size-[18px] shrink-0 text-[var(--text-secondary)]"
              />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-label={ariaLabel}
                aria-expanded="true"
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                aria-autocomplete="list"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder={placeholder}
                className="min-w-0 flex-1 border-0 bg-transparent [font-size:calc(0.90625rem*var(--font-scale))] text-[var(--text)] outline-none placeholder:text-[var(--text-secondary)]"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-subtle)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
              <kbd className="hidden shrink-0 rounded-[var(--radius-subtle)] border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono [font-size:calc(0.65625rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)] sm:inline-block">
                ESC
              </kbd>
            </div>

            {/* Results List */}
            <div
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              className="max-h-[min(360px,50vh)] overflow-y-auto p-2"
            >
              {filteredItems.length === 0 ? (
                <div className="px-4 py-10 text-center [font-size:calc(0.84375rem*var(--font-scale))] text-[var(--text-secondary)]">
                  {emptyMessage}
                </div>
              ) : (
                groupedEntries.map(([groupName, entries]) => (
                  <div key={groupName || "__ungrouped"} className="mb-1.5 last:mb-0">
                    {groupName ? (
                      <div className="px-2.5 pb-1 pt-2 [font-size:calc(0.6875rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                        {groupName}
                      </div>
                    ) : null}

                    <div className="flex flex-col gap-0.5">
                      {entries.map(({ item, flatIndex }) => {
                        const isActive = flatIndex === safeActiveIndex;
                        return (
                          <button
                            key={item.id}
                            id={`${listboxId}-opt-${item.id}`}
                            type="button"
                            role="option"
                            tabIndex={-1}
                            aria-selected={isActive}
                            aria-disabled={item.disabled || undefined}
                            disabled={item.disabled}
                            data-command-index={flatIndex}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() => {
                              if (!item.disabled) setActiveIndex(flatIndex);
                            }}
                            onClick={() => executeItem(item)}
                            className={[
                              "relative flex w-full items-center gap-3 rounded-[var(--radius-item)] px-2.5 py-2 text-left transition-colors duration-[var(--duration-instant)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45",
                              isActive ? "text-[var(--text)]" : "text-[var(--text)]",
                            ].join(" ")}
                          >
                            {isActive ? (
                              <motion.span
                                layoutId={`rhoe-cmd-active-${highlightId}`}
                                aria-hidden="true"
                                transition={
                                  reduceMotion ? { duration: 0 } : motionTokens.spring.taut
                                }
                                className="absolute inset-0 rounded-[inherit] bg-[var(--surface-muted)]"
                              />
                            ) : null}

                            {item.icon ? (
                              <span
                                aria-hidden="true"
                                className={[
                                  "relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-subtle)] [&_svg]:size-4",
                                  isActive
                                    ? "bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-control)]"
                                    : "text-[var(--text-secondary)]",
                                ].join(" ")}
                              >
                                {item.icon}
                              </span>
                            ) : null}

                            <span className="relative z-10 min-w-0 flex-1">
                              <span className="block truncate [font-size:calc(0.84375rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] leading-snug">
                                {item.label}
                              </span>
                              {item.description ? (
                                <span className="block truncate text-xs text-[var(--text-secondary)]">
                                  {item.description}
                                </span>
                              ) : null}
                            </span>

                            {item.shortcut && item.shortcut.length > 0 ? (
                              <span
                                aria-hidden="true"
                                className="relative z-10 flex shrink-0 items-center gap-1"
                              >
                                {item.shortcut.map((keycap, idx) => (
                                  <kbd
                                    key={`${item.id}-k-${idx}`}
                                    className="inline-flex min-w-5 items-center justify-center rounded-[var(--radius-subtle)] border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono [font-size:calc(0.65625rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]"
                                  >
                                    {keycap}
                                  </kbd>
                                ))}
                              </span>
                            ) : isActive ? (
                              <CornerDownLeft
                                aria-hidden="true"
                                className="relative z-10 size-3.5 shrink-0 text-[var(--text-secondary)]"
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[color-mix(in_srgb,var(--surface-muted)_45%,var(--surface))] px-4 py-2 [font-size:calc(0.71875rem*var(--font-scale))] text-[var(--text-secondary)]">
              {footer ?? (
                <>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1 font-mono [font-size:calc(0.625rem*var(--font-scale))]">
                        ↑↓
                      </kbd>
                      Navigate
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1 font-mono [font-size:calc(0.625rem*var(--font-scale))]">
                        ↵
                      </kbd>
                      Select
                    </span>
                  </div>
                  <span aria-live="polite" aria-atomic="true" className="tabular-nums">
                    {filteredItems.length} {filteredItems.length === 1 ? "result" : "results"}
                  </span>
                </>
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
