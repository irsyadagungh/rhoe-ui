"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { Plus } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Avatar } from "../avatar/avatar";
import { RollingNumber } from "../rolling-number/rolling-number";
import { useMotionSnapshot } from "../lib/motion-tokens";
import "../foundation.css";

export type AvatarGroupMode = "morph" | "roster" | "none";
export type AvatarGroupSide = "left" | "right";
export type AvatarMemberStatus = "online" | "busy" | "away" | "offline";

export interface AvatarGroupMember {
  /** Optional stable identifier used to preserve spatial identity during morph transitions. */
  id?: string;
  /** Full name displayed in tooltips, roster rows, and initials fallback. */
  name: string;
  /** Optional role, team, or secondary metadata shown in the expanded list and nameplate. */
  role?: string;
  /** Optional avatar image URL. */
  src?: string;
  /** Optional presence status dot. */
  status?: AvatarMemberStatus;
}

export interface AvatarGroupProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Ordered list of people represented in the group. */
  items: readonly AvatarGroupMember[];
  /** Maximum avatars shown in the collapsed horizontal stack before overflowing into `+N`. Defaults to 4. */
  max?: number;
  /** Diameter in pixels for avatars in the collapsed stack. Defaults to 42. */
  size?: number;
  /**
   * Expansion behavior when interacted with:
   * - `"morph"`: hovering reveals a surface pill behind the stack; clicking keeps that surface filled and smoothly expands it downward into a scrollable member card as visible avatars glide into list rows.
   * - `"roster"`: the `+N` circle's background morphs smoothly downward into a scrollable member card beneath the avatars while `+` shifts to align and rotates into `×`.
   * - `"none"`: non-expanding stack with elastic hover parting and floating nameplate only.
   * Defaults to `"morph"`.
   */
  mode?: AvatarGroupMode;
  /** Horizontal anchor edge for the expanded card. Defaults to `"left"`. */
  side?: AvatarGroupSide;
  /** Heading displayed at the top of the expanded member card. Defaults to `"Members"`. */
  title?: string;
  /** Controlled open state for `"morph"` and `"roster"` modes. */
  open?: boolean;
  /** Initial uncontrolled open state. Defaults to false. */
  defaultOpen?: boolean;
  /** Called whenever the expanded state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Called when a member row is clicked inside the expanded card, or when an avatar is clicked in `"none"` mode. */
  onMemberSelect?: (member: AvatarGroupMember) => void;
  /** Accessible label for the group container. Defaults to `"Team members"`. */
  ariaLabel?: string;
}

const statusDotColor: Record<AvatarMemberStatus, string> = {
  online: "bg-[var(--success)]",
  busy: "bg-[var(--danger)]",
  away: "bg-[var(--warning)]",
  offline: "bg-[var(--text-secondary)] opacity-55",
};

const ROW_HEIGHT = 48;
const LIST_PADDING = 12;
const MAX_LIST_HEIGHT = 264;
const ROSTER_HEADER_HEIGHT = 44;

function getMemberKey(member: AvatarGroupMember, index: number): string {
  return member.id ?? `${member.name}-${index}`;
}

