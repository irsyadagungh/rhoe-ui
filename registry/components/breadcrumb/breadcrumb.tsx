"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { TextReveal } from "../text-reveal/text-reveal";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type BreadcrumbSeparator = "chevron" | "slash" | "dot";
export type BreadcrumbSize = "small" | "medium";

export interface BreadcrumbItem {
  /** Optional stable identifier. */
  id?: string;
  /** Visible crumb label. */
  label: ReactNode;
  /** Destination URL. Omit for the current page or button-driven crumbs. */
  href?: string;
  /** Optional click handler for client-side routing or interactive navigation. */
  onClick?: () => void;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Disables interaction on this item. */
  disabled?: boolean;
}

export interface BreadcrumbProps extends Omit<ComponentPropsWithoutRef<"nav">, "children"> {
  /** Ordered list of hierarchy items from root to current page. */
  items: readonly BreadcrumbItem[];
  /** Separator style or custom ReactNode rendered between items. Defaults to "chevron". */
  separator?: BreadcrumbSeparator | ReactNode;
  /** Maximum visible items before collapsing middle ancestors into a menu. */
  maxItems?: number;
  /** Typography and padding scale. Defaults to "medium". */
  size?: BreadcrumbSize;
  /** Enables TextReveal (`by="word"`) on initial mount (including the first/home item). Newly appended items always reveal automatically. Defaults to false. */
  reveal?: boolean;
  /** Accessible landmark label. Defaults to "Breadcrumb". */
  ariaLabel?: string;
}

function getCrumbKey(item: BreadcrumbItem, index: number): string {
  if (item.id) return item.id;
  if (typeof item.label === "string") return `${index}-${item.label}`;
  return `crumb-${index}`;
}

