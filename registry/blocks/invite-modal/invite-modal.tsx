"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  Globe,
  Link2,
  Loader2,
  Lock,
  Mail,
  Plus,
  Send,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  AnimatedList,
  AnimatedListItem,
} from "../../components/animated-list/animated-list";
import { Avatar } from "../../components/avatar/avatar";
import { Badge } from "../../components/badge/badge";
import { Button } from "../../components/button/button";
import {
  DropdownMenu,
  type DropdownMenuItem,
} from "../../components/dropdown-menu/dropdown-menu";
import {
  useMotionSnapshot,
  type MotionTokens,
} from "../../components/lib/motion-tokens";
import { useScrollLock } from "../../components/lib/scroll-lock";
import { Modal } from "../../components/modal/modal";
import { RollingNumber } from "../../components/rolling-number/rolling-number";
import { Select } from "../../components/select/select";
import { TagInput } from "../../components/tag-input/tag-input";
import "../../components/foundation.css";

export type InviteModalTriggerVariant = "avatar-group" | "button";
export type InviteMemberStatus = "active" | "pending";
export type InvitePresenceStatus = "online" | "busy" | "away" | "offline";
export type InviteLinkAccess = "restricted" | "view" | "edit";

export interface InviteRoleOption {
  value: string;
  label: string;
  description?: string;
}

export interface InviteMember {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  status?: InviteMemberStatus;
  presence?: InvitePresenceStatus;
  isOwner?: boolean;
}

export interface InviteModalProps {
  /** Controlled list of workspace/document members. */
  members?: readonly InviteMember[];
  /** Initial uncontrolled list of members. */
  defaultMembers?: readonly InviteMember[];
  /** Called when members are added, updated, or removed. */
  onMembersChange?: (members: InviteMember[]) => void;

  /** Built-in trigger style: `"avatar-group"` morphs the pill into the modal while flying avatars into user rows; `"button"` morphs a Button trigger via Modal. */
  triggerVariant?: InviteModalTriggerVariant;
  /** Optional custom trigger node (or `null` to omit any inline trigger in controlled mode). */
  trigger?: ReactNode | null;
  /** Label for the button trigger when `triggerVariant="button"`. */
  triggerLabel?: string;
  /** Maximum overlapping avatars shown before the `+N` indicator. Defaults to 4. */
  maxVisibleAvatars?: number;
  /** Diameter in pixels for avatars in the trigger stack. Defaults to 40. */
  avatarSize?: number;

  /** Heading displayed at the top of the modal. */
  title?: ReactNode;
  /** Supporting subtitle beneath the modal title. */
  description?: ReactNode;
  /** Target width for the modal panel in pixels. Defaults to 540. */
  width?: number;

  /** Controlled open state. */
  open?: boolean;
  /** Initial uncontrolled open state. */
  defaultOpen?: boolean;
  /** Called whenever open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Called when the modal closes. */
  onClose?: () => void;

  /** Available permission roles for invites and member dropdowns. */
  roles?: readonly InviteRoleOption[];
  /** Default selected role in the invite composer. */
  defaultInviteRole?: string;
  /** Placeholder for the multi-email input. */
  emailPlaceholder?: string;
  /** Label on the invite submit button. */
  inviteLabel?: string;
  /** Async or sync handler invoked when sending invites. */
  onInvite?: (emails: string[], role: string) => void | Promise<void>;

  /** Called when a member's permission changes. */
  onMemberRoleChange?: (memberId: string, role: string) => void;
  /** Called when a member is removed from access. */
  onMemberRemove?: (memberId: string) => void;

  /** Shareable link shown in the footer. */
  inviteLink?: string;
  /** Controlled link access setting. */
  linkAccess?: InviteLinkAccess;
  /** Initial uncontrolled link access setting. */
  defaultLinkAccess?: InviteLinkAccess;
  /** Called when link access changes. */
  onLinkAccessChange?: (access: InviteLinkAccess) => void;
  /** Called after copying the invite link. */
  onCopyLink?: (link: string) => void;
  /** Shows or hides the shareable invite link footer. Defaults to true. */
  showInviteLink?: boolean;

  className?: string;
}

const DEFAULT_ROLES: readonly InviteRoleOption[] = [
  { value: "view", label: "View only", description: "Can view and comment" },
  { value: "edit", label: "Can edit", description: "Can edit and invite" },
  { value: "admin", label: "Admin", description: "Full workspace access" },
];

const LINK_ACCESS_OPTIONS: readonly {
  value: InviteLinkAccess;
  shortLabel: string;
  label: string;
}[] = [
    { value: "restricted", shortLabel: "Restricted", label: "Only invited people" },
    { value: "view", shortLabel: "Anyone · View", label: "Anyone with link can view" },
    { value: "edit", shortLabel: "Anyone · Edit", label: "Anyone with link can edit" },
  ];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OVERLAY_RADIUS = 24;

const presenceDotColor: Record<InvitePresenceStatus, string> = {
  online: "bg-[var(--success)]",
  busy: "bg-[var(--danger)]",
  away: "bg-[var(--warning)]",
  offline: "bg-[var(--text-secondary)] opacity-55",
};

interface MorphRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const subscribeToPortal = () => () => undefined;

function getFocusableElements(container: HTMLElement | null) {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(
    (element) =>
      !element.closest("[inert]") &&
      element.tabIndex >= 0 &&
      element.getClientRects().length > 0,
  );
}

function deriveNameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "Guest";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getLinkAccessIcon(access: InviteLinkAccess) {
  if (access === "restricted") return <Lock />;
  return <Globe />;
}

function PresenceDot({
  presence,
  size = 9,
}: {
  presence?: InvitePresenceStatus;
  size?: number;
}) {
  if (!presence) return null;
  return (
    <span
      aria-hidden="true"
      className={[
        "pointer-events-none absolute right-0 bottom-0 rounded-full ring-2 ring-[var(--surface)]",
        presenceDotColor[presence],
      ].join(" ")}
      style={{ width: size, height: size }}
    />
  );
}

interface CollapsedAvatarStackProps {
  groupId: string;
  visibleMembers: readonly InviteMember[];
  remainingCount: number;
  avatarSize: number;
  stepPx: number;
  collapsedStackWidth: number;
  plusSlotLeft: number;
  shiftLeftPx: number;
  shiftRightPx: number;
  roles: readonly InviteRoleOption[];
  interactive: boolean;
  isOpen: boolean;
  hoveredAvatarIndex: number | null;
  onHoverChange: (index: number | null) => void;
  onOpen: (triggerIndex: number) => void;
  reduceMotion: boolean;
  motionTokens: MotionTokens;
}