export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(function AvatarGroup(
  {
    items,
    max = 4,
    size = 42,
    mode = "morph",
    side = "left",
    title = "Members",
    open,
    defaultOpen = false,
    onOpenChange,
    onMemberSelect,
    ariaLabel = "Team members",
    className,
    ...props
  },
  ref,
) {
  const groupId = useId();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [groupHovered, setGroupHovered] = useState(false);
  const [activeRowKey, setActiveRowKey] = useState<string | null>(null);

  const isOpen = mode === "none" ? false : (open !== undefined ? open : internalOpen);

  const setOpen = useCallback(
    (next: boolean, restoreFocus = false) => {
      if (mode === "none") return;
      if (next && typeof document !== "undefined") {
        const active = document.activeElement as HTMLElement | null;
        if (active && rootRef.current?.contains(active)) {
          lastTriggerRef.current = active;
        }
      }
      if (open === undefined) setInternalOpen(next);
      onOpenChange?.(next);
      if (next) {
        setHoveredIndex(null);
      } else {
        setActiveRowKey(null);
        if (restoreFocus) {
          requestAnimationFrame(() => {
            if (lastTriggerRef.current && rootRef.current?.contains(lastTriggerRef.current)) {
              lastTriggerRef.current.focus();
            } else {
              rootRef.current?.querySelector<HTMLElement>("button")?.focus();
            }
          });
        }
      }
    },
    [mode, open, onOpenChange],
  );

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false, true);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, setOpen]);

  const safeMax = Math.max(1, Math.floor(max));
  const visible = items.slice(0, safeMax);
  const remaining = Math.max(0, items.length - visible.length);

  const overlapPx = Math.round(size * 0.28);
  const stepPx = size - overlapPx;
  const shiftLeftPx = mode === "morph" ? -Math.round(size * 0.08) : -Math.round(size * 0.14);
  const shiftRightPx = mode === "morph" ? Math.round(size * 0.14) : Math.round(size * 0.24);
  const morphPadding = 8;
  const rowAvatarSize = Math.min(34, size);

  const partingTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.snappy;
  const morphTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.morph;
  const smoothTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.smooth;
  const rowHighlightTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.snappy;
  const activeShellTransition = isOpen ? morphTransition : smoothTransition;

  // Deterministic dimensions so open AND close animate real geometry with zero snapping
  const collapsedSlotCount = visible.length + (remaining > 0 ? 1 : 0);
  const collapsedRowWidth =
    collapsedSlotCount > 0
      ? size + (collapsedSlotCount - 1) * stepPx
      : size;
  const plusSlotLeft = visible.length * stepPx;

  const listInnerHeight = Math.min(
    MAX_LIST_HEIGHT,
    Math.max(ROW_HEIGHT, items.length * ROW_HEIGHT) + LIST_PADDING,
  );

  // Mode: morph geometry
  const collapsedPillWidth = collapsedRowWidth + morphPadding * 2;
  const collapsedPillHeight = size + morphPadding * 2;
  const hoveredPillWidth =
    hoveredIndex !== null && !reduceMotion
      ? collapsedPillWidth + shiftRightPx
      : collapsedPillWidth;
  const morphCardWidth = Math.max(284, collapsedPillWidth);
  const morphCardHeight = collapsedPillHeight + 1 + listInnerHeight + 2;
  const morphSurfaceFilled = isOpen || groupHovered || hoveredIndex !== null;

  // Mode: roster geometry
  const rosterCardWidth = Math.max(collapsedRowWidth, 276);
  const rosterCardHeight = ROSTER_HEADER_HEIGHT + 1 + listInnerHeight + 2;
  const rosterCloseShiftX = Math.max(0, rosterCardWidth - collapsedRowWidth);
  const rosterCardLeft = side === "right" ? collapsedRowWidth - rosterCardWidth : 0;

  const setMergedRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const renderStatusDot = (status: AvatarMemberStatus | undefined, dotSize = 9) => {
    if (!status) return null;
    return (
      <span
        aria-hidden="true"
        className={[
          "pointer-events-none absolute right-0 bottom-0 rounded-full ring-2 ring-[var(--surface)]",
          statusDotColor[status],
        ].join(" ")}
        style={{ width: dotSize, height: dotSize }}
      />
    );
  };

  const renderMemberRows = (useSharedAvatars: boolean) => (
    <div
      role="region"
      aria-label={title}
      className="flex flex-col gap-0.5 overflow-y-auto overscroll-contain p-1.5"
      style={{ maxHeight: MAX_LIST_HEIGHT }}
      onPointerLeave={() => setActiveRowKey(null)}
    >
      {items.map((member, index) => {
        const key = getMemberKey(member, index);
        const isShared = useSharedAvatars && index < visible.length;
        const isRowActive = activeRowKey === key;

        const rowAvatar = (
          <span className="relative inline-flex shrink-0">
            <Avatar name={member.name} src={member.src} size={rowAvatarSize} />
            {renderStatusDot(member.status, 8)}
          </span>
        );

        return (
          <motion.button
            key={key}
            type="button"
            initial={
              reduceMotion || isShared
                ? false
                : { opacity: 0, y: 6 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    duration: motionTokens.duration.fast,
                    delay: isShared ? 0 : Math.min(0.16, (index - visible.length) * 0.02 + 0.06),
                    ease: motionTokens.ease.enter,
                  }
            }
            onPointerEnter={() => setActiveRowKey(key)}
            onFocus={() => setActiveRowKey(key)}
            onClick={() => {
              onMemberSelect?.(member);
              setOpen(false);
            }}
            style={{ minHeight: ROW_HEIGHT - 2 }}
            className="relative flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-item)] px-2 py-1.5 text-left text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:-outline-offset-2"
          >
            {isRowActive ? (
              <motion.span
                layoutId={`${groupId}-row-hl`}
                aria-hidden="true"
                transition={rowHighlightTransition}
                className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[var(--surface-muted)]"
              />
            ) : null}

            {isShared ? (
              <motion.span
                layoutId={`${groupId}-avatar-${key}`}
                layout="position"
                transition={morphTransition}
                className="relative z-10 inline-flex shrink-0"
              >
                {rowAvatar}
              </motion.span>
            ) : (
              <span className="relative z-10 inline-flex shrink-0">{rowAvatar}</span>
            )}

            <motion.span
              initial={reduceMotion ? false : { opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      duration: motionTokens.duration.fast,
                      delay: isShared ? 0.07 : Math.min(0.18, (index - visible.length) * 0.02 + 0.08),
                      ease: motionTokens.ease.enter,
                    }
              }
              className="relative z-10 min-w-0 flex-1"
            >
              <span className="block truncate [font-size:calc(0.84375rem*var(--font-scale))] [font-weight:var(--font-weight-medium)] leading-snug text-[var(--text)]">
                {member.name}
                {member.status ? <span className="sr-only">, {member.status}</span> : null}
              </span>
              {member.role ? (
                <span className="block truncate [font-size:calc(0.71875rem*var(--font-scale))] leading-snug text-[var(--text-secondary)]">
                  {member.role}
                </span>
              ) : null}
            </motion.span>
          </motion.button>
        );
      })}
    </div>
  );

  const renderHorizontalAvatars = (interactiveMorphClick: boolean) =>
    visible.map((member, index) => {
      const key = getMemberKey(member, index);
      const isHovered = hoveredIndex === index;
      const offsetX =
        hoveredIndex === null
          ? 0
          : index < hoveredIndex
            ? shiftLeftPx
            : index > hoveredIndex
              ? shiftRightPx
              : 0;

      const avatarContent = (
        <span className="relative inline-flex rounded-full ring-2 ring-[var(--surface)]">
          <Avatar name={member.name} src={member.src} size={size} />
          {renderStatusDot(member.status)}
        </span>
      );

      return (
        <motion.div
          key={key}
          layout={!reduceMotion ? "position" : false}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.72 }}
          animate={{
            opacity: 1,
            scale: isHovered && !reduceMotion ? 1.06 : 1,
            x: reduceMotion ? 0 : offsetX,
            y: isHovered && !reduceMotion ? -3 : 0,
          }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
          transition={partingTransition}
          style={{
            marginLeft: index === 0 ? 0 : -overlapPx,
            zIndex: isHovered ? visible.length + 4 : visible.length - index,
          }}
          className="relative inline-flex shrink-0"
          onPointerEnter={() => setHoveredIndex(index)}
          onPointerLeave={() => setHoveredIndex((cur) => (cur === index ? null : cur))}
        >
          <AnimatePresence>
            {isHovered && !isOpen ? (
              <motion.div
                layoutId={reduceMotion ? undefined : `${groupId}-nameplate`}
                initial={reduceMotion ? false : { opacity: 0, y: 4, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 2, scale: 0.95 }}
                transition={partingTransition}
                className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-center shadow-[var(--shadow-floating)]"
              >
                <span className="block text-xs [font-weight:var(--font-weight-semibold)] leading-tight text-[var(--text)]">
                  {member.name}
                </span>
                {member.role ? (
                  <span className="block [font-size:calc(0.65625rem*var(--font-scale))] leading-tight text-[var(--text-secondary)]">
                    {member.role}
                  </span>
                ) : null}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <button
            type="button"
            aria-label={
              interactiveMorphClick
                ? `${member.name} — open ${title.toLowerCase()} list`
                : member.name
            }
            onFocus={() => setHoveredIndex(index)}
            onBlur={() => setHoveredIndex((cur) => (cur === index ? null : cur))}
            onClick={() => {
              if (interactiveMorphClick) {
                setOpen(true);
              } else {
                onMemberSelect?.(member);
              }
            }}
            className="inline-flex cursor-pointer rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2"
          >
            {mode === "morph" ? (
              <motion.span
                layoutId={`${groupId}-avatar-${key}`}
                layout="position"
                transition={activeShellTransition}
                className="inline-flex"
              >
                {avatarContent}
              </motion.span>
            ) : (
              avatarContent
            )}
          </button>
        </motion.div>
      );
    });

  // In morph mode, calculate the exact left position for the persistent +N / × circle
  const morphActionClosedLeft = morphPadding + plusSlotLeft;
  const morphActionOpenLeft = morphCardWidth - 34 - 12;

  return (
    <LayoutGroup id={groupId}>
      <div
        ref={setMergedRef}
        role="group"
        aria-label={ariaLabel}
        className={[
          "relative inline-flex items-center font-[inherit]",
          isOpen ? "z-50" : "z-0",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        style={{
          minHeight: mode === "morph" ? collapsedPillHeight : size,
          minWidth: mode === "morph" ? collapsedPillWidth : undefined,
          ...props.style,
        }}
        {...props}
      >
        {/* MODE: MORPH — single persistent shell animating real width, height, and borderRadius smoothly both ways */}
        {mode === "morph" ? (
          <>
            <div
              aria-hidden="true"
              style={{ width: collapsedPillWidth, height: collapsedPillHeight }}
            />
            <motion.div
              id={panelId}
              onPointerEnter={() => setGroupHovered(true)}
              onPointerLeave={() => {
                setGroupHovered(false);
                setHoveredIndex(null);
              }}
              initial={false}
              animate={{
                width: isOpen ? morphCardWidth : hoveredPillWidth,
                height: isOpen ? morphCardHeight : collapsedPillHeight,
                borderRadius: isOpen ? 20 : collapsedPillHeight / 2,
              }}
              transition={activeShellTransition}
              className={[
                "absolute top-0 z-50 border transition-[background-color,border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
                side === "right" ? "right-0" : "left-0",
                isOpen
                  ? "overflow-hidden border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-floating)]"
                  : morphSurfaceFilled
                    ? "overflow-visible border-[color-mix(in_srgb,var(--border)_85%,transparent)] bg-[var(--surface)] shadow-[var(--shadow-control)]"
                    : "overflow-visible border-transparent bg-transparent shadow-none",
              ].join(" ")}
            >
              {/* Top header bar — exact same height as collapsed pill */}
              <div
                className="relative flex w-full items-center"
                style={{ height: collapsedPillHeight }}
              >
                {/* Collapsed horizontal avatars */}
                {!isOpen ? (
                  <div
                    className="flex items-center"
                    style={{ paddingLeft: morphPadding, paddingRight: morphPadding }}
                  >
                    <AnimatePresence initial={false}>
                      {renderHorizontalAvatars(true)}
                    </AnimatePresence>
                  </div>
                ) : (
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            duration: motionTokens.duration.fast,
                            delay: 0.06,
                            ease: motionTokens.ease.enter,
                          }
                    }
                    className="flex items-center gap-2 pl-3.5 pr-12"
                  >
                    <span className="[font-size:calc(0.84375rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] tracking-[-0.01em] text-[var(--text)]">
                      {title}
                    </span>
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--surface-muted)] px-1.5 [font-size:calc(0.6875rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] tabular-nums text-[var(--text-secondary)]">
                      <RollingNumber aria-live="off" value={items.length} />
                    </span>
                  </motion.div>
                )}

                {/* Single persistent +N ↔ × morphing circle button */}
                {remaining > 0 || isOpen ? (
                  <motion.button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    aria-label={
                      isOpen
                        ? `Close ${title.toLowerCase()} list`
                        : `Show all ${items.length} ${title.toLowerCase()}`
                    }
                    initial={false}
                    animate={{
                      left: isOpen ? morphActionOpenLeft : morphActionClosedLeft,
                      top: isOpen ? (collapsedPillHeight - 34) / 2 : morphPadding,
                      width: isOpen ? 34 : size,
                      height: isOpen ? 34 : size,
                      x:
                        !isOpen && hoveredIndex !== null && !reduceMotion
                          ? shiftRightPx
                          : 0,
                      opacity: remaining > 0 || isOpen ? 1 : 0,
                    }}
                    transition={activeShellTransition}
                    onClick={() => setOpen(!isOpen)}
                    style={{
                      fontSize: Math.max(11, Math.round(size * 0.28)),
                    }}
                    className={[
                      "absolute z-10 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--surface-muted)] [font-weight:var(--font-weight-bold)] tabular-nums text-[var(--text)] transition-colors duration-[var(--duration-fast)] hover:bg-[color-mix(in_srgb,var(--text)_12%,var(--surface-muted))] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
                      isOpen ? "ring-0" : "ring-2 ring-[var(--surface)]",
                    ].join(" ")}
                  >
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={activeShellTransition}
                      className="inline-flex items-center justify-center"
                    >
                      <Plus
                        className={isOpen ? "size-4" : "size-3.5"}
                        strokeWidth={2.3}
                        aria-hidden="true"
                      />
                    </motion.span>
                    <AnimatePresence initial={false}>
                      {!isOpen && remaining > 0 ? (
                        <motion.span
                          key="morph-count"
                          initial={reduceMotion ? false : { opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, width: 0 }}
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { duration: motionTokens.duration.fast, ease: motionTokens.ease.enter }
                          }
                          className="inline-flex overflow-hidden"
                        >
                          <RollingNumber aria-live="off" value={remaining} />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </motion.button>
                ) : null}
              </div>

              {/* Expanded scrollable member list — no height:0 wrapper so shared avatars get exact Frame 1 targets */}
              {isOpen ? (
                <div className="border-t border-[color-mix(in_srgb,var(--border)_65%,transparent)]">
                  {renderMemberRows(true)}
                </div>
              ) : null}
            </motion.div>
          </>
        ) : (
          /* MODE: ROSTER or NONE — horizontal avatars stay on top */
          <div
            className="relative inline-flex items-center"
            style={{ width: collapsedRowWidth, height: size }}
          >
            <AnimatePresence initial={false}>
              {renderHorizontalAvatars(false)}
            </AnimatePresence>

            {remaining > 0 ? (
              mode === "roster" ? (
                <>
                  {/* Single persistent background layer that morphs smoothly from the +N circle into the list card below */}
                  <motion.div
                    id={panelId}
                    initial={false}
                    animate={{
                      left: isOpen ? rosterCardLeft : plusSlotLeft,
                      top: isOpen ? size + 10 : 0,
                      width: isOpen ? rosterCardWidth : size,
                      height: isOpen ? rosterCardHeight : size,
                      borderRadius: isOpen ? 20 : size / 2,
                      x: !isOpen && hoveredIndex !== null && !reduceMotion ? shiftRightPx : 0,
                    }}
                    transition={activeShellTransition}
                    className={[
                      "absolute overflow-hidden border transition-[background-color,border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
                      isOpen
                        ? "z-40 border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-floating)] pointer-events-auto"
                        : "z-0 border-transparent bg-[var(--surface-muted)] ring-2 ring-[var(--surface)] pointer-events-none",
                    ].join(" ")}
                  >
                    <AnimatePresence>
                      {isOpen ? (
                        <motion.div
                          key="roster-content"
                          initial={reduceMotion ? false : { opacity: 0 }}
                          animate={{
                            opacity: 1,
                            transition: reduceMotion
                              ? { duration: 0 }
                              : {
                                  duration: motionTokens.duration.fast,
                                  delay: 0.07,
                                  ease: motionTokens.ease.enter,
                                },
                          }}
                          exit={
                            reduceMotion
                              ? { opacity: 0 }
                              : {
                                  opacity: 0,
                                  transition: { duration: motionTokens.duration.instant },
                                }
                          }
                          style={{ width: rosterCardWidth }}
                        >
                          <div
                            className="flex items-center justify-between gap-2 border-b border-[color-mix(in_srgb,var(--border)_65%,transparent)] px-3.5"
                            style={{ height: ROSTER_HEADER_HEIGHT }}
                          >
                            <span className="[font-size:calc(0.8125rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] tracking-[-0.01em] text-[var(--text)]">
                              {title}
                            </span>
                            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--surface-muted)] px-1.5 [font-size:calc(0.6875rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] tabular-nums text-[var(--text-secondary)]">
                              <RollingNumber aria-live="off" value={items.length} />
                            </span>
                          </div>
                          {renderMemberRows(false)}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </motion.div>

                  {/* Top-row +N button that shifts right to align with the card and rotates 45° into × */}
                  <motion.button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    aria-label={
                      isOpen
                        ? `Close ${title.toLowerCase()} list`
                        : `Show all ${items.length} ${title.toLowerCase()}`
                    }
                    initial={false}
                    animate={{
                      left: isOpen
                        ? side === "left"
                          ? plusSlotLeft + rosterCloseShiftX
                          : plusSlotLeft
                        : plusSlotLeft,
                      x: !isOpen && hoveredIndex !== null && !reduceMotion ? shiftRightPx : 0,
                    }}
                    transition={activeShellTransition}
                    onClick={() => setOpen(!isOpen)}
                    style={{
                      top: 0,
                      width: size,
                      height: size,
                      fontSize: Math.max(11, Math.round(size * 0.28)),
                    }}
                    className={[
                      "absolute inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full [font-weight:var(--font-weight-bold)] tabular-nums text-[var(--text)] transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2",
                      isOpen
                        ? "z-50 border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-control)] hover:bg-[var(--surface-muted)]"
                        : "z-0 bg-transparent hover:bg-[color-mix(in_srgb,var(--text)_8%,transparent)]",
                    ].join(" ")}
                  >
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={activeShellTransition}
                      className="inline-flex items-center justify-center"
                    >
                      <Plus
                        className={isOpen ? "size-4" : "size-3.5"}
                        strokeWidth={2.3}
                        aria-hidden="true"
                      />
                    </motion.span>
                    <AnimatePresence initial={false}>
                      {!isOpen ? (
                        <motion.span
                          key="roster-count"
                          initial={reduceMotion ? false : { opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, width: 0 }}
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { duration: motionTokens.duration.fast, ease: motionTokens.ease.enter }
                          }
                          className="inline-flex overflow-hidden"
                        >
                          <RollingNumber aria-live="off" value={remaining} />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </motion.button>
                </>
              ) : (
                <motion.span
                  aria-label={`${remaining} more ${title.toLowerCase()}`}
                  animate={{
                    x: hoveredIndex !== null && !reduceMotion ? shiftRightPx : 0,
                  }}
                  transition={partingTransition}
                  style={{
                    width: size,
                    height: size,
                    marginLeft: visible.length > 0 ? -overlapPx : 0,
                    fontSize: Math.max(11, Math.round(size * 0.28)),
                  }}
                  className="relative z-0 inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] [font-weight:var(--font-weight-bold)] tabular-nums text-[var(--text)] ring-2 ring-[var(--surface)]"
                >
                  <span aria-hidden="true">+</span>
                  <RollingNumber aria-live="off" aria-hidden="true" value={remaining} />
                </motion.span>
              )
            ) : null}
          </div>
        )}
      </div>
    </LayoutGroup>
  );
});