function renderSeparator(separator: BreadcrumbSeparator | ReactNode) {
  if (separator === "chevron") {
    return <ChevronRight className="size-3.5 text-[var(--text-secondary)] opacity-65" />;
  }
  if (separator === "slash") {
    return (
      <span className="px-0.5 text-xs [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)] opacity-55">
        /
      </span>
    );
  }
  if (separator === "dot") {
    return (
      <span className="inline-block size-1 rounded-full bg-[var(--text-secondary)] opacity-50" />
    );
  }
  return separator;
}

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  {
    items,
    separator = "chevron",
    maxItems,
    size = "medium",
    reveal = false,
    ariaLabel = "Breadcrumb",
    className,
    ...props
  },
  ref,
) {
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLLIElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const currentKeys = items.map((item, index) => getCrumbKey(item, index));
  const currentSignature = currentKeys.join("\0");

  const [history, setHistory] = useState<{
    signature: string;
    enteredKeys: ReadonlySet<string>;
    seenKeys: ReadonlySet<string>;
  }>(() => ({
    signature: currentSignature,
    enteredKeys: reveal ? new Set(currentKeys) : new Set(),
    seenKeys: new Set(currentKeys),
  }));

  if (history.signature !== currentSignature) {
    const newlyAdded = new Set<string>();
    for (const key of currentKeys) {
      if (!history.seenKeys.has(key)) {
        newlyAdded.add(key);
      }
    }
    setHistory({
      signature: currentSignature,
      enteredKeys: newlyAdded,
      seenKeys: new Set(currentKeys),
    });
  }

  useEffect(() => {
    if (!menuOpen) return;

    const raf = requestAnimationFrame(() => {
      const firstItem = menuRef.current?.querySelector<HTMLElement>(
        '[role="menuitem"]:not([disabled])',
      );
      firstItem?.focus();
    });

    const handlePointerDown = (event: MouseEvent) => {
      if (!menuContainerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([disabled])',
      ) ?? [],
    );
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(currentIndex + 1 + items.length) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setMenuOpen(false);
    }
  };

  const shouldCollapse =
    typeof maxItems === "number" && maxItems >= 3 && items.length > maxItems;

  const indexedItems = items.map((item, index) => ({
    item,
    key: currentKeys[index],
  }));

  const leadingEntries = shouldCollapse ? indexedItems.slice(0, 1) : indexedItems;
  const collapsedEntries = shouldCollapse
    ? indexedItems.slice(1, indexedItems.length - (maxItems - 2))
    : [];
  const trailingEntries = shouldCollapse
    ? indexedItems.slice(indexedItems.length - (maxItems - 2))
    : [];

  const textSizeClass = size === "small" ? "text-xs" : "[font-size:calc(0.84375rem*var(--font-scale))]";
  const itemPaddingClass = size === "small" ? "px-1.5 py-0.5" : "px-2 py-1";
  const itemTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.smooth;

  const renderLabel = (label: ReactNode, shouldReveal: boolean) =>
    shouldReveal && !reduceMotion && typeof label === "string" ? (
      <TextReveal by="word" className="truncate">
        {label}
      </TextReveal>
    ) : (
      <span className="truncate">{label}</span>
    );

  const renderCrumb = (item: BreadcrumbItem, isCurrent: boolean, shouldReveal: boolean) => {
    const iconSlot = item.icon ? (
      <span
        aria-hidden="true"
        className="inline-flex shrink-0 items-center justify-center [&_svg]:size-3.5"
      >
        {item.icon}
      </span>
    ) : null;

    if (isCurrent) {
      return (
        <span
          aria-current="page"
          className={[
            "inline-flex items-center gap-1.5 rounded-[var(--radius-subtle)] [font-weight:var(--font-weight-semibold)] text-[var(--text)]",
            textSizeClass,
            itemPaddingClass,
          ].join(" ")}
        >
          {iconSlot}
          {renderLabel(item.label, shouldReveal)}
        </span>
      );
    }

    const interactiveClass = [
      "inline-flex items-center gap-1.5 rounded-[var(--radius-subtle)] [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)] no-underline transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
      item.disabled ? "pointer-events-none opacity-45" : "cursor-pointer",
      textSizeClass,
      itemPaddingClass,
    ].join(" ");

    if (item.href && !item.disabled) {
      return (
        <a
          href={item.href}
          onClick={
            item.onClick
              ? (event) => {
                  event.preventDefault();
                  item.onClick?.();
                }
              : undefined
          }
          className={interactiveClass}
        >
          {iconSlot}
          {renderLabel(item.label, shouldReveal)}
        </a>
      );
    }

    if (item.onClick && !item.disabled) {
      return (
        <button type="button" onClick={item.onClick} className={interactiveClass}>
          {iconSlot}
          {renderLabel(item.label, shouldReveal)}
        </button>
      );
    }

    return (
      <span
        className={[
          "inline-flex items-center gap-1.5 [font-weight:var(--font-weight-medium)] text-[var(--text-secondary)]",
          item.disabled ? "opacity-45" : "",
          textSizeClass,
          itemPaddingClass,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {iconSlot}
        {renderLabel(item.label, shouldReveal)}
      </span>
    );
  };

  return (
    <nav
      ref={ref}
      aria-label={ariaLabel}
      className={["font-[inherit]", className].filter(Boolean).join(" ")}
      {...props}
    >
      <ol className="m-0 flex flex-wrap items-center gap-1 p-0 list-none">
        <AnimatePresence initial={false}>
          {leadingEntries.map(({ item, key }, index) => {
            const isLast = !shouldCollapse && index === leadingEntries.length - 1;
            const shouldReveal = history.enteredKeys.has(key);
            return (
              <motion.li
                key={key}
                initial={
                  reduceMotion || !shouldReveal
                    ? false
                    : { opacity: 0, x: -4 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: -6, width: 0, overflow: "hidden" }
                }
                transition={itemTransition}
                className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap"
              >
                {index > 0 ? (
                  <span aria-hidden="true" className="inline-flex select-none items-center">
                    {renderSeparator(separator)}
                  </span>
                ) : null}
                {renderCrumb(item, isLast, shouldReveal)}
              </motion.li>
            );
          })}
        </AnimatePresence>

        {shouldCollapse ? (
          <li ref={menuContainerRef} className="relative inline-flex items-center gap-1">
            <span aria-hidden="true" className="inline-flex select-none items-center">
              {renderSeparator(separator)}
            </span>
            <button
              ref={triggerRef}
              type="button"
              aria-label="Show collapsed breadcrumb items"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" && !menuOpen) {
                  event.preventDefault();
                  setMenuOpen(true);
                }
              }}
              className={[
                "inline-flex items-center justify-center rounded-[var(--radius-subtle)] text-[var(--text-secondary)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
                size === "small" ? "size-6" : "size-7",
              ].join(" ")}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>

            <AnimatePresence>
              {menuOpen ? (
                <motion.div
                  ref={menuRef}
                  id={menuId}
                  role="menu"
                  onKeyDown={handleMenuKeyDown}
                  initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.96 }}
                  transition={reduceMotion ? { duration: 0 } : motionTokens.spring.taut}
                  className="absolute left-0 top-full z-30 mt-1.5 min-w-[180px] origin-top-left rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-floating)]"
                >
                  {collapsedEntries.map(({ item: collapsed, key }) => {
                    const handleActivate = () => {
                      setMenuOpen(false);
                      collapsed.onClick?.();
                    };

                    const menuItemClass =
                      "flex w-full items-center gap-2 rounded-[var(--radius-compact)] px-2.5 py-1.5 text-left [font-size:calc(0.8125rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] text-[var(--text)] no-underline transition-colors duration-[var(--duration-fast)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:-outline-offset-2 disabled:pointer-events-none disabled:opacity-45";

                    if (collapsed.href && !collapsed.disabled) {
                      return (
                        <a
                          key={key}
                          role="menuitem"
                          href={collapsed.href}
                          onClick={
                            collapsed.onClick
                              ? (event) => {
                                  event.preventDefault();
                                  handleActivate();
                                }
                              : () => setMenuOpen(false)
                          }
                          className={menuItemClass}
                        >
                          {collapsed.icon ? (
                            <span aria-hidden="true" className="text-[var(--text-secondary)] [&_svg]:size-3.5">
                              {collapsed.icon}
                            </span>
                          ) : null}
                          <span className="truncate">{collapsed.label}</span>
                        </a>
                      );
                    }

                    return (
                      <button
                        key={key}
                        role="menuitem"
                        type="button"
                        disabled={collapsed.disabled}
                        onClick={handleActivate}
                        className={menuItemClass}
                      >
                        {collapsed.icon ? (
                          <span aria-hidden="true" className="text-[var(--text-secondary)] [&_svg]:size-3.5">
                            {collapsed.icon}
                          </span>
                        ) : null}
                        <span className="truncate">{collapsed.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </li>
        ) : null}

        <AnimatePresence initial={false}>
          {trailingEntries.map(({ item, key }, index) => {
            const isLast = index === trailingEntries.length - 1;
            const shouldReveal = history.enteredKeys.has(key);
            return (
              <motion.li
                key={key}
                initial={
                  reduceMotion || !shouldReveal
                    ? false
                    : { opacity: 0, x: -4 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: -6, width: 0, overflow: "hidden" }
                }
                transition={itemTransition}
                className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap"
              >
                <span aria-hidden="true" className="inline-flex select-none items-center">
                  {renderSeparator(separator)}
                </span>
                {renderCrumb(item, isLast, shouldReveal)}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </nav>
  );
});