function CollapsedAvatarStack({
  groupId,
  visibleMembers,
  remainingCount,
  avatarSize,
  stepPx,
  collapsedStackWidth,
  plusSlotLeft,
  shiftLeftPx,
  shiftRightPx,
  roles,
  interactive,
  isOpen,
  hoveredAvatarIndex,
  onHoverChange,
  onOpen,
  reduceMotion,
  motionTokens,
}: CollapsedAvatarStackProps) {
  const morphTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.morph;
  const partingTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.snappy;
  const [activeSlot, setActiveSlot] = useState(0);
  const slotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const totalInteractiveSlots = visibleMembers.length + 1;
  const safeActiveSlot = Math.min(activeSlot, Math.max(0, totalInteractiveSlots - 1));

  const moveFocusToSlot = (nextSlot: number) => {
    const clamped =
      ((nextSlot % totalInteractiveSlots) + totalInteractiveSlots) %
      totalInteractiveSlots;
    setActiveSlot(clamped);
    slotRefs.current[clamped]?.focus();
  };

  const handleTriggerKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    slotIndex: number,
  ) => {
    if (event.key === "Escape" && hoveredAvatarIndex !== null) {
      event.preventDefault();
      onHoverChange(null);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveFocusToSlot(slotIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveFocusToSlot(slotIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocusToSlot(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocusToSlot(totalInteractiveSlots - 1);
    }
  };

  return (
    <div
      className="relative flex items-center"
      style={{ width: collapsedStackWidth, height: avatarSize }}
    >
      {visibleMembers.map((member, index) => {
        const isHovered = interactive && hoveredAvatarIndex === index;
        const tooltipId = `${groupId}-tip-${member.id}`;
        const roleText =
          roles.find((r) => r.value === member.role)?.label ??
          (member.isOwner ? "Owner" : member.role);
        const offsetX =
          !interactive || hoveredAvatarIndex === null || reduceMotion
            ? 0
            : index < hoveredAvatarIndex
              ? shiftLeftPx
              : index > hoveredAvatarIndex
                ? shiftRightPx
                : 0;

        const avatarInner = (
          <span className="relative inline-flex rounded-full ring-2 ring-[var(--surface)]">
            <Avatar name={member.name} src={member.avatar} size={avatarSize} />
            <PresenceDot presence={member.presence} />
          </span>
        );

        return (
          <motion.div
            key={member.id}
            layout={!reduceMotion ? "position" : false}
            animate={{
              x: offsetX,
              y: isHovered && !reduceMotion ? -3 : 0,
              scale: isHovered && !reduceMotion ? 1.07 : 1,
            }}
            transition={partingTransition}
            style={{
              position: "absolute",
              left: index * stepPx,
              zIndex: isHovered ? visibleMembers.length + 6 : index + 1,
              width: avatarSize,
              height: avatarSize,
            }}
          >
            {interactive ? (
              <AnimatePresence>
                {isHovered ? (
                  <motion.div
                    id={tooltipId}
                    role="tooltip"
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 6, scale: 0.92 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 4, scale: 0.94 }
                    }
                    transition={partingTransition}
                    style={{ left: "50%", x: "-50%" }}
                    className="pointer-events-none absolute bottom-[calc(100%+10px)] z-50 w-max max-w-44 rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-center whitespace-nowrap shadow-[var(--shadow-floating)]"
                  >
                    <p className="truncate text-xs [font-weight:var(--font-weight-semibold)] leading-tight text-[var(--text)]">
                      {member.name}
                    </p>
                    <p className="truncate [font-size:calc(0.65625rem*var(--font-scale))] leading-tight text-[var(--text-secondary)]">
                      {roleText}
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            ) : null}

            {interactive ? (
              <button
                ref={(node) => {
                  slotRefs.current[index] = node;
                }}
                type="button"
                data-invite-trigger-slot={index}
                tabIndex={safeActiveSlot === index ? 0 : -1}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                aria-describedby={isHovered ? tooltipId : undefined}
                aria-label={`Open share and invite — ${member.name}, ${roleText}`}
                onPointerEnter={() => onHoverChange(index)}
                onFocus={() => {
                  setActiveSlot(index);
                  onHoverChange(index);
                }}
                onBlur={() => onHoverChange(null)}
                onKeyDown={(event) => handleTriggerKeyDown(event, index)}
                onClick={() => onOpen(index)}
                className="relative inline-flex cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2"
              >
                <motion.span
                  layoutId={`${groupId}-avatar-${member.id}`}
                  layout="position"
                  transition={morphTransition}
                  className="inline-flex"
                >
                  {avatarInner}
                </motion.span>
              </button>
            ) : (
              <motion.span
                layoutId={`${groupId}-avatar-${member.id}`}
                layout="position"
                transition={morphTransition}
                className="inline-flex"
              >
                {avatarInner}
              </motion.span>
            )}
          </motion.div>
        );
      })}

      {interactive ? (
        <motion.button
          ref={(node) => {
            slotRefs.current[visibleMembers.length] = node;
          }}
          type="button"
          data-invite-trigger-slot={visibleMembers.length}
          tabIndex={safeActiveSlot === visibleMembers.length ? 0 : -1}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={
            remainingCount > 0
              ? `View ${remainingCount} more members and invite`
              : "Invite members"
          }
          animate={{
            x:
              hoveredAvatarIndex !== null && !reduceMotion
                ? shiftRightPx
                : 0,
          }}
          transition={partingTransition}
          onFocus={() => {
            setActiveSlot(visibleMembers.length);
            onHoverChange(null);
          }}
          onKeyDown={(event) => handleTriggerKeyDown(event, visibleMembers.length)}
          onClick={() => onOpen(visibleMembers.length)}
          style={{
            position: "absolute",
            left: plusSlotLeft,
            zIndex: visibleMembers.length + 2,
            width: avatarSize,
            height: avatarSize,
            fontSize: Math.max(11, Math.round(avatarSize * 0.28)),
          }}
          className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[var(--surface-muted)] [font-weight:var(--font-weight-bold)] tabular-nums text-[var(--text)] ring-2 ring-[var(--surface)] transition-colors duration-[var(--duration-fast)] hover:bg-[color-mix(in_srgb,var(--text)_10%,var(--surface-muted))] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:outline-offset-2"
        >
          {remainingCount > 0 ? (
            <>
              <Plus className="size-3.5 shrink-0" strokeWidth={2.3} aria-hidden="true" />
              <RollingNumber aria-live="off" value={remainingCount} />
            </>
          ) : (
            <UserPlus className="size-4 shrink-0" aria-hidden="true" />
          )}
        </motion.button>
      ) : (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : motionTokens.duration.fast }}
          style={{
            position: "absolute",
            left: plusSlotLeft,
            zIndex: visibleMembers.length + 2,
            width: avatarSize,
            height: avatarSize,
            fontSize: Math.max(11, Math.round(avatarSize * 0.28)),
          }}
          className="inline-flex items-center justify-center rounded-full bg-[var(--surface-muted)] [font-weight:var(--font-weight-bold)] tabular-nums text-[var(--text)] ring-2 ring-[var(--surface)]"
        >
          {remainingCount > 0 ? (
            <>
              <Plus className="size-3.5 shrink-0" strokeWidth={2.3} aria-hidden="true" />
              <span>{remainingCount}</span>
            </>
          ) : (
            <UserPlus className="size-4 shrink-0" aria-hidden="true" />
          )}
        </motion.span>
      )}
    </div>
  );
}

