"use client";

import {
  forwardRef,
  useId,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
  type FormEvent,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type PaginationVariant = "filled" | "bordered" | "ghost";
export type PaginationMode = "full" | "compact" | "jump";
export type PaginationSize = "small" | "medium";

export interface PaginationProps extends Omit<ComponentPropsWithoutRef<"nav">, "children"> {
  /** Total number of pages (minimum 1). */
  totalPages: number;
  /** Controlled 1-indexed active page. */
  page?: number;
  /** Initial uncontrolled 1-indexed page. Defaults to 1. */
  defaultPage?: number;
  /** Called whenever the active page changes. */
  onPageChange?: (page: number) => void;
  /** Number of sibling pages displayed on each side of the current page. Defaults to 1. */
  siblingCount?: number;
  /** Number of boundary pages always shown at the start and end. Defaults to 1. */
  boundaryCount?: number;
  /** Surface styling for pagination controls. Defaults to "bordered". */
  variant?: PaginationVariant;
  /** Visual layout mode: numbered pages ("full"), compact counter ("compact"), or minimal `< [4] / 12 >` jump input ("jump"). Defaults to "full". */
  mode?: PaginationMode;
  /** Control dimensions. Defaults to "medium". */
  size?: PaginationSize;
  /** Shows jump-to-first and jump-to-last buttons. Defaults to false. */
  showEdges?: boolean;
  /** Shows Previous / Next text labels beside the arrow icons. Defaults to false. */
  showLabels?: boolean;
  /** Shorthand for `mode="compact"`. Defaults to false. */
  compact?: boolean;
  /** Appends an extra jump-to-page input alongside `mode="full"`. Defaults to false. */
  showJumpToPage?: boolean;
  /** Optional label shown before the appended jump-to-page input when `showJumpToPage` is true. Defaults to "Go to". */
  jumpLabel?: string;
  /** Disables all pagination controls. Defaults to false. */
  disabled?: boolean;
  /** Accessible landmark label. Defaults to "Pagination". */
  ariaLabel?: string;
}

type PaginationToken = number | "ellipsis-start" | "ellipsis-end";

function buildPaginationRange(
  totalPages: number,
  currentPage: number,
  siblingCount: number,
  boundaryCount: number,
): PaginationToken[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const totalSlots = boundaryCount * 2 + siblingCount * 2 + 3;

  if (safeTotal <= totalSlots) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const startPages = Array.from({ length: Math.min(boundaryCount, safeTotal) }, (_, i) => i + 1);
  const endPages = Array.from(
    { length: Math.min(boundaryCount, safeTotal) },
    (_, i) => safeTotal - Math.min(boundaryCount, safeTotal) + 1 + i,
  );

  const siblingsStart = Math.max(
    Math.min(
      currentPage - siblingCount,
      safeTotal - boundaryCount - siblingCount * 2 - 1,
    ),
    boundaryCount + 2,
  );

  const siblingsEnd = Math.min(
    Math.max(currentPage + siblingCount, boundaryCount + siblingCount * 2 + 2),
    endPages.length > 0 ? endPages[0] - 2 : safeTotal - 1,
  );

  const tokens: PaginationToken[] = [...startPages];

  if (siblingsStart > boundaryCount + 2) {
    tokens.push("ellipsis-start");
  } else if (boundaryCount + 1 < safeTotal - boundaryCount) {
    tokens.push(boundaryCount + 1);
  }

  for (let p = siblingsStart; p <= siblingsEnd; p += 1) {
    tokens.push(p);
  }

  if (siblingsEnd < safeTotal - boundaryCount - 1) {
    tokens.push("ellipsis-end");
  } else if (safeTotal - boundaryCount > boundaryCount) {
    tokens.push(safeTotal - boundaryCount);
  }

  tokens.push(...endPages);
  return tokens;
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    totalPages,
    page,
    defaultPage = 1,
    onPageChange,
    siblingCount = 1,
    boundaryCount = 1,
    variant = "bordered",
    mode,
    size = "medium",
    showEdges = false,
    showLabels = false,
    compact = false,
    showJumpToPage,
    jumpLabel = "Go to",
    disabled = false,
    ariaLabel = "Pagination",
    className,
    ...props
  },
  ref,
) {
  const pillId = useId();
  const jumpInputId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const safeTotal = Math.max(1, Math.floor(totalPages));
  const [internalPage, setInternalPage] = useState(() =>
    Math.min(safeTotal, Math.max(1, Math.floor(defaultPage))),
  );
  const [jumpDraft, setJumpDraft] = useState<string | null>(null);
  const [hasNavigated, setHasNavigated] = useState(false);

  const activePage = Math.min(
    safeTotal,
    Math.max(1, Math.floor(page !== undefined ? page : internalPage)),
  );

  const resolvedMode: PaginationMode = mode ?? (compact ? "compact" : "full");
  const isCompact = resolvedMode === "compact";
  const isJumpMode = resolvedMode === "jump";
  const showTrailingJump = Boolean(showJumpToPage) && !isJumpMode;

  const selectPage = (next: number) => {
    if (disabled) return;
    const clamped = Math.min(safeTotal, Math.max(1, next));
    setJumpDraft(null);
    if (clamped === activePage) return;
    setHasNavigated(true);
    if (page === undefined) setInternalPage(clamped);
    onPageChange?.(clamped);
  };

  const commitJump = (raw: string | null) => {
    if (raw === null) return;
    const trimmed = raw.trim();
    setJumpDraft(null);
    if (!trimmed) return;
    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isNaN(parsed)) return;
    selectPage(parsed);
  };

  const handleJumpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    commitJump(jumpDraft);
  };

  const tokens = useMemo(
    () => buildPaginationRange(safeTotal, activePage, siblingCount, boundaryCount),
    [safeTotal, activePage, siblingCount, boundaryCount],
  );

  const sizeClass =
    size === "small"
      ? "h-8 min-w-8 text-xs rounded-[var(--radius-compact)]"
      : "h-9 min-w-9 [font-size:calc(0.84375rem*var(--font-scale))] rounded-[var(--radius-compact)]";

  const surfaceIdleClass =
    variant === "filled"
      ? "bg-[var(--surface-muted)] text-[var(--text)] hover:bg-[color-mix(in_srgb,var(--text)_10%,var(--surface-muted))]"
      : variant === "ghost"
        ? "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]";

  const jumpInputSurfaceClass =
    variant === "filled"
      ? "border border-transparent bg-[var(--surface-muted)] hover:bg-[color-mix(in_srgb,var(--text)_8%,var(--surface-muted))] focus:border-[var(--focus)] focus:bg-[var(--surface)]"
      : variant === "ghost"
        ? "border border-transparent bg-transparent hover:bg-[var(--surface-muted)] focus:border-[var(--focus)] focus:bg-[var(--surface)]"
        : "border border-[var(--border)] bg-[var(--surface)] hover:border-[color-mix(in_srgb,var(--text)_28%,var(--border))] focus:border-[var(--focus)]";

  const navBtnClass = [
    "inline-flex items-center justify-center gap-1 [font-weight:var(--font-weight-medium)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-40",
    sizeClass,
    surfaceIdleClass,
    showLabels ? "px-2.5" : "px-2",
  ].join(" ");

  const pillTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.snappy;

  return (
    <nav
      ref={ref}
      aria-label={ariaLabel}
      className={["inline-flex flex-wrap items-center justify-center gap-3 font-[inherit]", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {hasNavigated ? `Page ${activePage} of ${safeTotal}` : ""}
      </span>
      <ul className="m-0 flex flex-wrap items-center gap-1.5 p-0 list-none">
        {showEdges ? (
          <li>
            <button
              type="button"
              aria-label="First page"
              disabled={disabled || activePage <= 1}
              onClick={() => selectPage(1)}
              className={navBtnClass}
            >
              <ChevronsLeft className="size-4" aria-hidden="true" />
            </button>
          </li>
        ) : null}

        <li>
          <button
            type="button"
            aria-label="Previous page"
            disabled={disabled || activePage <= 1}
            onClick={() => selectPage(activePage - 1)}
            className={navBtnClass}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            {showLabels ? <span>Previous</span> : null}
          </button>
        </li>

        {isJumpMode ? (
          <li>
            <form
              onSubmit={handleJumpSubmit}
              className="inline-flex items-center gap-1.5 px-1"
            >
              <input
                id={jumpInputId}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                disabled={disabled}
                aria-label={`Jump to page (1 to ${safeTotal})`}
                value={jumpDraft ?? String(activePage)}
                onFocus={(event) => {
                  setJumpDraft(String(activePage));
                  event.currentTarget.select();
                }}
                onChange={(event) => {
                  const digitsOnly = event.target.value.replace(/[^0-9]/g, "");
                  setJumpDraft(digitsOnly);
                }}
                onBlur={() => commitJump(jumpDraft)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setJumpDraft(null);
                    event.currentTarget.blur();
                  }
                }}
                className={[
                  "w-11 rounded-[var(--radius-compact)] px-1.5 text-center [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text)] outline-none transition-colors duration-[var(--duration-fast)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--focus)_20%,transparent)] disabled:pointer-events-none disabled:opacity-40",
                  jumpInputSurfaceClass,
                  size === "small" ? "h-8 text-xs" : "h-9 [font-size:calc(0.84375rem*var(--font-scale))]",
                ].join(" ")}
              />
              <span
                className={[
                  "select-none [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text-secondary)]",
                  size === "small" ? "text-xs" : "[font-size:calc(0.84375rem*var(--font-scale))]",
                ].join(" ")}
              >
                / {safeTotal}
              </span>
            </form>
          </li>
        ) : isCompact ? (
          <li className="px-2.5 [font-size:calc(0.8125rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text-secondary)]">
            Page <span className="text-[var(--text)]">{activePage}</span> of{" "}
            <span className="text-[var(--text)]">{safeTotal}</span>
          </li>
        ) : (
          tokens.map((token) => {
            if (token === "ellipsis-start" || token === "ellipsis-end") {
              return (
                <li
                  key={token}
                  aria-hidden="true"
                  className={[
                    "inline-flex select-none items-center justify-center text-[var(--text-secondary)]",
                    size === "small" ? "size-8" : "size-9",
                  ].join(" ")}
                >
                  <MoreHorizontal className="size-4 opacity-70" />
                </li>
              );
            }

            const isCurrent = token === activePage;
            return (
              <li key={token}>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Page ${token}`}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => selectPage(token)}
                  className={[
                    "relative inline-flex items-center justify-center px-2.5 [font-weight:var(--font-weight-medium)] tabular-nums transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-40",
                    sizeClass,
                    isCurrent
                      ? "border border-transparent text-[var(--primary-foreground)]"
                      : surfaceIdleClass,
                  ].join(" ")}
                >
                  {isCurrent ? (
                    <motion.span
                      layoutId={`rhoe-pagination-pill-${pillId}`}
                      aria-hidden="true"
                      transition={pillTransition}
                      className="absolute inset-0 rounded-[inherit] bg-[var(--primary)] shadow-[var(--shadow-control)]"
                    />
                  ) : null}
                  <span className="relative z-10">{token}</span>
                </button>
              </li>
            );
          })
        )}

        <li>
          <button
            type="button"
            aria-label="Next page"
            disabled={disabled || activePage >= safeTotal}
            onClick={() => selectPage(activePage + 1)}
            className={navBtnClass}
          >
            {showLabels ? <span>Next</span> : null}
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </li>

        {showEdges ? (
          <li>
            <button
              type="button"
              aria-label="Last page"
              disabled={disabled || activePage >= safeTotal}
              onClick={() => selectPage(safeTotal)}
              className={navBtnClass}
            >
              <ChevronsRight className="size-4" aria-hidden="true" />
            </button>
          </li>
        ) : null}
      </ul>

      {showTrailingJump ? (
        <form
          onSubmit={handleJumpSubmit}
          className="inline-flex items-center gap-2 border-l border-[var(--border)] pl-3"
        >
          <label
            htmlFor={jumpInputId}
            className={[
              "select-none [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]",
              size === "small" ? "text-xs" : "[font-size:calc(0.8125rem*var(--font-scale))]",
            ].join(" ")}
          >
            {jumpLabel}
          </label>
          <input
            id={jumpInputId}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            disabled={disabled}
            aria-label={`Jump to page (1 to ${safeTotal})`}
            value={jumpDraft ?? String(activePage)}
            onFocus={(event) => {
              setJumpDraft(String(activePage));
              event.currentTarget.select();
            }}
            onChange={(event) => {
              const digitsOnly = event.target.value.replace(/[^0-9]/g, "");
              setJumpDraft(digitsOnly);
            }}
            onBlur={() => commitJump(jumpDraft)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setJumpDraft(null);
                event.currentTarget.blur();
              }
            }}
            className={[
              "w-12 rounded-[var(--radius-compact)] px-2 text-center [font-weight:var(--font-weight-medium)] tabular-nums text-[var(--text)] outline-none transition-colors duration-[var(--duration-fast)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--focus)_20%,transparent)] disabled:pointer-events-none disabled:opacity-40",
              jumpInputSurfaceClass,
              size === "small" ? "h-8 text-xs" : "h-9 [font-size:calc(0.84375rem*var(--font-scale))]",
            ].join(" ")}
          />
          <span
            className={[
              "select-none tabular-nums text-[var(--text-secondary)]",
              size === "small" ? "text-xs" : "[font-size:calc(0.8125rem*var(--font-scale))]",
            ].join(" ")}
          >
            / {safeTotal}
          </span>
        </form>
      ) : null}
    </nav>
  );
});