interface InviteModalBodyProps {
  groupId: string;
  titleId: string;
  descriptionId: string;
  membersHeadingId: string;
  title: ReactNode;
  description?: ReactNode;
  members: readonly InviteMember[];
  visibleMemberCount: number;
  roles: readonly InviteRoleOption[];
  pendingEmails: string[];
  onPendingEmailsChange: (emails: string[]) => void;
  hasInvalidEmails: boolean;
  validEmailsCount: number;
  emailPlaceholder: string;
  inviteRole: string;
  onInviteRoleChange: (role: string) => void;
  inviteLabel: string;
  inviteButtonState: 0 | 1 | 2;
  onSendInvites: () => void;
  onMemberRoleSelect: (memberId: string, role: string) => void;
  onMemberRemove: (memberId: string) => void;
  showInviteLink: boolean;
  inviteLink: string;
  activeLinkAccess: InviteLinkAccess;
  linkAccessMenuItems: DropdownMenuItem[];
  copied: boolean;
  onCopyLink: () => void;
  onDropdownOpenChange: (open: boolean) => void;
  onClose?: () => void;
  announcement: string;
  showHeader: boolean;
  animateAvatars: boolean;
  chromeReady: boolean;
  morphSettled: boolean;
  reduceMotion: boolean;
  motionTokens: MotionTokens;
}

function InviteModalBody({
  groupId,
  titleId,
  descriptionId,
  membersHeadingId,
  title,
  description,
  members,
  visibleMemberCount,
  roles,
  pendingEmails,
  onPendingEmailsChange,
  hasInvalidEmails,
  validEmailsCount,
  emailPlaceholder,
  inviteRole,
  onInviteRoleChange,
  inviteLabel,
  inviteButtonState,
  onSendInvites,
  onMemberRoleSelect,
  onMemberRemove,
  showInviteLink,
  inviteLink,
  activeLinkAccess,
  linkAccessMenuItems,
  copied,
  onCopyLink,
  onDropdownOpenChange,
  onClose,
  announcement,
  showHeader,
  animateAvatars,
  chromeReady,
  morphSettled,
  reduceMotion,
  motionTokens,
}: InviteModalBodyProps) {
  const morphTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.morph;

  // Reveal non-morphing chrome softly from below as soon as the panel reaches
  // 90% open, using light micro-stagger so all sections glide in smoothly together.
  const showChrome = !animateAvatars || reduceMotion || chromeReady;
  const chromeHidden = reduceMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 12, scale: 0.985, filter: `blur(${motionTokens.blur.subtle}px)` };
  const chromeShown = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
  const chromeRevealInitial = reduceMotion ? false : chromeHidden;
  const chromeRevealAnimate = showChrome ? chromeShown : chromeHidden;
  const chromeTransition = (delay = 0) =>
    reduceMotion
      ? { duration: 0 }
      : {
        duration: motionTokens.duration.considered,
        ease: motionTokens.ease.enter,
        delay: showChrome ? delay : 0,
      };
  const chromeInteractiveClass = showChrome ? undefined : "pointer-events-none";

  const roleSelectItems = useMemo(
    () =>
      roles.map((role) => ({
        value: role.value,
        label: role.label,
        description: role.description,
      })),
    [roles],
  );

  const activeLinkAccessOption =
    LINK_ACCESS_OPTIONS.find((opt) => opt.value === activeLinkAccess) ??
    LINK_ACCESS_OPTIONS[0];

  return (
    <div className="flex w-full flex-col gap-5">
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>

      {/* Header (rendered natively here in AvatarGroup morph mode; Modal provides header in fallback mode) */}
      {showHeader ? (
        <motion.div
          initial={chromeRevealInitial}
          animate={chromeRevealAnimate}
          transition={chromeTransition(0)}
          className={["flex items-start justify-between gap-4", chromeInteractiveClass]
            .filter(Boolean)
            .join(" ")}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2
                id={titleId}
                className="text-lg [font-weight:var(--font-weight-bold)] leading-6 text-[var(--text)]"
              >
                {title}
              </h2>
              <Badge
                size="small"
                variant="filled"
                tone="neutral"
                className="tabular-nums"
                aria-label={`${members.length} ${members.length === 1 ? "member" : "members"}`}
              >
                <RollingNumber aria-live="off" value={members.length} />
              </Badge>
            </div>
            {description ? (
              <p
                id={descriptionId}
                className="mt-1.5 text-sm leading-5 text-[var(--text-secondary)]"
              >
                {description}
              </p>
            ) : null}
          </div>
          {onClose ? (
            <Button
              type="button"
              variant="text"
              tone="secondary"
              size="small"
              icon={<X />}
              aria-label="Close modal"
              onClick={onClose}
              className="-mr-1 -mt-1 !h-8 !min-h-8 !w-8 rounded-full !p-0 [&_svg]:size-4"
            />
          ) : null}
        </motion.div>
      ) : null}

      {/* Invite Composer */}
      <motion.div
        initial={chromeRevealInitial}
        animate={chromeRevealAnimate}
        transition={chromeTransition(0.025)}
        className={["relative z-30 flex flex-col gap-2.5", chromeInteractiveClass]
          .filter(Boolean)
          .join(" ")}
      >
        <TagInput
          value={pendingEmails}
          onValueChange={onPendingEmailsChange}
          placeholder={emailPlaceholder}
          variant="filled"
          size="small"
          prefixIcon={<Mail />}
          validateTag={(tag) => EMAIL_PATTERN.test(tag.trim())}
          error={
            hasInvalidEmails
              ? "Remove or edit highlighted tags to use valid email addresses."
              : undefined
          }
          ariaLabel="Email addresses to invite"
        />

        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-[160px] flex-1">
            <Select
              variant="filled"
              size="small"
              items={roleSelectItems}
              value={inviteRole}
              onValueChange={(next) => {
                if (typeof next === "string") onInviteRoleChange(next);
              }}
              onOpenChange={onDropdownOpenChange}
              aria-label="Default role for invited users"
            />
          </div>
          <Button
            type="button"
            variant="filled"
            tone={["primary", "primary", "success"]}
            size="small"
            disabled={validEmailsCount === 0 || inviteButtonState === 1}
            loading={[false, true, false]}
            icon={[<Send key="send" />, <Loader2 key="sending" />, <Check key="sent" />]}
            label={[inviteLabel, "Sending...", "Sent"]}
            state={inviteButtonState}
            onClick={onSendInvites}
          />
        </div>
      </motion.div>

      {/* People with access list */}
      <div className="relative z-10 flex flex-col gap-2">
        <motion.div
          initial={chromeRevealInitial}
          animate={chromeRevealAnimate}
          transition={chromeTransition(0.045)}
          className={["flex items-center justify-between", chromeInteractiveClass]
            .filter(Boolean)
            .join(" ")}
        >
          <h3
            id={membersHeadingId}
            className="m-0 [font-size:calc(0.75rem*var(--font-scale))] [font-weight:var(--font-weight-semibold)] tracking-[0.02em] text-[var(--text-secondary)] uppercase"
          >
            People with access
          </h3>
          <span className="[font-size:calc(0.75rem*var(--font-scale))] text-[var(--text-secondary)]">
            {members.length} {members.length === 1 ? "member" : "members"}
          </span>
        </motion.div>

        {members.length === 0 ? (
          <motion.div
            initial={chromeRevealInitial}
            animate={chromeRevealAnimate}
            transition={chromeTransition(0.06)}
            className="flex items-center justify-center rounded-[var(--radius-panel)] border border-dashed border-[var(--border)] px-4 py-6 text-center [font-size:calc(0.8125rem*var(--font-scale))] text-[var(--text-secondary)]"
          >
            No members yet. Add email addresses above to invite teammates.
          </motion.div>
        ) : (
          <AnimatedList
            aria-labelledby={membersHeadingId}
            dense
            replay="never"
            amount={0.05}
            stagger={animateAvatars ? 0 : 0.03}
            initialReveal={!animateAvatars}
            className={[
              "max-h-[222px] pr-0.5",
              morphSettled || !animateAvatars
                ? "overflow-y-auto overscroll-contain"
                : "overflow-visible",
              members.length > 3 &&
              (morphSettled || !animateAvatars) &&
              "[mask-image:linear-gradient(to_bottom,#000_calc(100%-36px),transparent)]",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {members.map((member, index) => {
              const isSharedAvatar = animateAvatars && index < visibleMemberCount;
              const hideOverflowRowDuringMorph =
                animateAvatars && !morphSettled && index >= 4;
              const rowDelay = 0.06 + Math.min(index, 4) * 0.02;
              const roleMeta = roles.find((r) => r.value === member.role);
              const roleLabel = roleMeta?.label ?? member.role;

              const memberRoleItems: DropdownMenuItem[] = [
                ...roles.map((role) => ({
                  value: role.value,
                  label: role.label,
                  icon: member.role === role.value ? <Check /> : undefined,
                  onSelect: () => onMemberRoleSelect(member.id, role.value),
                })),
                {
                  value: "__remove",
                  label: "Remove access",
                  icon: <Trash2 />,
                  danger: true,
                  onSelect: () => onMemberRemove(member.id),
                },
              ];

              const avatarNode = (
                <span className="relative inline-flex shrink-0">
                  <Avatar name={member.name} src={member.avatar} size={36} />
                  <PresenceDot presence={member.presence} size={8} />
                </span>
              );

              return (
                <AnimatedListItem
                  key={member.id}
                  variant="transparent"
                  className={
                    hideOverflowRowDuringMorph
                      ? "pointer-events-none opacity-0"
                      : undefined
                  }
                  leading={
                    isSharedAvatar ? (
                      <motion.span
                        layoutId={`${groupId}-avatar-${member.id}`}
                        layout="position"
                        transition={morphTransition}
                        className="relative z-20 inline-flex shrink-0"
                      >
                        {avatarNode}
                      </motion.span>
                    ) : (
                      <motion.span
                        initial={chromeRevealInitial}
                        animate={chromeRevealAnimate}
                        transition={chromeTransition(rowDelay)}
                        className="relative z-20 inline-flex shrink-0"
                      >
                        {avatarNode}
                      </motion.span>
                    )
                  }
                  title={
                    <motion.span
                      initial={chromeRevealInitial}
                      animate={chromeRevealAnimate}
                      transition={chromeTransition(rowDelay)}
                      className="flex min-w-0 items-center gap-1.5"
                    >
                      <span className="truncate">{member.name}</span>
                      {member.status === "pending" ? (
                        <Badge size="small" variant="filled" tone="warning">
                          Pending
                        </Badge>
                      ) : null}
                    </motion.span>
                  }
                  description={
                    <motion.span
                      initial={chromeRevealInitial}
                      animate={chromeRevealAnimate}
                      transition={chromeTransition(rowDelay)}
                      className="block truncate"
                    >
                      {member.email}
                    </motion.span>
                  }
                  trailing={
                    <motion.span
                      initial={chromeRevealInitial}
                      animate={chromeRevealAnimate}
                      transition={chromeTransition(rowDelay)}
                      className={["inline-flex items-center", chromeInteractiveClass]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {member.isOwner ? (
                        <Badge size="small" variant="bordered" tone="neutral">
                          Owner
                        </Badge>
                      ) : (
                        <DropdownMenu
                          variant="bordered"
                          size="small"
                          align="end"
                          expandedWidth={184}
                          portalClassName="z-[280]"
                          onOpenChange={onDropdownOpenChange}
                          label={roleLabel}
                          icon={<ChevronDown />}
                          iconPosition="end"
                          ariaLabel={`${roleLabel}, change permission for ${member.name}`}
                          items={memberRoleItems}
                        />
                      )}
                    </motion.span>
                  }
                />
              );
            })}
          </AnimatedList>
        )}
      </div>

      {/* Shareable invite link footer */}
      {showInviteLink ? (
        <motion.div
          initial={chromeRevealInitial}
          animate={chromeRevealAnimate}
          transition={chromeTransition(0.09)}
          className={[
            "flex flex-col gap-2 border-t border-[color-mix(in_srgb,var(--border)_70%,transparent)] pt-4",
            chromeInteractiveClass,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <div className="flex flex-wrap items-center gap-2">
            <DropdownMenu
              variant="filled"
              size="small"
              align="start"
              expandedWidth={236}
              portalClassName="z-[280]"
              onOpenChange={onDropdownOpenChange}
              label={activeLinkAccessOption.shortLabel}
              icon={getLinkAccessIcon(activeLinkAccess)}
              ariaLabel={`${activeLinkAccessOption.shortLabel}, invite link access level`}
              items={linkAccessMenuItems}
            />

            <input
              type="text"
              readOnly
              value={inviteLink}
              title={inviteLink}
              aria-label="Shareable invite link"
              onFocus={(event) => event.currentTarget.select()}
              onClick={(event) => event.currentTarget.select()}
              className="flex h-10 min-w-[140px] flex-1 truncate rounded-[var(--radius-control)] border border-transparent bg-[var(--surface-muted)] px-3.5 text-xs text-[var(--text-secondary)] outline-none focus-visible:border-[var(--focus)]"
            />

            <Button
              type="button"
              variant="bordered"
              size="small"
              tone={copied ? "success" : "primary"}
              icon={[<Link2 key="copy" />, <Check key="copied" />]}
              label={["Copy link", "Copied"]}
              state={copied ? 1 : 0}
              onClick={onCopyLink}
            />
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}

export function InviteModal({
  members: controlledMembers,
  defaultMembers = [],
  onMembersChange,
  triggerVariant = "avatar-group",
  trigger,
  triggerLabel = "Invite",
  maxVisibleAvatars = 4,
  avatarSize = 40,
  title = "Share & invite",
  description = "Invite teammates by email or share an access link.",
  width: requestedWidth = 540,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  onClose,
  roles = DEFAULT_ROLES,
  defaultInviteRole,
  emailPlaceholder = "Add emails (comma or Enter)...",
  inviteLabel = "Invite",
  onInvite,
  onMemberRoleChange,
  onMemberRemove,
  inviteLink = "https://rhoe.ui/invite/ws-84k2m",
  linkAccess: controlledLinkAccess,
  defaultLinkAccess = "restricted",
  onLinkAccessChange,
  onCopyLink,
  showInviteLink = true,
  className,
}: InviteModalProps) {
  const groupId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const membersHeadingId = useId();

  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const motionTokensRef = useRef(motionTokens);
  useLayoutEffect(() => {
    motionTokensRef.current = motionTokens;
  }, [motionTokens]);

  const portalContainer = useSyncExternalStore(
    subscribeToPortal,
    () => document.body,
    () => null,
  );

  // Member state
  const [internalMembers, setInternalMembers] = useState<InviteMember[]>(() => [
    ...defaultMembers,
  ]);
  const members = controlledMembers ?? internalMembers;
  const updateMembers = useCallback(
    (updater: (current: InviteMember[]) => InviteMember[]) => {
      const next = updater([...members]);
      if (controlledMembers === undefined) {
        setInternalMembers(next);
      }
      onMembersChange?.(next);
    },
    [controlledMembers, members, onMembersChange],
  );

  // Open / morph state
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const [portalPhase, setPortalPhase] = useState<"idle" | "open" | "closing">(
    defaultOpen ? "open" : "idle",
  );
  const [chromeReady, setChromeReady] = useState(defaultOpen);
  const [morphSettled, setMorphSettled] = useState(defaultOpen);
  const [originRect, setOriginRect] = useState<MorphRect | null>(null);

  // Invite composer state
  const fallbackRole =
    defaultInviteRole ?? roles[1]?.value ?? roles[0]?.value ?? "edit";
  const [pendingEmails, setPendingEmails] = useState<string[]>([]);
  const [inviteRole, setInviteRole] = useState<string>(fallbackRole);
  const [inviteButtonState, setInviteButtonState] = useState<0 | 1 | 2>(0);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const [internalLinkAccess, setInternalLinkAccess] =
    useState<InviteLinkAccess>(defaultLinkAccess);
  const activeLinkAccess = controlledLinkAccess ?? internalLinkAccess;

  // AvatarGroup hover state
  const [hoveredAvatarIndex, setHoveredAvatarIndex] = useState<number | null>(null);
  const [groupHovered, setGroupHovered] = useState(false);
  const [openDropdownCount, setOpenDropdownCount] = useState(0);

  // Refs for measurement, focus restoration & nested menu tracking
  const triggerWrapRef = useRef<HTMLDivElement>(null);
  const layerBRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const restoreTriggerSlotRef = useRef<number | null>(null);
  const openDropdownCountRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);
  const sentTimerRef = useRef<number | null>(null);
  const announceTimerRef = useRef<number | null>(null);
  // Tracks whether Layer A has already been placed at the trigger rect for the current open cycle.
  const shellMountedRef = useRef(false);
  // Snapshot of "a nested menu was open" taken on pointerdown, so the click that closes it
  // does not also close the whole modal.
  const backdropGuardRef = useRef(false);

  const announce = useCallback((message: string) => {
    setAnnouncement("");
    requestAnimationFrame(() => {
      setAnnouncement(message);
    });
    if (announceTimerRef.current) window.clearTimeout(announceTimerRef.current);
    announceTimerRef.current = window.setTimeout(() => {
      setAnnouncement("");
    }, 3000);
  }, []);

  // Motion values for Layer A (Surface Shell)
  const shellLeft = useMotionValue(0);
  const shellTop = useMotionValue(0);
  const shellWidth = useMotionValue(requestedWidth);
  const shellHeight = useMotionValue(420);
  const shellRadius = useMotionValue(OVERLAY_RADIUS);
  const shellOpacity = useMotionValue(1);

  const useAvatarMorphMode =
    trigger === undefined &&
    triggerVariant === "avatar-group" &&
    members.length > 0;

  const safeMax = Math.max(1, Math.floor(maxVisibleAvatars));
  const visibleMembers = useMemo(
    () => members.slice(0, safeMax),
    [members, safeMax],
  );
  const remainingCount = Math.max(0, members.length - visibleMembers.length);

  const overlapPx = Math.round(avatarSize * 0.28);
  const stepPx = avatarSize - overlapPx;
  const shiftLeftPx = -Math.round(avatarSize * 0.1);
  const shiftRightPx = Math.round(avatarSize * 0.16);
  const pillPadding = 6;
  const totalSlots = visibleMembers.length + 1;
  const collapsedStackWidth = avatarSize + (totalSlots - 1) * stepPx;
  const collapsedPillWidth = collapsedStackWidth + pillPadding * 2;
  const collapsedPillHeight = avatarSize + pillPadding * 2;
  const plusSlotLeft = visibleMembers.length * stepPx;

  const setOpenState = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange],
  );

  const restoreTriggerFocus = useCallback(() => {
    requestAnimationFrame(() => {
      if (restoreTriggerSlotRef.current !== null && triggerWrapRef.current) {
        const slotButton = triggerWrapRef.current.querySelector<HTMLElement>(
          `[data-invite-trigger-slot="${restoreTriggerSlotRef.current}"]`,
        );
        const fallbackButton =
          triggerWrapRef.current.querySelector<HTMLElement>("button");
        (slotButton ?? fallbackButton)?.focus({ preventScroll: true });
        return;
      }
      if (restoreFocusRef.current?.isConnected) {
        restoreFocusRef.current.focus({ preventScroll: true });
      }
    });
  }, []);

  const handleOpenFromAvatarGroup = useCallback((slotIndex?: number) => {
    if (typeof document !== "undefined") {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
    }
    restoreTriggerSlotRef.current = slotIndex ?? null;
    const rect = triggerWrapRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0) {
      setOriginRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      });
    }
    setChromeReady(reduceMotion);
    setMorphSettled(reduceMotion);
    setPortalPhase("open");
    setOpenState(true);
  }, [reduceMotion, setOpenState]);

  const handleClose = useCallback(() => {
    const latestRect = triggerWrapRef.current?.getBoundingClientRect();
    if (latestRect && latestRect.width > 0) {
      setOriginRect({
        left: latestRect.left,
        top: latestRect.top,
        width: latestRect.width,
        height: latestRect.height,
      });
    }
    setChromeReady(false);
    setMorphSettled(false);
    setOpenState(false);
    onClose?.();
    setPortalPhase(reduceMotion ? "idle" : "closing");
    if (reduceMotion) {
      restoreTriggerFocus();
    }
  }, [onClose, reduceMotion, restoreTriggerFocus, setOpenState]);

  // Reset the shell placement flag once the portal is fully idle again
  useEffect(() => {
    if (portalPhase === "idle") shellMountedRef.current = false;
  }, [portalPhase]);

  // Body scroll lock while AvatarGroup morph portal is active
  useScrollLock(useAvatarMorphMode && portalPhase !== "idle");

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (sentTimerRef.current) window.clearTimeout(sentTimerRef.current);
      if (announceTimerRef.current) window.clearTimeout(announceTimerRef.current);
    };
  }, []);

  // Sync external controlled `open` transitions asynchronously via rAF
  useEffect(() => {
    if (!useAvatarMorphMode) return;
    if (isOpen && portalPhase !== "open") {
      const frame = requestAnimationFrame(() => {
        if (typeof document !== "undefined") {
          const active = document.activeElement as HTMLElement | null;
          restoreFocusRef.current = active;
          const slotAttr = active?.dataset?.inviteTriggerSlot;
          restoreTriggerSlotRef.current =
            slotAttr !== undefined ? Number(slotAttr) : null;
        }
        const rect = triggerWrapRef.current?.getBoundingClientRect();
        if (rect && rect.width > 0) {
          setOriginRect({
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          });
        }
        setChromeReady(reduceMotion);
        setMorphSettled(reduceMotion);
        setPortalPhase("open");
      });
      return () => cancelAnimationFrame(frame);
    }
    if (!isOpen && portalPhase === "open") {
      const frame = requestAnimationFrame(() => {
        const rect = triggerWrapRef.current?.getBoundingClientRect();
        if (rect && rect.width > 0) {
          setOriginRect({
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          });
        }
        setChromeReady(false);
        setMorphSettled(false);
        setPortalPhase(reduceMotion ? "idle" : "closing");
        if (reduceMotion) restoreTriggerFocus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isOpen, portalPhase, reduceMotion, restoreTriggerFocus, useAvatarMorphMode]);

  // Unlock list scrolling once the panel morph settles, with a safety fallback for chromeReady
  useEffect(() => {
    if (!useAvatarMorphMode || portalPhase !== "open" || reduceMotion) return;
    const visualMs = Math.round((motionTokensRef.current.spring.morph.visualDuration ?? 0.42) * 1000);
    const chromeTimer = window.setTimeout(() => {
      setChromeReady(true);
    }, Math.round(visualMs * 0.9));
    const settleTimer = window.setTimeout(() => {
      setMorphSettled(true);
    }, visualMs);
    return () => {
      window.clearTimeout(chromeTimer);
      window.clearTimeout(settleTimer);
    };
  }, [portalPhase, reduceMotion, useAvatarMorphMode]);

  // Drive Layer A (Surface Shell) geometry from triggerRect <-> centered modalRect
  useLayoutEffect(() => {
    if (!useAvatarMorphMode || portalPhase === "idle") return;

    const tokens = motionTokensRef.current;

    if (portalPhase === "open") {
      const layerB = layerBRef.current;
      if (!layerB) return;

      const targetRect = layerB.getBoundingClientRect();
      const start = originRect ?? {
        left: targetRect.left + targetRect.width * 0.08,
        top: targetRect.top + targetRect.height * 0.08,
        width: targetRect.width * 0.84,
        height: targetRect.height * 0.84,
      };
      const startRadius = originRect
        ? Math.round(originRect.height / 2)
        : OVERLAY_RADIUS;

      // Place the shell at the trigger rect once per open cycle. A size based check
      // fails on the very first open because the initial motion values (540x420 at 0,0)
      // look "already mounted", which makes the panel fly in from the top-left corner.
      if (!shellMountedRef.current) {
        shellLeft.jump(start.left);
        shellTop.jump(start.top);
        shellWidth.jump(start.width);
        shellHeight.jump(start.height);
        shellRadius.jump(startRadius);
        shellOpacity.jump(originRect ? 1 : 0);
        shellMountedRef.current = true;
      }

      if (reduceMotion) {
        shellLeft.jump(targetRect.left);
        shellTop.jump(targetRect.top);
        shellWidth.jump(targetRect.width);
        shellHeight.jump(targetRect.height);
        shellRadius.jump(OVERLAY_RADIUS);
        shellOpacity.jump(1);
        return;
      }

      const controls = [
        animate(shellLeft, targetRect.left, tokens.spring.morph),
        animate(shellTop, targetRect.top, tokens.spring.morph),
        animate(shellWidth, targetRect.width, tokens.spring.morph),
        animate(shellHeight, targetRect.height, tokens.spring.morph),
        animate(shellRadius, OVERLAY_RADIUS, tokens.spring.morph),
        animate(shellOpacity, 1, { duration: tokens.duration.fast }),
      ];

      // Reveal modal chrome immediately once the expanding panel reaches 90% open
      const widthSpan = targetRect.width - start.width;
      const heightSpan = targetRect.height - start.height;
      let chromeRevealed = false;
      const checkPanel90 = () => {
        if (chromeRevealed) return;
        const wProg =
          widthSpan > 1 ? (shellWidth.get() - start.width) / widthSpan : 1;
        const hProg =
          heightSpan > 1 ? (shellHeight.get() - start.height) / heightSpan : 1;
        if (wProg >= 0.9 && hProg >= 0.9) {
          chromeRevealed = true;
          setChromeReady(true);
        }
      };
      const unsubW = shellWidth.on("change", checkPanel90);
      const unsubH = shellHeight.on("change", checkPanel90);

      const observer = new ResizeObserver(() => {
        const nextRect = layerB.getBoundingClientRect();
        animate(shellLeft, nextRect.left, tokens.spring.smooth);
        animate(shellTop, nextRect.top, tokens.spring.smooth);
        animate(shellWidth, nextRect.width, tokens.spring.smooth);
        animate(shellHeight, nextRect.height, tokens.spring.smooth);
      });
      observer.observe(layerB);

      return () => {
        unsubW();
        unsubH();
        observer.disconnect();
        controls.forEach((c) => c.stop());
      };
    }

    if (portalPhase === "closing") {
      const target = originRect;
      if (!target || reduceMotion) {
        let active = true;
        queueMicrotask(() => {
          if (!active) return;
          setPortalPhase("idle");
          restoreTriggerFocus();
        });
        return () => {
          active = false;
        };
      }

      const endRadius = Math.round(target.height / 2);
      const controls = [
        animate(shellLeft, target.left, tokens.spring.smooth),
        animate(shellTop, target.top, tokens.spring.smooth),
        animate(shellWidth, target.width, tokens.spring.smooth),
        animate(shellHeight, target.height, tokens.spring.smooth),
        animate(shellRadius, endRadius, tokens.spring.smooth),
      ];

      let finished = false;
      const finishClosing = () => {
        if (finished) return;
        finished = true;
        setPortalPhase("idle");
        restoreTriggerFocus();
      };

      Promise.all(controls).then(finishClosing);
      const maxWaitMs = Math.max(
        420,
        Math.round((tokens.spring.smooth.visualDuration ?? 0.28) * 1000) + 180,
      );
      const fallbackTimer = window.setTimeout(finishClosing, maxWaitMs);

      return () => {
        finished = true;
        window.clearTimeout(fallbackTimer);
        controls.forEach((c) => c.stop());
      };
    }
  }, [
    originRect,
    portalPhase,
    reduceMotion,
    restoreTriggerFocus,
    shellHeight,
    shellLeft,
    shellOpacity,
    shellRadius,
    shellTop,
    shellWidth,
    useAvatarMorphMode,
  ]);

  // Focus entry + Escape + Tab focus trap + focusin containment for AvatarGroup morph modal
  useEffect(() => {
    if (!useAvatarMorphMode || portalPhase !== "open") return;

    const focusTimer = window.setTimeout(() => {
      layerBRef.current?.focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        if (openDropdownCountRef.current > 0) return;
        const target = event.target as HTMLElement | null;
        if (target?.closest('[role="menu"]')) return;
        event.preventDefault();
        handleClose();
        return;
      }

      if (event.key !== "Tab") return;
      if (openDropdownCountRef.current > 0) return;
      const focusable = getFocusableElements(layerBRef.current);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable.at(-1)!;
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === layerBRef.current ||
          !layerBRef.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (openDropdownCountRef.current > 0) return;
      const layerB = layerBRef.current;
      const target = event.target as HTMLElement | null;
      if (!layerB || !target) return;
      if (layerB.contains(target) || target.closest('[role="menu"], [role="listbox"]')) {
        return;
      }
      layerB.focus({ preventScroll: true });
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [handleClose, portalPhase, useAvatarMorphMode]);

  const validEmails = useMemo(
    () => pendingEmails.filter((email) => EMAIL_PATTERN.test(email.trim())),
    [pendingEmails],
  );
  const hasInvalidEmails = pendingEmails.length > validEmails.length;

  const handleSendInvites = async () => {
    if (validEmails.length === 0 || inviteButtonState === 1) return;

    setInviteButtonState(1);
    try {
      await onInvite?.(validEmails, inviteRole);
      const existingEmails = new Set(members.map((m) => m.email.toLowerCase()));
      const newMembers: InviteMember[] = validEmails
        .filter((email) => !existingEmails.has(email.toLowerCase()))
        .map((email) => ({
          id: `invited-${email.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: deriveNameFromEmail(email),
          email,
          role: inviteRole,
          status: "pending",
        }));

      if (newMembers.length > 0) {
        updateMembers((current) => [...current, ...newMembers]);
      }

      const sentEmails = new Set(validEmails);
      setPendingEmails((current) =>
        current.filter((email) => !sentEmails.has(email)),
      );
      setInviteButtonState(2);
      announce(
        `Sent ${validEmails.length} ${validEmails.length === 1 ? "invitation" : "invitations"}.`,
      );
      if (sentTimerRef.current) window.clearTimeout(sentTimerRef.current);
      sentTimerRef.current = window.setTimeout(() => {
        setInviteButtonState(0);
      }, 1500);
    } catch {
      setInviteButtonState(0);
      announce("Failed to send invitations.");
    }
  };

  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard?.writeText(inviteLink);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
    onCopyLink?.(inviteLink);
    setCopied(true);
    announce("Invite link copied to clipboard.");
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 1800);
  };

  const handleRoleSelect = (memberId: string, nextRole: string) => {
    const target = members.find((m) => m.id === memberId);
    const nextRoleLabel = roles.find((r) => r.value === nextRole)?.label ?? nextRole;
    onMemberRoleChange?.(memberId, nextRole);
    updateMembers((current) =>
      current.map((member) =>
        member.id === memberId ? { ...member, role: nextRole } : member,
      ),
    );
    if (target) {
      announce(`Updated ${target.name}'s permission to ${nextRoleLabel}.`);
    }
  };

  const handleRemoveMember = (memberId: string) => {
    const target = members.find((m) => m.id === memberId);
    onMemberRemove?.(memberId);
    updateMembers((current) =>
      current.filter((member) => member.id !== memberId),
    );
    if (target) {
      announce(`Removed ${target.name} from access.`);
    }
    requestAnimationFrame(() => {
      if (
        document.activeElement === document.body ||
        !document.activeElement
      ) {
        const layerB = layerBRef.current;
        if (layerB) {
          const focusable = getFocusableElements(layerB);
          (focusable[0] ?? layerB).focus({ preventScroll: true });
        }
      }
    });
  };

  const handleDropdownOpenChange = useCallback((menuOpen: boolean) => {
    const next = Math.max(
      0,
      openDropdownCountRef.current + (menuOpen ? 1 : -1),
    );
    openDropdownCountRef.current = next;
    setOpenDropdownCount(next);
  }, []);

  const linkAccessMenuItems: DropdownMenuItem[] = useMemo(
    () =>
      LINK_ACCESS_OPTIONS.map((option) => ({
        value: option.value,
        label: option.label,
        icon:
          activeLinkAccess === option.value ? (
            <Check />
          ) : (
            getLinkAccessIcon(option.value)
          ),
        onSelect: () => {
          if (controlledLinkAccess === undefined) {
            setInternalLinkAccess(option.value);
          }
          onLinkAccessChange?.(option.value);
          announce(`Invite link access set to ${option.label}.`);
        },
      })),
    [activeLinkAccess, announce, controlledLinkAccess, onLinkAccessChange],
  );

  // Use native Modal when triggerVariant="button", custom trigger, or trigger={null}
  if (!useAvatarMorphMode) {
    const resolvedTrigger =
      trigger !== undefined ? (
        trigger
      ) : (
        <Button type="button" variant="bordered" size="small" icon={<UserPlus />}>
          {triggerLabel}
        </Button>
      );

    const visibleRowsCount = Math.min(Math.max(members.length, 1), 4);
    const estimatedHeight = Math.min(
      620,
      320 + visibleRowsCount * 54 + (showInviteLink ? 58 : 0),
    );

    return (
      <div className={["inline-flex", className].filter(Boolean).join(" ")}>
        <Modal
          trigger={resolvedTrigger ?? undefined}
          open={controlledOpen}
          defaultOpen={defaultOpen}
          onOpenChange={onOpenChange}
          onClose={onClose}
          suspendFocusTrap={openDropdownCount > 0}
          blocking={openDropdownCount > 0}
          title={
            <span className="inline-flex items-center gap-2">
              <span>{title}</span>
              <Badge
                size="small"
                variant="filled"
                tone="neutral"
                className="tabular-nums"
                aria-label={`${members.length} ${members.length === 1 ? "member" : "members"}`}
              >
                <RollingNumber aria-live="off" value={members.length} />
              </Badge>
            </span>
          }
          description={description}
          ariaLabel={typeof title === "string" ? title : "Invite members"}
          width={requestedWidth}
          height={estimatedHeight}
        >
          <InviteModalBody
            groupId={groupId}
            titleId={titleId}
            descriptionId={descriptionId}
            membersHeadingId={membersHeadingId}
            title={title}
            description={description}
            members={members}
            visibleMemberCount={visibleMembers.length}
            roles={roles}
            pendingEmails={pendingEmails}
            onPendingEmailsChange={setPendingEmails}
            hasInvalidEmails={hasInvalidEmails}
            validEmailsCount={validEmails.length}
            emailPlaceholder={emailPlaceholder}
            inviteRole={inviteRole}
            onInviteRoleChange={setInviteRole}
            inviteLabel={inviteLabel}
            inviteButtonState={inviteButtonState}
            onSendInvites={handleSendInvites}
            onMemberRoleSelect={handleRoleSelect}
            onMemberRemove={handleRemoveMember}
            showInviteLink={showInviteLink}
            inviteLink={inviteLink}
            activeLinkAccess={activeLinkAccess}
            linkAccessMenuItems={linkAccessMenuItems}
            copied={copied}
            onCopyLink={handleCopyInviteLink}
            onDropdownOpenChange={handleDropdownOpenChange}
            announcement={announcement}
            showHeader={false}
            animateAvatars={false}
            chromeReady
            morphSettled
            reduceMotion={reduceMotion}
            motionTokens={motionTokens}
          />
        </Modal>
      </div>
    );
  }

  return (
    <LayoutGroup id={groupId}>
      <div className={["inline-flex", className].filter(Boolean).join(" ")}>
        {/* Inline AvatarGroup pill trigger */}
        <div
          ref={triggerWrapRef}
          role="group"
          aria-label="Workspace members and invite trigger"
          onPointerEnter={() => setGroupHovered(true)}
          onPointerLeave={() => {
            setGroupHovered(false);
            setHoveredAvatarIndex(null);
          }}
          style={{
            minWidth: collapsedPillWidth,
            height: collapsedPillHeight,
            padding: pillPadding,
          }}
          className={[
            "relative inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] transition-[box-shadow,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
            groupHovered || hoveredAvatarIndex !== null
              ? "shadow-[var(--shadow-floating)]"
              : "shadow-[var(--shadow-resting)]",
            portalPhase !== "idle" ? "pointer-events-none invisible" : "visible",
          ].join(" ")}
          {...(portalPhase !== "idle"
            ? ({ inert: true } as Record<string, unknown>)
            : {})}
        >
          {portalPhase === "idle" ? (
            <CollapsedAvatarStack
              groupId={groupId}
              visibleMembers={visibleMembers}
              remainingCount={remainingCount}
              avatarSize={avatarSize}
              stepPx={stepPx}
              collapsedStackWidth={collapsedStackWidth}
              plusSlotLeft={plusSlotLeft}
              shiftLeftPx={shiftLeftPx}
              shiftRightPx={shiftRightPx}
              roles={roles}
              interactive
              isOpen={false}
              hoveredAvatarIndex={hoveredAvatarIndex}
              onHoverChange={setHoveredAvatarIndex}
              onOpen={handleOpenFromAvatarGroup}
              reduceMotion={reduceMotion}
              motionTokens={motionTokens}
            />
          ) : null}
        </div>
      </div>

      {/* Portaled Spatial Morphing Modal with shared-layoutId Avatar flights */}
      {portalContainer && portalPhase !== "idle"
        ? createPortal(
          <>
            {/* Backdrop */}
            <motion.button
              type="button"
              aria-hidden="true"
              tabIndex={-1}
              onPointerDown={() => {
                backdropGuardRef.current = openDropdownCountRef.current > 0;
              }}
              onClick={() => {
                const guarded =
                  backdropGuardRef.current || openDropdownCountRef.current > 0;
                backdropGuardRef.current = false;
                if (guarded) return;
                handleClose();
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: portalPhase === "open" ? 1 : 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                    duration:
                      portalPhase === "open"
                        ? motionTokens.duration.standard
                        : motionTokens.duration.fast,
                    ease: motionTokens.ease.standard,
                  }
              }
              className="fixed inset-0 z-[250] cursor-default bg-[var(--backdrop)] backdrop-blur-[2px]"
            />

            {/* Layer A: Morphing Modal Surface Shell */}
            <motion.div
              aria-hidden="true"
              className={[
                "pointer-events-none fixed z-[251] border border-[var(--border)] bg-[var(--surface-elevated)]",
                portalPhase === "open"
                  ? "shadow-[var(--shadow-floating)]"
                  : "shadow-[var(--shadow-resting)]",
              ].join(" ")}
              style={{
                left: shellLeft,
                top: shellTop,
                width: shellWidth,
                height: shellHeight,
                borderRadius: shellRadius,
                opacity: shellOpacity,
              }}
            />

            {/* Layer B: Centered Modal Content & Flying Avatar Targets */}
            {portalPhase === "open" ? (
              <div
                ref={layerBRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
                style={{
                  width: `min(${requestedWidth}px, calc(100vw - 32px))`,
                  maxHeight: "calc(100dvh - 32px)",
                }}
                className={[
                  "fixed top-1/2 left-1/2 z-[252] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-overlay)] p-6 text-[var(--text)] outline-none",
                  morphSettled
                    ? "overflow-y-auto overscroll-contain"
                    : "overflow-visible",
                ].join(" ")}
              >
                <InviteModalBody
                  groupId={groupId}
                  titleId={titleId}
                  descriptionId={descriptionId}
                  membersHeadingId={membersHeadingId}
                  title={title}
                  description={description}
                  members={members}
                  visibleMemberCount={visibleMembers.length}
                  roles={roles}
                  pendingEmails={pendingEmails}
                  onPendingEmailsChange={setPendingEmails}
                  hasInvalidEmails={hasInvalidEmails}
                  validEmailsCount={validEmails.length}
                  emailPlaceholder={emailPlaceholder}
                  inviteRole={inviteRole}
                  onInviteRoleChange={setInviteRole}
                  inviteLabel={inviteLabel}
                  inviteButtonState={inviteButtonState}
                  onSendInvites={handleSendInvites}
                  onMemberRoleSelect={handleRoleSelect}
                  onMemberRemove={handleRemoveMember}
                  showInviteLink={showInviteLink}
                  inviteLink={inviteLink}
                  activeLinkAccess={activeLinkAccess}
                  linkAccessMenuItems={linkAccessMenuItems}
                  copied={copied}
                  onCopyLink={handleCopyInviteLink}
                  onDropdownOpenChange={handleDropdownOpenChange}
                  onClose={handleClose}
                  announcement={announcement}
                  showHeader
                  animateAvatars
                  chromeReady={chromeReady}
                  morphSettled={morphSettled}
                  reduceMotion={reduceMotion}
                  motionTokens={motionTokens}
                />
              </div>
            ) : null}

            {/* Closing Avatar Dock: keeps returning avatars above Layer A & backdrop */}
            {portalPhase === "closing" && originRect ? (
              <div
                aria-hidden="true"
                style={{
                  left: originRect.left,
                  top: originRect.top,
                  width: originRect.width,
                  height: originRect.height,
                  padding: pillPadding,
                }}
                className="pointer-events-none fixed z-[252] flex items-center"
              >
                <CollapsedAvatarStack
                  groupId={groupId}
                  visibleMembers={visibleMembers}
                  remainingCount={remainingCount}
                  avatarSize={avatarSize}
                  stepPx={stepPx}
                  collapsedStackWidth={collapsedStackWidth}
                  plusSlotLeft={plusSlotLeft}
                  shiftLeftPx={shiftLeftPx}
                  shiftRightPx={shiftRightPx}
                  roles={roles}
                  interactive={false}
                  isOpen={false}
                  hoveredAvatarIndex={null}
                  onHoverChange={() => undefined}
                  onOpen={() => undefined}
                  reduceMotion={reduceMotion}
                  motionTokens={motionTokens}
                />
              </div>
            ) : null}
          </>,
          portalContainer,
        )
        : null}
    </LayoutGroup>
  );
}