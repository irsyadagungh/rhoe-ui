"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowUp,
  AtSign,
  Brain,
  Check,
  ChevronDown,
  Code2,
  FileCode2,
  FileText,
  Flame,
  FolderGit2,
  Globe,
  Image as ImageIcon,
  Link2,
  Mic,
  Paperclip,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Terminal,
  Wand2,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Atom } from "../../components/atom/atom";
import { Badge } from "../../components/badge/badge";
import { Button } from "../../components/button/button";
import {
  DropdownMenu,
  type DropdownMenuItem,
} from "../../components/dropdown-menu/dropdown-menu";
import { Input } from "../../components/input/input";
import {
  useMotionSnapshot,
  type MotionTokens,
} from "../../components/lib/motion-tokens";
import { Popover } from "../../components/popover/popover";
import "../../components/foundation.css";

function ClaudeLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.25c.55 0 1 .45 1 1v4.38l2.2-3.79a1 1 0 1 1 1.73 1l-2.2 3.8 3.8-2.2a1 1 0 1 1 1 1.73l-3.79 2.2H20a1 1 0 1 1 0 2h-4.38l3.79 2.2a1 1 0 1 1-1 1.73l-3.8-2.2 2.2 3.8a1 1 0 1 1-1.73 1l-2.2-3.79V20a1 1 0 1 1-2 0v-4.38l-2.2 3.79a1 1 0 1 1-1.73-1l2.2-3.8-3.8 2.2a1 1 0 1 1-1-1.73l3.79-2.2H4a1 1 0 1 1 0-2h4.38l-3.79-2.2a1 1 0 1 1 1-1.73l3.8 2.2-2.2-3.8a1 1 0 1 1 1.73-1l2.2 3.79V3.25c0-.55.45-1 1-1Z" />
    </svg>
  );
}

function OpenAiLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.2 10.02a5.36 5.36 0 0 0-.46-4.4 5.42 5.42 0 0 0-5.84-2.6A5.36 5.36 0 0 0 10.87 1a5.42 5.42 0 0 0-5.17 3.74 5.36 5.36 0 0 0-3.58 2.6 5.42 5.42 0 0 0 .67 6.36 5.36 5.36 0 0 0 .46 4.4 5.42 5.42 0 0 0 5.84 2.6A5.36 5.36 0 0 0 13.13 23a5.42 5.42 0 0 0 5.17-3.74 5.36 5.36 0 0 0 3.58-2.6 5.42 5.42 0 0 0-.68-6.64ZM13.13 21.5a3.9 3.9 0 0 1-2.5-.91l.12-.07 4.16-2.4a.68.68 0 0 0 .34-.59v-5.86l1.76 1.02a.06.06 0 0 1 .03.05v4.85a3.92 3.92 0 0 1-3.91 3.91ZM4.6 17.86a3.9 3.9 0 0 1-.47-2.62l.12.07 4.16 2.4a.68.68 0 0 0 .68 0l5.07-2.93v2.03a.06.06 0 0 1-.02.05l-4.2 2.43a3.92 3.92 0 0 1-5.34-1.43ZM3.5 8.66a3.9 3.9 0 0 1 2.04-1.72v4.94a.68.68 0 0 0 .34.59l5.07 2.93-1.76 1.01a.06.06 0 0 1-.06 0L4.94 14a3.92 3.92 0 0 1-1.44-5.34Zm14.43 3.36-5.08-2.93 1.76-1.01a.06.06 0 0 1 .06 0l4.19 2.42a3.92 3.92 0 0 1-.61 7.06v-4.95a.68.68 0 0 0-.32-.59Zm1.75-2.63-.12-.07-4.16-2.4a.68.68 0 0 0-.68 0L9.65 9.85V7.82a.06.06 0 0 1 .03-.05l4.19-2.42a3.92 3.92 0 0 1 5.81 4.04ZM8.69 13.02l-1.76-1.02a.06.06 0 0 1-.03-.05V7.1a3.92 3.92 0 0 1 6.42-3l-.12.07-4.16 2.4a.68.68 0 0 0-.35.59v5.86Zm.96-2.06L12 9.6l2.35 1.36v2.71L12 15.03l-2.35-1.36v-2.71Z" />
    </svg>
  );
}

function GeminiLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2c.35 4.95 5.05 9.65 10 10-4.95.35-9.65 5.05-10 10-.35-4.95-5.05-9.65-10-10 4.95-.35 9.65-5.05 10-10Z" />
    </svg>
  );
}

export type AiComposerEffort = string;
export type AiComposerVariant = "elevated" | "bordered";
export type AiComposerMenuSide = "top" | "bottom" | "auto";

export interface AiComposerModel {
  id: string;
  label: string;
  description?: string;
  badge?: string;
  icon?: ReactNode;
  supportsThinking?: boolean;
  disabled?: boolean;
}

export interface AiComposerEffortOption {
  value: AiComposerEffort;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface AiComposerAttachment {
  id: string;
  name: string;
  kind?: "file" | "image" | "code" | "link";
  size?: number;
  mimeType?: string;
  previewUrl?: string;
  meta?: string;
  file?: File;
}

export interface AiComposerAttachmentAction {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
}

export interface AiComposerTool {
  id: string;
  label: string;
  description?: string;
  command?: string;
  icon?: ReactNode;
  badge?: string;
  disabled?: boolean;
}

export interface AiComposerCommand {
  id: string;
  command: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  promptTemplate?: string;
  toolId?: string;
  badge?: string;
}

export interface AiComposerMention {
  id: string;
  handle: string;
  label: string;
  description?: string;
  kind?: "file" | "folder" | "docs" | "agent" | "context";
  icon?: ReactNode;
  meta?: string;
}

export interface AiComposerSubmitPayload {
  prompt: string;
  model: AiComposerModel | undefined;
  effort: AiComposerEffort;
  attachments: AiComposerAttachment[];
  activeTools: AiComposerTool[];
  mentions: AiComposerMention[];
}

export interface AiPromptComposerProps
  extends Omit<ComponentPropsWithoutRef<"section">, "onSubmit" | "defaultValue"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
  disabled?: boolean;

  models?: readonly AiComposerModel[];
  model?: string;
  defaultModel?: string;
  onModelChange?: (modelId: string, model: AiComposerModel) => void;

  effortOptions?: readonly AiComposerEffortOption[];
  effort?: AiComposerEffort;
  defaultEffort?: AiComposerEffort;
  onEffortChange?: (effort: AiComposerEffort) => void;
  showEffort?: boolean;

  attachments?: readonly AiComposerAttachment[];
  defaultAttachments?: readonly AiComposerAttachment[];
  onAttachmentsChange?: (attachments: AiComposerAttachment[]) => void;
  onFilesAdded?: (files: File[]) => void;
  accept?: string;
  allowAttachments?: boolean;
  attachmentActions?: readonly AiComposerAttachmentAction[];

  tools?: readonly AiComposerTool[];
  activeToolIds?: readonly string[];
  defaultActiveToolIds?: readonly string[];
  onActiveToolsChange?: (toolIds: string[]) => void;
  showToolsPopover?: boolean;

  commands?: readonly AiComposerCommand[];
  onCommandSelect?: (command: AiComposerCommand) => void;

  mentions?: readonly AiComposerMention[];
  selectedMentions?: readonly AiComposerMention[];
  defaultSelectedMentions?: readonly AiComposerMention[];
  onMentionsChange?: (mentions: AiComposerMention[]) => void;

  showMic?: boolean;
  isListening?: boolean;
  defaultListening?: boolean;
  onListeningChange?: (listening: boolean) => void;
  onMicClick?: () => void;
  micLabel?: string;

  /** Custom Tailwind classes applied to compact text-bearing toolbar triggers (Tools, Model). */
  controlClassName?: string;
  /** Custom Tailwind classes applied to compact icon-only toolbar buttons (+, Mic, Send/Stop). */
  iconButtonClassName?: string;
  /** Shows the inner field focus border on mouse/pointer click. Defaults to false. */
  focusRingOnPointer?: boolean;

  menuSide?: AiComposerMenuSide;
  variant?: AiComposerVariant;
  isGenerating?: boolean;
  onSubmit?: (payload: AiComposerSubmitPayload) => void | Promise<void>;
  onStop?: () => void;
  submitLabel?: string;
  stopLabel?: string;

  header?: ReactNode;
  footer?: ReactNode;
  toolbarStart?: ReactNode;
  toolbarEnd?: ReactNode;
  ariaLabel?: string;
}

type TriggerKind = "command" | "mention";

interface InlineTrigger {
  kind: TriggerKind;
  query: string;
  start: number;
  end: number;
}

interface TriggerItem {
  id: string;
  kind: TriggerKind;
  title: string;
  token: string;
  description?: string;
  badge?: string;
  icon: ReactNode;
  active?: boolean;
  command?: AiComposerCommand;
  mention?: AiComposerMention;
}

export const DEFAULT_COMPOSER_MODELS: readonly AiComposerModel[] = [
  {
    id: "claude-sonnet-4.5",
    label: "Claude Sonnet 4.5",
    description: "Balanced speed and reasoning",
    badge: "Default",
    icon: <ClaudeLogo />,
    supportsThinking: true,
  },
  {
    id: "claude-opus-4.1",
    label: "Claude Opus 4.1",
    description: "Deep architecture & complex code",
    badge: "Pro",
    icon: <ClaudeLogo />,
    supportsThinking: true,
  },
  {
    id: "gpt-5",
    label: "GPT-5",
    description: "Multi-step reasoning & tool orchestration",
    badge: "OpenAI",
    icon: <OpenAiLogo />,
    supportsThinking: true,
  },
  {
    id: "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    description: "Instant drafts and quick edits",
    badge: "Fast",
    icon: <GeminiLogo />,
    supportsThinking: false,
  },
];

export const DEFAULT_COMPOSER_EFFORTS: readonly AiComposerEffortOption[] = [
  {
    value: "off",
    label: "Off",
    description: "Direct response without extra reasoning",
  },
  {
    value: "low",
    label: "Low",
    description: "Light sanity check before answering",
  },
  {
    value: "medium",
    label: "Medium",
    description: "Balanced multi-step reasoning",
  },
  {
    value: "high",
    label: "High",
    description: "Deep exploration and edge-case verification",
  },
];

export const DEFAULT_COMPOSER_TOOLS: readonly AiComposerTool[] = [
  {
    id: "web-search",
    label: "Web Search",
    command: "web",
    description: "Search live documentation and recent releases",
    icon: <Globe />,
  },
  {
    id: "code-interpreter",
    label: "Code Runner",
    command: "code",
    description: "Run snippets and inspect data outputs",
    icon: <Terminal />,
  },
  {
    id: "deep-research",
    label: "Deep Research",
    command: "research",
    description: "Synthesize multi-source technical briefs",
    icon: <Search />,
  },
  {
    id: "canvas",
    label: "Canvas",
    command: "canvas",
    description: "Open a side-by-side editable artifact",
    icon: <Wand2 />,
  },
];

export const DEFAULT_COMPOSER_COMMANDS: readonly AiComposerCommand[] = [
  {
    id: "cmd-summarize",
    command: "summarize",
    label: "Summarize",
    description: "Distill key decisions and action items",
    icon: <FileText />,
    promptTemplate: "Summarize the key takeaways and action items from ",
  },
  {
    id: "cmd-refactor",
    command: "refactor",
    label: "Refactor",
    description: "Improve clarity, types, and edge-case safety",
    icon: <Code2 />,
    promptTemplate: "Refactor this code for clarity and type safety: ",
  },
  {
    id: "cmd-explain",
    command: "explain",
    label: "Explain",
    description: "Break down behavior step by step",
    icon: <Sparkles />,
    promptTemplate: "Explain step by step how this works: ",
  },
];

export const DEFAULT_COMPOSER_MENTIONS: readonly AiComposerMention[] = [
  {
    id: "ctx-workspace",
    handle: "workspace",
    label: "Workspace",
    description: "Active project structure and conventions",
    kind: "folder",
    icon: <FolderGit2 />,
    meta: "Repo",
  },
  {
    id: "ctx-foundation",
    handle: "foundation.css",
    label: "foundation.css",
    description: "Surface, radius, and motion CSS tokens",
    kind: "file",
    icon: <FileCode2 />,
    meta: "Styles",
  },
  {
    id: "ctx-design",
    handle: "design-system",
    label: "Design System",
    description: "Concentric radii & surface hierarchy rules",
    kind: "docs",
    icon: <FileText />,
    meta: "Docs",
  },
  {
    id: "ctx-terminal",
    handle: "terminal",
    label: "Terminal output",
    description: "Latest build and test diagnostics",
    kind: "context",
    icon: <Terminal />,
    meta: "Live",
  },
];

function formatFileSize(bytes?: number): string | undefined {
  if (bytes === undefined || !Number.isFinite(bytes)) return undefined;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function detectInlineTrigger(text: string, caretIndex: number): InlineTrigger | null {
  const safeCaret = Math.max(0, Math.min(caretIndex, text.length));
  let start = safeCaret;
  while (start > 0 && !/\s/.test(text[start - 1] ?? "")) {
    start -= 1;
  }
  let end = safeCaret;
  while (end < text.length && !/\s/.test(text[end] ?? "")) {
    end += 1;
  }
  if (safeCaret <= start) return null;
  const fullToken = text.slice(start, end);
  if (fullToken.startsWith("/") && fullToken.length <= 32) {
    return { kind: "command", query: text.slice(start + 1, safeCaret), start, end };
  }
  if (fullToken.startsWith("@") && fullToken.length <= 40) {
    return { kind: "mention", query: text.slice(start + 1, safeCaret), start, end };
  }
  return null;
}

function attachmentIcon(attachment: AiComposerAttachment) {
  if (attachment.kind === "image" || attachment.mimeType?.startsWith("image/")) {
    return <ImageIcon className="size-3.5 text-[var(--text-secondary)]" aria-hidden="true" />;
  }
  if (attachment.kind === "link") {
    return <Link2 className="size-3.5 text-[var(--text-secondary)]" aria-hidden="true" />;
  }
  if (attachment.kind === "code") {
    return <FileCode2 className="size-3.5 text-[var(--text-secondary)]" aria-hidden="true" />;
  }
  return <FileText className="size-3.5 text-[var(--text-secondary)]" aria-hidden="true" />;
}

const EFFORT_PARTICLES = [
  { id: "p0", left: 12, top: 68, size: 3, dx: 14, dy: -8, duration: 1.35, delay: 0, threshold: 0.15 },
  { id: "p1", left: 26, top: 36, size: 2.5, dx: 16, dy: 6, duration: 1.15, delay: 0.2, threshold: 0.2 },
  { id: "p2", left: 38, top: 72, size: 3.5, dx: 18, dy: -9, duration: 1.25, delay: 0.45, threshold: 0.3 },
  { id: "p3", left: 48, top: 44, size: 2.5, dx: 15, dy: -6, duration: 1.05, delay: 0.1, threshold: 0.45 },
  { id: "p4", left: 58, top: 74, size: 4, dx: 20, dy: -10, duration: 1.2, delay: 0.35, threshold: 0.55 },
  { id: "p5", left: 66, top: 30, size: 3, dx: 18, dy: 7, duration: 0.95, delay: 0.6, threshold: 0.6 },
  { id: "p6", left: 74, top: 66, size: 3.5, dx: 22, dy: -9, duration: 1.1, delay: 0.15, threshold: 0.72 },
  { id: "p7", left: 82, top: 42, size: 3, dx: 18, dy: -8, duration: 0.9, delay: 0.5, threshold: 0.8 },
  { id: "p8", left: 88, top: 70, size: 4, dx: 14, dy: -10, duration: 1.0, delay: 0.25, threshold: 0.9 },
  { id: "p9", left: 52, top: 58, size: 3, dx: 24, dy: -5, duration: 0.85, delay: 0.7, threshold: 0.92 },
] as const;

function EffortIntensitySlider({
  options,
  valueIndex,
  onSelectIndex,
  reduceMotion,
}: {
  options: readonly AiComposerEffortOption[];
  valueIndex: number;
  onSelectIndex: (index: number) => void;
  reduceMotion: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLButtonElement>(null);
  const { tokens } = useMotionSnapshot();
  const [isDragging, setIsDragging] = useState(false);

  const maxIndex = Math.max(1, options.length - 1);
  const clampedIndex = Math.min(maxIndex, Math.max(0, valueIndex));
  const targetRatio = options.length > 1 ? clampedIndex / maxIndex : 0;

  const motionRatio = useMotionValue(targetRatio);

  useEffect(() => {
    if (reduceMotion) {
      motionRatio.jump(targetRatio);
      return;
    }
    const controls = animate(
      motionRatio,
      targetRatio,
      isDragging
        ? { type: "spring" as const, stiffness: 600, damping: 42, mass: 0.25 }
        : tokens.spring.snappy,
    );
    return () => controls.stop();
  }, [isDragging, motionRatio, reduceMotion, targetRatio, tokens.spring.snappy]);

  const thumbLeft = useTransform(
    motionRatio,
    (r) => `calc(${r * 100}% - ${r * 20}px)`,
  );
  const fillWidth = useTransform(
    motionRatio,
    (r) => `calc(${r * 100}% + ${(1 - r) * 20}px)`,
  );

  const commitFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const usable = Math.max(1, rect.width - 20);
    const raw = (clientX - rect.left - 10) / usable;
    const clamped = Math.min(1, Math.max(0, raw));
    const nextIdx = Math.round(clamped * maxIndex);
    if (options[nextIdx]?.disabled) return;
    if (nextIdx !== clampedIndex) onSelectIndex(nextIdx);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    commitFromClientX(event.clientX);
    thumbRef.current?.focus();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    commitFromClientX(event.clientX);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      nextIdx = Math.min(maxIndex, clampedIndex + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      nextIdx = Math.max(0, clampedIndex - 1);
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = maxIndex;
    }
    if (nextIdx === null) return;
    event.preventDefault();
    if (!options[nextIdx]?.disabled) onSelectIndex(nextIdx);
  };

  const activeOption = options[clampedIndex];
  const isIgnited = targetRatio > 0;
  const glowStrength = isIgnited
    ? `0 0 ${Math.round(6 + targetRatio * 12)}px rgba(249, 115, 22, ${(0.18 + targetRatio * 0.34).toFixed(2)})`
    : "none";

  return (
    <div className="flex flex-col gap-1.5 select-none">
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ boxShadow: glowStrength }}
        className="relative h-5 w-full touch-none cursor-pointer overflow-hidden rounded-full bg-[var(--surface-muted)] shadow-[inset_0_0_0_1px_var(--border)] transition-shadow duration-300"
      >
        {/* Rail fill matching the 20px thumb height */}
        <motion.div
          style={{ width: fillWidth }}
          className="absolute inset-y-0 left-0 overflow-hidden rounded-full will-change-[width]"
        >
          {isIgnited ? (
            <>
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: 0.35 + targetRatio * 0.65,
                  background:
                    "linear-gradient(90deg, #fbbf24 0%, #f97316 52%, #ef4444 100%)",
                }}
              />

              {/* Animated flame shimmer wave */}
              {!reduceMotion ? (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-[200%]"
                  style={{
                    opacity: 0.25 + targetRatio * 0.55,
                    background:
                      "radial-gradient(28% 95% at 15% 65%, rgba(254,243,199,0.85), transparent 72%), radial-gradient(32% 110% at 45% 50%, rgba(253,186,116,0.75), transparent 70%), radial-gradient(28% 95% at 75% 60%, rgba(254,215,170,0.85), transparent 72%)",
                  }}
                  animate={{
                    x: ["0%", "25%", "0%"],
                    scaleY: [1, 1.18, 0.96, 1.12, 1],
                  }}
                  transition={{
                    duration: Math.max(0.85, 1.9 - targetRatio * 0.95),
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              ) : null}

              {/* Rising ember spark particles */}
              {!reduceMotion ? (
                <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                  {EFFORT_PARTICLES.map((particle) => {
                    if (targetRatio < particle.threshold) return null;
                    return (
                      <motion.span
                        key={particle.id}
                        className="absolute rounded-full bg-amber-100 shadow-[0_0_6px_rgba(255,237,213,0.95)]"
                        style={{
                          left: `${particle.left}%`,
                          top: `${particle.top}%`,
                          width: particle.size,
                          height: particle.size,
                        }}
                        animate={{
                          x: [0, particle.dx * (0.65 + targetRatio * 0.5)],
                          y: [0, particle.dy * (0.7 + targetRatio * 0.4)],
                          opacity: [0, 0.95, 0],
                          scale: [0.55, 1.2, 0.3],
                        }}
                        transition={{
                          duration: particle.duration / (0.85 + targetRatio * 0.45),
                          delay: particle.delay,
                          repeat: Infinity,
                          ease: "easeOut",
                        }}
                      />
                    );
                  })}
                </div>
              ) : null}
            </>
          ) : (
            <div className="absolute inset-0 bg-[var(--surface-muted)]" />
          )}
        </motion.div>

        {/* Tactile stop dots centered inside the 20px rail */}
        {options.map((option, index) => {
          const stepRatio = options.length > 1 ? index / maxIndex : 0;
          const isReached = index <= clampedIndex;
          return (
            <span
              key={option.value}
              aria-hidden="true"
              style={{
                left: `calc(${stepRatio * 100}% + ${(0.5 - stepRatio) * 20}px)`,
              }}
              className={[
                "pointer-events-none absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-200",
                isReached && isIgnited
                  ? "bg-white/60"
                  : "bg-[var(--text-secondary)]/35",
              ].join(" ")}
            />
          );
        })}

        {/* 20px circular thumb matching the 20px rail height */}
        <motion.button
          ref={thumbRef}
          type="button"
          role="slider"
          aria-label="Thinking effort"
          aria-valuemin={0}
          aria-valuemax={maxIndex}
          aria-valuenow={clampedIndex}
          aria-valuetext={activeOption?.label ?? ""}
          onKeyDown={handleKeyDown}
          style={{ left: thumbLeft }}
          animate={{
            scale: isDragging && !reduceMotion ? 0.92 : 1,
          }}
          transition={reduceMotion ? { duration: 0 } : tokens.spring.snappy}
          className={[
            "absolute top-0 z-10 grid size-5 place-items-center rounded-full border shadow-[0_1px_4px_rgba(0,0,0,0.28)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]",
            isIgnited
              ? "border-amber-200/80 bg-white text-orange-600"
              : "border-[var(--border)] bg-[var(--text)] text-[var(--surface)]",
          ].join(" ")}
        >
          {targetRatio >= 0.85 ? (
            <Flame className="size-2.5 fill-current" aria-hidden="true" />
          ) : null}
        </motion.button>
      </div>

      {/* Interactive step labels aligned to thumb centers */}
      <div className="relative h-4 w-full">
        {options.map((option, index) => {
          const stepRatio = options.length > 1 ? index / maxIndex : 0;
          const active = index === clampedIndex;
          return (
            <button
              key={option.value}
              type="button"
              disabled={option.disabled}
              onClick={() => onSelectIndex(index)}
              style={{
                left: `calc(${stepRatio * 100}% + ${(0.5 - stepRatio) * 20}px)`,
              }}
              className={[
                "absolute top-0 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-0.5 text-[10px] leading-none transition-colors outline-none focus-visible:text-[var(--focus)]",
                active
                  ? "font-semibold text-[var(--text)]"
                  : "font-medium text-[var(--text-secondary)] hover:text-[var(--text)]",
              ].join(" ")}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface TextSegmentEntry {
  node: Text;
  start: number;
  end: number;
}

function isEditorIgnoredNode(node: Node): boolean {
  return node instanceof HTMLElement && node.dataset.editorIgnore === "true";
}

function collectEditableTextNodes(root: HTMLElement): TextSegmentEntry[] {
  const entries: TextSegmentEntry[] = [];
  let offset = 0;

  const walk = (node: Node) => {
    if (isEditorIgnoredNode(node)) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const textNode = node as Text;
      const len = textNode.data.length;
      entries.push({ node: textNode, start: offset, end: offset + len });
      offset += len;
      return;
    }
    const children = node.childNodes;
    for (let i = 0; i < children.length; i += 1) {
      walk(children[i]!);
    }
  };

  walk(root);
  return entries;
}

function resolveDomPointToOffset(
  root: HTMLElement,
  targetNode: Node,
  targetOffset: number,
  entries: TextSegmentEntry[],
): number | null {
  if (!root.contains(targetNode)) return null;

  if (targetNode.nodeType === Node.TEXT_NODE) {
    const found = entries.find((entry) => entry.node === targetNode);
    if (found) {
      return found.start + Math.min(targetOffset, found.node.data.length);
    }
    return null;
  }

  // Element node: sum text length before targetOffset child index
  let total = 0;
  let resolved = false;

  const walk = (node: Node) => {
    if (resolved || isEditorIgnoredNode(node)) return;
    if (node === targetNode) {
      const limit = Math.min(targetOffset, node.childNodes.length);
      for (let i = 0; i < limit; i += 1) {
        walk(node.childNodes[i]!);
      }
      resolved = true;
      return;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      total += (node as Text).data.length;
      return;
    }
    for (let i = 0; i < node.childNodes.length; i += 1) {
      walk(node.childNodes[i]!);
      if (resolved) return;
    }
  };

  walk(root);
  return total;
}

function isNodeInsideTokenPill(node: Node | null): boolean {
  if (!node) return false;
  const el = node instanceof HTMLElement ? node : node.parentElement;
  return Boolean(el?.closest('[data-inline-anchor="true"], [data-token-pill="true"]'));
}

function readSelectionOffsets(
  root: HTMLElement,
): { start: number; end: number; insidePill: boolean } | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const entries = collectEditableTextNodes(root);
  const a = resolveDomPointToOffset(root, selection.anchorNode!, selection.anchorOffset, entries);
  const f = resolveDomPointToOffset(root, selection.focusNode!, selection.focusOffset, entries);
  if (a === null || f === null) return null;
  return {
    start: Math.min(a, f),
    end: Math.max(a, f),
    insidePill: isNodeInsideTokenPill(selection.focusNode),
  };
}

function restoreSelectionOffsets(
  root: HTMLElement,
  start: number,
  end: number,
  preferInsidePill = true,
) {
  const selection = window.getSelection();
  if (!selection) return;
  const entries = collectEditableTextNodes(root);
  const range = document.createRange();

  if (entries.length === 0) {
    range.setStart(root, 0);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }

  const totalLen = entries[entries.length - 1]!.end;
  const clampedStart = Math.max(0, Math.min(start, totalLen));
  const clampedEnd = Math.max(clampedStart, Math.min(end, totalLen));

  // Collapsed caret placed OUTSIDE the right edge of a token pill
  if (clampedStart === clampedEnd && !preferInsidePill) {
    const endingPillIndex = entries.findIndex(
      (entry) => entry.end === clampedStart && isNodeInsideTokenPill(entry.node),
    );
    if (endingPillIndex !== -1) {
      const nextOutside = entries
        .slice(endingPillIndex + 1)
        .find((entry) => !isNodeInsideTokenPill(entry.node));
      if (nextOutside) {
        range.setStart(nextOutside.node, 0);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        return;
      }
      // Pill is at the very end of the editor: place caret directly after it in root
      range.setStart(root, root.childNodes.length);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      return;
    }
  }

  const locate = (target: number): { node: Text; offset: number } => {
    for (const entry of entries) {
      if (target <= entry.end) {
        return { node: entry.node, offset: Math.max(0, target - entry.start) };
      }
    }
    const last = entries[entries.length - 1]!;
    return { node: last.node, offset: last.node.data.length };
  };

  const s = locate(clampedStart);
  const e = locate(clampedEnd);
  range.setStart(s.node, s.offset);
  range.setEnd(e.node, e.offset);
  selection.removeAllRanges();
  selection.addRange(range);
}

interface ClosingTriggerSlot {
  start: number;
  end: number;
  kind: TriggerKind;
  items: readonly TriggerItem[];
  highlightedIndex: number;
}

interface EditorCharacterItem {
  id: number;
  value: string;
  isNew: boolean;
  delay: number;
}

function diffCharacterItems(
  previousItems: readonly EditorCharacterItem[],
  nextText: string,
  startNextId: number,
  reduceMotion: boolean,
): { items: EditorCharacterItem[]; nextId: number } {
  const previousChars = previousItems.map((item) => item.value);
  const nextChars = Array.from(nextText);
  const prevLen = previousChars.length;
  const nextLen = nextChars.length;

  // Guard huge pastes from quadratic DP work
  if (prevLen * nextLen > 40_000) {
    let nextId = startNextId;
    const items = nextChars.map((ch) => ({
      id: nextId++,
      value: ch,
      isNew: false,
      delay: 0,
    }));
    return { items, nextId };
  }

  const dp = Array.from({ length: prevLen + 1 }, () => new Uint16Array(nextLen + 1));
  for (let i = prevLen - 1; i >= 0; i -= 1) {
    for (let j = nextLen - 1; j >= 0; j -= 1) {
      dp[i]![j] =
        previousChars[i] === nextChars[j]
          ? dp[i + 1]![j + 1]! + 1
          : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }

  const items: EditorCharacterItem[] = [];
  let nextId = startNextId;
  let i = 0;
  let j = 0;
  let insertionIndex = 0;

  while (j < nextLen) {
    if (i < prevLen && previousChars[i] === nextChars[j]) {
      items.push({ ...previousItems[i]!, isNew: false, delay: 0 });
      i += 1;
      j += 1;
    } else if (i < prevLen && dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      i += 1;
    } else {
      items.push({
        id: nextId++,
        value: nextChars[j]!,
        isNew: !reduceMotion,
        delay: reduceMotion ? 0 : Math.min(insertionIndex * 25, 250),
      });
      j += 1;
      insertionIndex += 1;
    }
  }

  return { items, nextId };
}

function renderAnimatedSlice(
  items: readonly EditorCharacterItem[],
  onSettle: (id: number) => void,
  keyPrefix: string,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let buffer = "";
  let bufferKey = -1;

  const flush = () => {
    if (!buffer) return;
    nodes.push(<span key={`${keyPrefix}-t-${bufferKey}`}>{buffer}</span>);
    buffer = "";
    bufferKey = -1;
  };

  for (const item of items) {
    if (item.isNew && !/\s/.test(item.value)) {
      flush();
      nodes.push(
        <span
          key={`${keyPrefix}-c-${item.id}`}
          onAnimationEnd={() => onSettle(item.id)}
          style={{ animationDelay: item.delay ? `${item.delay}ms` : undefined }}
          className="inline-block animate-[rhoe-input-character-reveal_var(--textarea-character-duration,var(--duration-reveal))_var(--ease-enter)_both] will-change-[transform,opacity] motion-reduce:inline motion-reduce:animate-none motion-reduce:transform-none motion-reduce:will-change-auto"
        >
          {item.value}
        </span>,
      );
    } else {
      if (bufferKey === -1) bufferKey = item.id;
      buffer += item.value;
    }
  }
  flush();
  return nodes;
}

function renderStyledAnimatedText(
  items: readonly EditorCharacterItem[],
  knownTokens: Set<string>,
  onSettle: (id: number) => void,
  keyPrefix: string,
): ReactNode[] {
  if (items.length === 0) return [];
  const groups: Array<{ isSpace: boolean; chars: EditorCharacterItem[] }> = [];
  for (const item of items) {
    const isSpace = /\s/.test(item.value);
    const last = groups[groups.length - 1];
    if (last && last.isSpace === isSpace) {
      last.chars.push(item);
    } else {
      groups.push({ isSpace, chars: [item] });
    }
  }

  return groups.map((group, idx) => {
    if (group.isSpace) {
      return (
        <span key={`${keyPrefix}-sp-${idx}`}>
          {group.chars.map((c) => c.value).join("")}
        </span>
      );
    }
    const word = group.chars.map((c) => c.value).join("");
    const isKnown =
      word.length > 1 &&
      (word.startsWith("@") || word.startsWith("/")) &&
      knownTokens.has(word.toLowerCase());
    if (isKnown) {
      return (
        <span
          key={`${keyPrefix}-tok-${idx}`}
          data-token-pill="true"
          className="rounded-[6px] bg-[var(--surface-muted)] px-1 py-0.5 text-[var(--focus)]"
        >
          {renderAnimatedSlice(group.chars, onSettle, `${keyPrefix}-tok-${idx}`)}
        </span>
      );
    }
    return (
      <span key={`${keyPrefix}-w-${idx}`}>
        {renderAnimatedSlice(group.chars, onSettle, `${keyPrefix}-w-${idx}`)}
      </span>
    );
  });
}

function InlineTriggerList({
  kind,
  items,
  highlightedIndex,
  listboxId,
  instanceId,
  reduceMotion,
  tokens,
  onHighlight,
  onSelect,
  onClose,
}: {
  kind: TriggerKind;
  items: readonly TriggerItem[];
  highlightedIndex: number;
  listboxId: string;
  instanceId: string;
  reduceMotion: boolean;
  tokens: MotionTokens;
  onHighlight: (index: number) => void;
  onSelect: (item: TriggerItem) => void;
  onClose: () => void;
}) {
  const listScrollRef = useRef<HTMLDivElement>(null);
  const safeIdx = Math.min(highlightedIndex, Math.max(0, items.length - 1));

  useEffect(() => {
    const container = listScrollRef.current;
    const activeItem = items[safeIdx];
    if (!container || !activeItem) return;
    const el = container.querySelector<HTMLElement>(
      `#${CSS.escape(`${listboxId}-opt-${activeItem.id}`)}`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [items, listboxId, safeIdx]);

  return (
    <div
      role="listbox"
      id={listboxId}
      aria-label={kind === "command" ? "Slash commands and tools" : "Context mentions"}
      className="flex flex-col"
    >
      <div className="flex items-center justify-between gap-2 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          {kind === "command" ? (
            <>
              <Wand2 className="size-3.5 text-[var(--focus)]" aria-hidden="true" />
              <span>Tools &amp; commands</span>
            </>
          ) : (
            <>
              <AtSign className="size-3.5 text-[var(--focus)]" aria-hidden="true" />
              <span>Add context</span>
            </>
          )}
        </span>
        <Button
          type="button"
          variant="text"
          tone="secondary"
          size="small"
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClose}
          className="h-5 px-1.5 text-[11px]"
        >
          Esc
        </Button>
      </div>

      <LayoutGroup id={`${instanceId}-trigger-list`}>
        <div ref={listScrollRef} className="max-h-[220px] overflow-y-auto py-0.5">
          {items.map((item, index) => {
            const isHighlighted = index === safeIdx;
            return (
              <button
                key={item.id}
                id={`${listboxId}-opt-${item.id}`}
                type="button"
                role="option"
                aria-selected={isHighlighted}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => onHighlight(index)}
                onClick={() => onSelect(item)}
                className="relative flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-item)] px-2 py-2 text-left text-xs transition-colors outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
              >
                {isHighlighted ? (
                  <motion.span
                    layoutId={`${instanceId}-trigger-pill`}
                    transition={reduceMotion ? { duration: 0 } : tokens.spring.taut}
                    className="absolute inset-0 rounded-[var(--radius-item)] bg-[var(--surface)]"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="relative z-10 grid size-7 shrink-0 place-items-center rounded-[var(--radius-subtle)] border border-[var(--border)] bg-[var(--canvas)] text-[var(--text-secondary)] [&>svg]:size-3.5">
                  {item.icon}
                </span>
                <span className="relative z-10 min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold text-[var(--text)]">
                      {item.title}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      {item.token}
                    </span>
                  </span>
                  {item.description ? (
                    <span className="mt-0.5 block truncate text-[11px] text-[var(--text-secondary)]">
                      {item.description}
                    </span>
                  ) : null}
                </span>
                {item.active ? (
                  <Check className="relative z-10 size-3.5 shrink-0 text-[var(--focus)]" aria-hidden="true" />
                ) : item.badge ? (
                  <span className="relative z-10 shrink-0 rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}

export function AiPromptComposer({
  value,
  defaultValue = "",
  onValueChange,
  placeholder = "Ask anything, type / for tools or @ for context...",
  minRows = 2,
  maxRows = 7,
  disabled = false,
  models = DEFAULT_COMPOSER_MODELS,
  model,
  defaultModel,
  onModelChange,
  effortOptions = DEFAULT_COMPOSER_EFFORTS,
  effort,
  defaultEffort = "medium",
  onEffortChange,
  showEffort = true,
  attachments,
  defaultAttachments = [],
  onAttachmentsChange,
  onFilesAdded,
  accept,
  allowAttachments = true,
  attachmentActions,
  tools = DEFAULT_COMPOSER_TOOLS,
  activeToolIds,
  defaultActiveToolIds = [],
  onActiveToolsChange,
  showToolsPopover = true,
  commands = DEFAULT_COMPOSER_COMMANDS,
  onCommandSelect,
  mentions = DEFAULT_COMPOSER_MENTIONS,
  selectedMentions,
  defaultSelectedMentions = [],
  onMentionsChange,
  showMic = true,
  isListening,
  defaultListening = false,
  onListeningChange,
  onMicClick,
  micLabel = "Voice input",
  controlClassName = "h-8 px-2.5 text-xs gap-1.5",
  iconButtonClassName = "h-8 w-8 p-0",
  focusRingOnPointer = false,
  menuSide = "top",
  variant = "elevated",
  isGenerating = false,
  onSubmit,
  onStop,
  submitLabel = "Send prompt",
  stopLabel = "Stop generating",
  header,
  footer,
  toolbarStart,
  toolbarEnd,
  ariaLabel = "AI prompt composer",
  className,
  ...sectionProps
}: AiPromptComposerProps) {
  const instanceId = useId();
  const listboxId = `${instanceId}-trigger-listbox`;
  const chipGroupId = `${instanceId}-chips`;
  const placeholderId = `${instanceId}-placeholder`;
  const { preset, tokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const rootRef = useRef<HTMLElement>(null);
  const editorAreaRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const triggerPopoverRef = useRef<HTMLSpanElement>(null);
  const pendingSelectionRef = useRef<{
    start: number;
    end: number;
    insidePill?: boolean;
  } | null>(null);
  const suppressSelectionSyncRef = useRef(false);
  const isComposingRef = useRef(false);
  const closingTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const [internalPrompt, setInternalPrompt] = useState(defaultValue);
  const currentPrompt = value !== undefined ? value : internalPrompt;

  const [characterState, setCharacterState] = useState<{
    value: string;
    items: EditorCharacterItem[];
    nextId: number;
  }>(() => ({
    value: currentPrompt,
    items: Array.from(currentPrompt).map((ch, idx) => ({
      id: idx,
      value: ch,
      isNew: false,
      delay: 0,
    })),
    nextId: currentPrompt.length,
  }));

  if (characterState.value !== currentPrompt) {
    const diffed = diffCharacterItems(
      characterState.items,
      currentPrompt,
      characterState.nextId,
      reduceMotion,
    );
    setCharacterState({
      value: currentPrompt,
      items: diffed.items,
      nextId: diffed.nextId,
    });
  }

  const settleCharacter = useCallback((charId: number) => {
    setCharacterState((prev) => {
      if (!prev.items.some((item) => item.id === charId && item.isNew)) return prev;
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === charId ? { ...item, isNew: false, delay: 0 } : item,
        ),
      };
    });
  }, []);

  const [internalModelId, setInternalModelId] = useState(
    () => defaultModel ?? models[0]?.id ?? "",
  );
  const currentModelId = model !== undefined ? model : internalModelId;
  const activeModel = useMemo(
    () => models.find((item) => item.id === currentModelId) ?? models[0],
    [currentModelId, models],
  );

  const [internalEffort, setInternalEffort] = useState<AiComposerEffort>(
    () => defaultEffort ?? effortOptions[0]?.value ?? "medium",
  );
  const currentEffort = effort !== undefined ? effort : internalEffort;
  const activeEffortIndex = useMemo(() => {
    const found = effortOptions.findIndex((item) => item.value === currentEffort);
    return found >= 0 ? found : 0;
  }, [currentEffort, effortOptions]);
  const activeEffortOption = effortOptions[activeEffortIndex] ?? effortOptions[0];

  const [internalAttachments, setInternalAttachments] = useState<AiComposerAttachment[]>(
    () => [...defaultAttachments],
  );
  const currentAttachments = attachments !== undefined ? attachments : internalAttachments;

  const [internalToolIds, setInternalToolIds] = useState<string[]>(
    () => [...defaultActiveToolIds],
  );
  const currentToolIds = activeToolIds !== undefined ? activeToolIds : internalToolIds;

  const [internalMentions, setInternalMentions] = useState<AiComposerMention[]>(
    () => [...defaultSelectedMentions],
  );
  const currentMentions = selectedMentions !== undefined ? selectedMentions : internalMentions;

  const [internalListening, setInternalListening] = useState(defaultListening);
  const currentListening = isListening !== undefined ? isListening : internalListening;

  const [caretIndex, setCaretIndex] = useState(currentPrompt.length);
  const [caretInsidePill, setCaretInsidePill] = useState(true);
  const [hasRangeSelection, setHasRangeSelection] = useState(false);
  const [isEditorFocused, setIsEditorFocused] = useState(false);
  const [dismissedTriggerStart, setDismissedTriggerStart] = useState<number | null>(null);
  const [prevOpenSlot, setPrevOpenSlot] = useState<ClosingTriggerSlot | null>(null);
  const [closingSlot, setClosingSlot] = useState<ClosingTriggerSlot | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [toolsPopoverOpen, setToolsPopoverOpen] = useState(false);
  const [modelPopoverOpen, setModelPopoverOpen] = useState(false);
  const [referenceDrawerOpen, setReferenceDrawerOpen] = useState(false);
  const [referenceValue, setReferenceValue] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      if (closingTimerRef.current !== null) {
        window.clearTimeout(closingTimerRef.current);
      }
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  const updatePrompt = useCallback((next: string) => {
    if (value === undefined) setInternalPrompt(next);
    onValueChange?.(next);
  }, [onValueChange, value]);

  const updateAttachments = useCallback((next: AiComposerAttachment[]) => {
    if (attachments === undefined) setInternalAttachments(next);
    onAttachmentsChange?.(next);
  }, [attachments, onAttachmentsChange]);

  const updateToolIds = useCallback((next: string[]) => {
    if (activeToolIds === undefined) setInternalToolIds(next);
    onActiveToolsChange?.(next);
  }, [activeToolIds, onActiveToolsChange]);

  const updateMentions = useCallback((next: AiComposerMention[]) => {
    if (selectedMentions === undefined) setInternalMentions(next);
    onMentionsChange?.(next);
  }, [onMentionsChange, selectedMentions]);

  const handleModelSelect = useCallback((selected: AiComposerModel) => {
    if (selected.disabled) return;
    if (model === undefined) setInternalModelId(selected.id);
    onModelChange?.(selected.id, selected);
    setAnnouncement(`Model changed to ${selected.label}`);
  }, [model, onModelChange]);

  const handleEffortSelect = useCallback((option: AiComposerEffortOption) => {
    if (option.disabled) return;
    if (effort === undefined) setInternalEffort(option.value);
    onEffortChange?.(option.value);
    setAnnouncement(`Thinking effort set to ${option.label}`);
  }, [effort, onEffortChange]);

  const toggleTool = useCallback((toolId: string) => {
    const target = tools.find((item) => item.id === toolId);
    if (!target || target.disabled) return;
    const exists = currentToolIds.includes(toolId);
    const next = exists
      ? currentToolIds.filter((id) => id !== toolId)
      : [...currentToolIds, toolId];
    updateToolIds(next);
    setAnnouncement(`${target.label} ${exists ? "disabled" : "enabled"}`);
  }, [currentToolIds, tools, updateToolIds]);

  const handleMicToggle = useCallback(() => {
    if (disabled) return;
    onMicClick?.();
    const next = !currentListening;
    if (isListening === undefined) setInternalListening(next);
    onListeningChange?.(next);
    setAnnouncement(next ? "Voice input listening" : "Voice input stopped");
  }, [currentListening, disabled, isListening, onListeningChange, onMicClick]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;
    onFilesAdded?.(fileArray);

    const added: AiComposerAttachment[] = fileArray.map((file, index) => {
      const isImage = file.type.startsWith("image/");
      const previewUrl = isImage ? URL.createObjectURL(file) : undefined;
      if (previewUrl) createdUrlsRef.current.add(previewUrl);
      return {
        id: `att-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        kind: isImage ? "image" : "file",
        size: file.size,
        mimeType: file.type,
        previewUrl,
        file,
      };
    });

    updateAttachments([...currentAttachments, ...added]);
    setAnnouncement(
      added.length === 1
        ? `Attached ${added[0]?.name}`
        : `Attached ${added.length} files`,
    );
  }, [currentAttachments, onFilesAdded, updateAttachments]);

  const removeAttachment = useCallback((attachmentId: string) => {
    const removed = currentAttachments.find((item) => item.id === attachmentId);
    if (removed?.previewUrl && createdUrlsRef.current.has(removed.previewUrl)) {
      URL.revokeObjectURL(removed.previewUrl);
      createdUrlsRef.current.delete(removed.previewUrl);
    }
    updateAttachments(currentAttachments.filter((item) => item.id !== attachmentId));
    if (removed) setAnnouncement(`Removed attachment ${removed.name}`);
  }, [currentAttachments, updateAttachments]);

  const addReferenceAttachment = useCallback(() => {
    const trimmed = referenceValue.trim();
    if (!trimmed) return;
    const isUrl = /^https?:\/\//i.test(trimmed);
    const item: AiComposerAttachment = {
      id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: isUrl ? trimmed.replace(/^https?:\/\//i, "").slice(0, 42) : trimmed,
      kind: isUrl ? "link" : "code",
      meta: isUrl ? "URL" : "Snippet",
    };
    updateAttachments([...currentAttachments, item]);
    setReferenceValue("");
    setReferenceDrawerOpen(false);
    setAnnouncement(`Added reference ${item.name}`);
    requestAnimationFrame(() => editorRef.current?.focus());
  }, [currentAttachments, referenceValue, updateAttachments]);

  const removeMention = useCallback((mentionId: string) => {
    const removed = currentMentions.find((item) => item.id === mentionId);
    updateMentions(currentMentions.filter((item) => item.id !== mentionId));
    if (removed) setAnnouncement(`Removed context @${removed.handle}`);
  }, [currentMentions, updateMentions]);

  const syncSelectionState = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const offsets = readSelectionOffsets(editor);
    if (!offsets) return;
    setCaretIndex(offsets.start);
    setHasRangeSelection(offsets.start !== offsets.end);
    const nextTrigger = detectInlineTrigger(currentPrompt, offsets.start);
    if (!nextTrigger) {
      setCaretInsidePill(false);
      setDismissedTriggerStart(null);
    } else if (offsets.start < nextTrigger.end) {
      setCaretInsidePill(true);
    } else {
      setCaretInsidePill(offsets.insidePill);
    }
  }, [currentPrompt]);

  const rawTrigger = useMemo(
    () => (
      disabled || !isEditorFocused || hasRangeSelection || !caretInsidePill
        ? null
        : detectInlineTrigger(currentPrompt, caretIndex)
    ),
    [caretIndex, caretInsidePill, currentPrompt, disabled, hasRangeSelection, isEditorFocused],
  );

  const activeTrigger = useMemo(() => {
    if (!rawTrigger) return null;
    if (dismissedTriggerStart === rawTrigger.start) return null;
    return rawTrigger;
  }, [dismissedTriggerStart, rawTrigger]);

  const triggerItems = useMemo<TriggerItem[]>(() => {
    if (!activeTrigger) return [];
    const needle = activeTrigger.query.trim().toLowerCase();
    const fullTokenLower = currentPrompt
      .slice(activeTrigger.start, activeTrigger.end)
      .trim()
      .toLowerCase();

    if (activeTrigger.kind === "command") {
      const toolCommands: TriggerItem[] = tools
        .filter((tool) => !tool.disabled)
        .map((tool) => ({
          id: `tool-${tool.id}`,
          kind: "command" as const,
          title: tool.label,
          token: `/${tool.command ?? tool.id}`,
          description: tool.description,
          badge: currentToolIds.includes(tool.id) ? "Active" : tool.badge ?? "Tool",
          icon: tool.icon ?? <Wand2 />,
          active: currentToolIds.includes(tool.id),
          command: {
            id: `tool-${tool.id}`,
            command: tool.command ?? tool.id,
            label: tool.label,
            description: tool.description,
            icon: tool.icon,
            toolId: tool.id,
          },
        }));

      const promptCommands: TriggerItem[] = commands.map((cmd) => ({
        id: `cmd-${cmd.id}`,
        kind: "command" as const,
        title: cmd.label,
        token: `/${cmd.command}`,
        description: cmd.description,
        badge: cmd.badge ?? "Prompt",
        icon: cmd.icon ?? <Sparkles />,
        active: fullTokenLower === `/${cmd.command.toLowerCase()}`,
        command: cmd,
      }));

      const allCommands = [...toolCommands, ...promptCommands];
      const hasExactCommandMatch = Boolean(
        needle && allCommands.some((item) => item.token.toLowerCase() === fullTokenLower),
      );
      if (!needle || hasExactCommandMatch) return allCommands;

      return allCommands.filter((item) => (
        item.title.toLowerCase().includes(needle)
        || item.token.toLowerCase().includes(needle)
        || (item.description?.toLowerCase().includes(needle) ?? false)
      ));
    }

    const allMentions = mentions.map<TriggerItem>((item) => {
      const inlineSelected = fullTokenLower === `@${item.handle.toLowerCase()}`;
      const stripAdded = currentMentions.some((m) => m.id === item.id);
      const isSelected = inlineSelected || stripAdded;
      return {
        id: `mention-${item.id}`,
        kind: "mention" as const,
        title: item.label,
        token: `@${item.handle}`,
        description: item.description,
        badge: inlineSelected ? "Selected" : stripAdded ? "Added" : item.meta,
        icon: item.icon ?? <AtSign />,
        active: isSelected,
        mention: item,
      };
    });

    const hasExactMentionMatch = Boolean(
      needle && allMentions.some((item) => item.token.toLowerCase() === fullTokenLower),
    );
    if (!needle || hasExactMentionMatch) return allMentions;

    return allMentions.filter((item) => (
      item.title.toLowerCase().includes(needle)
      || item.token.toLowerCase().includes(needle)
      || (item.description?.toLowerCase().includes(needle) ?? false)
    ));
  }, [activeTrigger, commands, currentMentions, currentPrompt, currentToolIds, mentions, tools]);

  const safeHighlightIndex = triggerItems.length > 0
    ? Math.min(highlightedIndex, triggerItems.length - 1)
    : 0;

  const [closingEndOverride, setClosingEndOverride] = useState<{
    start: number;
    end: number;
  } | null>(null);

  const selectTriggerItem = useCallback((item: TriggerItem) => {
    if (!activeTrigger) return;
    const before = currentPrompt.slice(0, activeTrigger.start);
    const after = currentPrompt.slice(activeTrigger.end);
    const spacer = after.startsWith(" ") || after.startsWith("\n") ? "" : " ";

    if (item.kind === "command" && item.command) {
      const cmd = item.command;
      onCommandSelect?.(cmd);

      if (cmd.toolId) {
        toggleTool(cmd.toolId);
        const tokenCore = `/${cmd.command}`;
        const tokenText = `${tokenCore}${spacer}`;
        const joined = `${before}${tokenText}${after}`;
        const nextCaret = before.length + tokenText.length;

        setClosingEndOverride({
          start: activeTrigger.start,
          end: activeTrigger.start + tokenCore.length,
        });
        pendingSelectionRef.current = { start: nextCaret, end: nextCaret, insidePill: false };
        updatePrompt(joined);
        setDismissedTriggerStart(null);
        setHighlightedIndex(0);
        setCaretIndex(nextCaret);
        setCaretInsidePill(false);
        setHasRangeSelection(false);
        return;
      }

      const insertion = cmd.promptTemplate ?? `/${cmd.command}${spacer}`;
      const joined = `${before}${insertion}${after.startsWith(" ") ? after.slice(1) : after}`;
      const nextCaret = before.length + insertion.length;

      setClosingEndOverride({
        start: activeTrigger.start,
        end: activeTrigger.start,
      });
      pendingSelectionRef.current = { start: nextCaret, end: nextCaret, insidePill: false };
      updatePrompt(joined);
      setDismissedTriggerStart(null);
      setHighlightedIndex(0);
      setCaretIndex(nextCaret);
      setCaretInsidePill(false);
      setHasRangeSelection(false);
      return;
    }

    if (item.kind === "mention" && item.mention) {
      const mention = item.mention;
      const tokenCore = `@${mention.handle}`;
      const tokenText = `${tokenCore}${spacer}`;
      const nextText = `${before}${tokenText}${after}`;
      const nextCaret = before.length + tokenText.length;

      setClosingEndOverride({
        start: activeTrigger.start,
        end: activeTrigger.start + tokenCore.length,
      });
      pendingSelectionRef.current = { start: nextCaret, end: nextCaret, insidePill: false };
      updatePrompt(nextText);
      setDismissedTriggerStart(null);
      setHighlightedIndex(0);
      setCaretIndex(nextCaret);
      setCaretInsidePill(false);
      setHasRangeSelection(false);
      setAnnouncement(`Selected context @${mention.handle}`);
    }
  }, [
    activeTrigger,
    currentPrompt,
    onCommandSelect,
    toggleTool,
    updatePrompt,
  ]);

  const activeToolsList = useMemo(
    () => tools.filter((tool) => currentToolIds.includes(tool.id)),
    [currentToolIds, tools],
  );

  const inlineResolvedMentions = useMemo(() => {
    if (!currentPrompt) return [];
    const tokensInPrompt = new Set(
      (currentPrompt.match(/(?:^|\s)(@[^\s]+)/g) ?? []).map((match) => match.trim().toLowerCase()),
    );
    return mentions.filter((item) => tokensInPrompt.has(`@${item.handle.toLowerCase()}`));
  }, [currentPrompt, mentions]);

  const canSubmit = !disabled && !isGenerating && (
    currentPrompt.trim().length > 0
    || currentAttachments.length > 0
    || currentMentions.length > 0
  );

  const handleSubmit = useCallback(() => {
    if (disabled) return;
    if (isGenerating) {
      onStop?.();
      return;
    }
    if (!canSubmit) return;

    const mergedMentions = [...currentMentions];
    for (const inlineMention of inlineResolvedMentions) {
      if (!mergedMentions.some((existing) => existing.id === inlineMention.id)) {
        mergedMentions.push(inlineMention);
      }
    }

    const payload: AiComposerSubmitPayload = {
      prompt: currentPrompt.trim(),
      model: activeModel,
      effort: currentEffort,
      attachments: [...currentAttachments],
      activeTools: [...activeToolsList],
      mentions: mergedMentions,
    };

    void onSubmit?.(payload);
    if (value === undefined) {
      setInternalPrompt("");
      setCaretIndex(0);
    }
  }, [
    activeModel,
    activeToolsList,
    canSubmit,
    currentAttachments,
    currentEffort,
    currentMentions,
    currentPrompt,
    disabled,
    inlineResolvedMentions,
    isGenerating,
    onStop,
    onSubmit,
    value,
  ]);

  const applyPromptEdit = useCallback(
    (nextText: string, nextCaretStart: number, nextCaretEnd = nextCaretStart) => {
      const nextTrigger = detectInlineTrigger(nextText, nextCaretStart);
      const justTypedTriggerChar =
        nextCaretStart > 0 &&
        (nextText[nextCaretStart - 1] === "@" || nextText[nextCaretStart - 1] === "/");
      const nextInside = Boolean(nextTrigger) && (caretInsidePill || justTypedTriggerChar || nextCaretStart < (nextTrigger?.end ?? 0));

      pendingSelectionRef.current = {
        start: nextCaretStart,
        end: nextCaretEnd,
        insidePill: nextInside,
      };
      setCaretInsidePill(nextInside);
      setDismissedTriggerStart(null);
      setHighlightedIndex(0);
      setCaretIndex(nextCaretStart);
      setHasRangeSelection(nextCaretStart !== nextCaretEnd);
      updatePrompt(nextText);
    },
    [caretInsidePill, updatePrompt],
  );

  const dismissActiveTrigger = useCallback(() => {
    if (!activeTrigger) return;
    setDismissedTriggerStart(activeTrigger.start);
  }, [activeTrigger]);

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;

    if (activeTrigger && triggerItems.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setHighlightedIndex((index) => (index + 1) % triggerItems.length);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setHighlightedIndex((index) => (index - 1 + triggerItems.length) % triggerItems.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        const chosen = triggerItems[safeHighlightIndex];
        if (chosen) selectTriggerItem(chosen);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        dismissActiveTrigger();
        return;
      }
      if (
        event.key === "ArrowRight" &&
        !event.shiftKey &&
        !hasRangeSelection &&
        caretIndex === activeTrigger.end
      ) {
        // Step cursor outside the right edge of the pill background, still touching it, closing the popover
        event.preventDefault();
        pendingSelectionRef.current = {
          start: caretIndex,
          end: caretIndex,
          insidePill: false,
        };
        setCaretInsidePill(false);
        return;
      }
    }

    // From outside right edge of a token pill, pressing ArrowLeft steps back inside its background and re-opens the popover
    if (
      event.key === "ArrowLeft" &&
      !event.shiftKey &&
      !hasRangeSelection &&
      !caretInsidePill
    ) {
      const adjacentTrigger = detectInlineTrigger(currentPrompt, caretIndex);
      if (adjacentTrigger && adjacentTrigger.end === caretIndex) {
        event.preventDefault();
        pendingSelectionRef.current = {
          start: caretIndex,
          end: caretIndex,
          insidePill: true,
        };
        setDismissedTriggerStart(null);
        setCaretInsidePill(true);
        return;
      }
    }

    if (event.key === "Escape" && referenceDrawerOpen) {
      event.preventDefault();
      setReferenceDrawerOpen(false);
      return;
    }

    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (event.shiftKey) {
        const editor = editorRef.current;
        const offsets = (editor && readSelectionOffsets(editor)) ?? {
          start: caretIndex,
          end: caretIndex,
        };
        const nextText =
          currentPrompt.slice(0, offsets.start) + "\n" + currentPrompt.slice(offsets.end);
        applyPromptEdit(nextText, offsets.start + 1);
      } else {
        handleSubmit();
      }
    }
  };

  const nativeBeforeInputHandlerRef = useRef<(event: InputEvent) => void>(() => {});

  useLayoutEffect(() => {
    nativeBeforeInputHandlerRef.current = (event: InputEvent) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      if (isComposingRef.current || !event.cancelable) return;

      const editor = editorRef.current;
      if (!editor) return;

      const inputType = event.inputType;
      const offsets = readSelectionOffsets(editor) ?? { start: caretIndex, end: caretIndex };
      const { start, end } = offsets;

      if (inputType === "insertText" || inputType === "insertReplacementText") {
        const inserted = event.data ?? "";
        event.preventDefault();
        const nextText = currentPrompt.slice(0, start) + inserted + currentPrompt.slice(end);
        applyPromptEdit(nextText, start + inserted.length);
        return;
      }

      if (inputType === "insertLineBreak" || inputType === "insertParagraph") {
        event.preventDefault();
        const nextText = currentPrompt.slice(0, start) + "\n" + currentPrompt.slice(end);
        applyPromptEdit(nextText, start + 1);
        return;
      }

      if (
        inputType === "deleteContentBackward" ||
        inputType === "deleteWordBackward" ||
        inputType === "deleteSoftLineBackward"
      ) {
        event.preventDefault();
        if (start !== end) {
          const nextText = currentPrompt.slice(0, start) + currentPrompt.slice(end);
          applyPromptEdit(nextText, start);
          return;
        }
        if (start === 0) return;
        let deleteFrom = start - 1;
        if (inputType === "deleteWordBackward") {
          const left = currentPrompt.slice(0, start);
          const match = left.match(/(?:\S+\s*|\s+)$/);
          deleteFrom = match ? start - match[0].length : 0;
        } else if (inputType === "deleteSoftLineBackward") {
          const lastNewline = currentPrompt.lastIndexOf("\n", start - 1);
          deleteFrom = lastNewline === -1 ? 0 : lastNewline + 1;
        }
        const nextText = currentPrompt.slice(0, deleteFrom) + currentPrompt.slice(end);
        applyPromptEdit(nextText, deleteFrom);
        return;
      }

      if (inputType === "deleteContentForward" || inputType === "deleteWordForward") {
        event.preventDefault();
        if (start !== end) {
          const nextText = currentPrompt.slice(0, start) + currentPrompt.slice(end);
          applyPromptEdit(nextText, start);
          return;
        }
        if (end >= currentPrompt.length) return;
        let deleteTo = end + 1;
        if (inputType === "deleteWordForward") {
          const right = currentPrompt.slice(end);
          const match = right.match(/^(?:\s*\S+|\s+)/);
          deleteTo = match ? end + match[0].length : currentPrompt.length;
        }
        const nextText = currentPrompt.slice(0, start) + currentPrompt.slice(deleteTo);
        applyPromptEdit(nextText, start);
        return;
      }

      if (inputType === "deleteByCut") {
        event.preventDefault();
        if (start === end) return;
        const nextText = currentPrompt.slice(0, start) + currentPrompt.slice(end);
        applyPromptEdit(nextText, start);
      }
    };
  }, [applyPromptEdit, caretIndex, currentPrompt, disabled]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const listener = (event: InputEvent) => nativeBeforeInputHandlerRef.current(event);
    editor.addEventListener("beforeinput", listener);
    return () => editor.removeEventListener("beforeinput", listener);
  }, []);

  const handleEditorFallbackInput = () => {
    if (isComposingRef.current) return;
    const editor = editorRef.current;
    if (!editor) return;
    const entries = collectEditableTextNodes(editor);
    const domText = entries.map((entry) => entry.node.data).join("");
    if (domText === currentPrompt) return;
    const offsets = readSelectionOffsets(editor) ?? { start: domText.length, end: domText.length };
    applyPromptEdit(domText, offsets.start, offsets.end);
  };

  const handleEditorPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const files = event.clipboardData?.files;
    if (allowAttachments && files && files.length > 0) {
      event.preventDefault();
      event.stopPropagation();
      addFiles(files);
      return;
    }
    const text = event.clipboardData?.getData("text/plain");
    if (text === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const normalized = text.replace(/\r\n/g, "\n");
    const editor = editorRef.current;
    const offsets = (editor && readSelectionOffsets(editor)) ?? { start: caretIndex, end: caretIndex };
    const nextText = currentPrompt.slice(0, offsets.start) + normalized + currentPrompt.slice(offsets.end);
    applyPromptEdit(nextText, offsets.start + normalized.length);
  };

  const handleEditorCut = (event: ClipboardEvent<HTMLDivElement>) => {
    const editor = editorRef.current;
    if (!editor) return;
    const offsets = readSelectionOffsets(editor);
    if (!offsets || offsets.start === offsets.end) return;
    event.preventDefault();
    const selectedText = currentPrompt.slice(offsets.start, offsets.end);
    event.clipboardData?.setData("text/plain", selectedText);
    const nextText = currentPrompt.slice(0, offsets.start) + currentPrompt.slice(offsets.end);
    applyPromptEdit(nextText, offsets.start);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    if (disabled || !allowAttachments) return;
    if (event.dataTransfer.files?.length) {
      addFiles(event.dataTransfer.files);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLElement>) => {
    if (disabled || !allowAttachments) return;
    const files = event.clipboardData?.files;
    if (files && files.length > 0) {
      event.preventDefault();
      addFiles(files);
    }
  };

  const attachmentMenuItems = useMemo<DropdownMenuItem[]>(() => {
    const defaults: DropdownMenuItem[] = [
      {
        value: "upload-file",
        label: "Upload file",
        icon: <Paperclip />,
        onSelect: () => fileInputRef.current?.click(),
      },
      {
        value: "attach-image",
        label: "Attach image",
        icon: <ImageIcon />,
        onSelect: () => imageInputRef.current?.click(),
      },
      {
        value: "add-reference",
        label: "Add URL or snippet",
        icon: <Link2 />,
        onSelect: () => {
          setReferenceDrawerOpen(true);
          requestAnimationFrame(() => referenceInputRef.current?.focus());
        },
      },
    ];

    const extras: DropdownMenuItem[] = (attachmentActions ?? []).map((action) => ({
      value: action.id,
      label: action.label,
      icon: action.icon ?? <Plus />,
      onSelect: action.onSelect,
    }));

    return [...defaults, ...extras];
  }, [attachmentActions]);

  const shouldShowEffort = showEffort && activeModel?.supportsThinking !== false && effortOptions.length > 0;
  const modelTriggerLabel = useMemo(() => {
    if (!activeModel) return "Model";
    if (!shouldShowEffort || !activeEffortOption || currentEffort === "off") {
      return activeModel.label;
    }
    return `${activeModel.label} · ${activeEffortOption.label}`;
  }, [activeEffortOption, activeModel, currentEffort, shouldShowEffort]);

  const modelTriggerNode = useMemo(() => {
    if (!activeModel) return "Model";
    return (
      <span className="inline-flex items-center gap-1.5">
        {activeModel.icon ? (
          <span
            className="grid shrink-0 place-items-center text-[var(--text-secondary)] [&>svg]:size-3.5"
            aria-hidden="true"
          >
            {activeModel.icon}
          </span>
        ) : null}
        <span>{modelTriggerLabel}</span>
      </span>
    );
  }, [activeModel, modelTriggerLabel]);

  const hasContextStrip =
    currentAttachments.length > 0
    || currentMentions.length > 0
    || activeToolsList.length > 0;

  const triggerPopoverOpen = Boolean(activeTrigger && triggerItems.length > 0);
  const triggerStartIndex = activeTrigger?.start ?? null;
  const activeOptionId = triggerPopoverOpen && triggerItems[safeHighlightIndex]
    ? `${listboxId}-opt-${triggerItems[safeHighlightIndex].id}`
    : undefined;

  const isWaitingForOtherClose = Boolean(
    closingSlot && activeTrigger && closingSlot.start !== activeTrigger.start,
  );

  // Automatically retain the closing Popover slot on ANY close path, and queue A->B handoffs so A closes before B opens
  if (triggerPopoverOpen && activeTrigger) {
    if (prevOpenSlot && prevOpenSlot.start !== activeTrigger.start && !reduceMotion) {
      // Switching directly from token A to token B: close A first, then B opens once A settles
      const start = Math.min(prevOpenSlot.start, currentPrompt.length);
      const end = Math.max(start, Math.min(prevOpenSlot.end, currentPrompt.length));
      setPrevOpenSlot(null);
      setClosingSlot({ ...prevOpenSlot, start, end });
    } else if (!isWaitingForOtherClose) {
      if (
        !prevOpenSlot ||
        prevOpenSlot.start !== activeTrigger.start ||
        prevOpenSlot.end !== activeTrigger.end ||
        prevOpenSlot.kind !== activeTrigger.kind ||
        prevOpenSlot.items !== triggerItems ||
        prevOpenSlot.highlightedIndex !== safeHighlightIndex
      ) {
        setPrevOpenSlot({
          start: activeTrigger.start,
          end: activeTrigger.end,
          kind: activeTrigger.kind,
          items: triggerItems,
          highlightedIndex: safeHighlightIndex,
        });
      }
      if (closingSlot !== null && closingSlot.start === activeTrigger.start) {
        setClosingSlot(null);
      }
      if (closingEndOverride !== null) {
        setClosingEndOverride(null);
      }
    }
  } else if (prevOpenSlot !== null) {
    const start = Math.min(prevOpenSlot.start, currentPrompt.length);
    const rawEnd =
      closingEndOverride && closingEndOverride.start === prevOpenSlot.start
        ? closingEndOverride.end
        : prevOpenSlot.end;
    const end = Math.max(start, Math.min(rawEnd, currentPrompt.length));
    setPrevOpenSlot(null);
    if (closingEndOverride !== null) setClosingEndOverride(null);
    if (!reduceMotion) {
      setClosingSlot({
        ...prevOpenSlot,
        start,
        end,
      });
    }
  }

  useEffect(() => {
    if (!closingSlot) return;
    if (closingTimerRef.current !== null) {
      window.clearTimeout(closingTimerRef.current);
    }
    const closeMs = isWaitingForOtherClose
      ? Math.max(200, Math.round(tokens.spring.smooth.visualDuration * 1000))
      : Math.max(260, Math.round(tokens.spring.smooth.visualDuration * 1500));
    closingTimerRef.current = window.setTimeout(() => {
      closingTimerRef.current = null;
      setClosingSlot(null);
    }, closeMs);
    return () => {
      if (closingTimerRef.current !== null) {
        window.clearTimeout(closingTimerRef.current);
        closingTimerRef.current = null;
      }
    };
  }, [closingSlot, isWaitingForOtherClose, tokens.spring.smooth.visualDuration]);

  const knownInlineTokens = useMemo(() => {
    const set = new Set<string>();
    for (const item of mentions) {
      set.add(`@${item.handle.toLowerCase()}`);
    }
    for (const tool of tools) {
      if (!tool.disabled) set.add(`/${(tool.command ?? tool.id).toLowerCase()}`);
    }
    for (const cmd of commands) {
      set.add(`/${cmd.command.toLowerCase()}`);
    }
    return set;
  }, [commands, mentions, tools]);

  useEffect(() => {
    if (!triggerPopoverOpen || triggerStartIndex === null) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerPopoverRef.current?.contains(target)) return;
      if (editorRef.current?.contains(target)) return;
      dismissActiveTrigger();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [dismissActiveTrigger, triggerPopoverOpen, triggerStartIndex]);

  // Keep caret & activeTrigger synced whenever selection moves inside contenteditable
  useEffect(() => {
    const onSelectionChange = () => {
      const editor = editorRef.current;
      if (!editor || document.activeElement !== editor) return;
      if (isComposingRef.current || suppressSelectionSyncRef.current) return;
      syncSelectionState();
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, [syncSelectionState]);

  // Restore exact character-offset caret after React reconciles edits or inline Popover wrapping
  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor || isComposingRef.current) return;
    let rafId = 0;
    const applyRestore = (start: number, end: number, inside: boolean) => {
      suppressSelectionSyncRef.current = true;
      restoreSelectionOffsets(editor, start, end, inside);
      rafId = requestAnimationFrame(() => {
        suppressSelectionSyncRef.current = false;
      });
    };
    if (pendingSelectionRef.current) {
      const { start, end, insidePill } = pendingSelectionRef.current;
      pendingSelectionRef.current = null;
      if (document.activeElement !== editor) {
        editor.focus({ preventScroll: true });
      }
      applyRestore(start, end, insidePill ?? caretInsidePill);
    } else if (document.activeElement === editor && !hasRangeSelection) {
      applyRestore(caretIndex, caretIndex, caretInsidePill);
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [caretIndex, caretInsidePill, closingSlot, currentPrompt, hasRangeSelection, triggerPopoverOpen]);

  const panelSpring = reduceMotion ? { duration: 0 } : tokens.spring.smooth;

  return (
    <section
      ref={rootRef}
      {...sectionProps}
      aria-label={ariaLabel}
      className={["relative w-full min-w-0", className].filter(Boolean).join(" ")}
      onDragEnter={(event) => {
        event.preventDefault();
        if (!disabled && allowAttachments) setIsDragOver(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled && allowAttachments) setIsDragOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsDragOver(false);
        }
      }}
      onDrop={handleDrop}
      onPaste={handlePaste}
    >
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      {allowAttachments ? (
        <>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={accept}
            className="hidden"
            tabIndex={-1}
            onChange={(event) => {
              if (event.currentTarget.files) addFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
          <input
            ref={imageInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            tabIndex={-1}
            onChange={(event) => {
              if (event.currentTarget.files) addFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
        </>
      ) : null}

      {/* Main Composer Surface */}
      <div
        className={[
          "relative flex w-full flex-col gap-1.5 rounded-[var(--radius-overlay)] border p-2.5 transition-[border-color,box-shadow,background-color] duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
          variant === "elevated"
            ? "border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-resting)]"
            : "border-[var(--border)] bg-[var(--canvas)] shadow-[var(--shadow-control)]",
          isDragOver && "border-[var(--focus)] bg-[color-mix(in_srgb,var(--surface)_90%,var(--focus))]",
          disabled && "opacity-60",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {header ? (
          <div className="px-1.5 pt-0.5">{header}</div>
        ) : null}

        {/* Active Attachments, Context Mentions, and Enabled Tool Chips */}
        <AnimatePresence initial={false}>
          {hasContextStrip ? (
            <motion.div
              key="context-strip"
              id={chipGroupId}
              initial={reduceMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={panelSpring}
              className="overflow-hidden"
            >
              <LayoutGroup id={`${instanceId}-chips-group`}>
                <div className="flex flex-wrap items-center gap-1.5 px-1.5 pt-1">
                  <AnimatePresence initial={false} mode="popLayout">
                    {currentAttachments.map((item) => (
                      <motion.div
                        key={item.id}
                        layout={!reduceMotion}
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                        transition={panelSpring}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--canvas)] py-1 pr-1 pl-2 text-xs text-[var(--text)] shadow-[var(--shadow-control)]"
                      >
                        {item.previewUrl ? (
                          <img
                            src={item.previewUrl}
                            alt=""
                            className="size-5 shrink-0 rounded-[var(--radius-subtle)] object-cover"
                          />
                        ) : (
                          attachmentIcon(item)
                        )}
                        <span className="max-w-[10rem] truncate font-medium">
                          {item.name}
                        </span>
                        {item.size !== undefined ? (
                          <span className="text-[10px] text-[var(--text-secondary)]">
                            {formatFileSize(item.size)}
                          </span>
                        ) : item.meta ? (
                          <span className="text-[10px] text-[var(--text-secondary)]">
                            {item.meta}
                          </span>
                        ) : null}
                        <Button
                          type="button"
                          variant="text"
                          tone="secondary"
                          size="small"
                          icon={<X className="size-3" />}
                          aria-label={`Remove ${item.name}`}
                          className="h-5 w-5 rounded-full p-0"
                          onClick={() => removeAttachment(item.id)}
                        />
                      </motion.div>
                    ))}

                    {currentMentions.map((item) => (
                      <motion.div
                        key={`ctx-${item.id}`}
                        layout={!reduceMotion}
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                        transition={panelSpring}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--canvas)] py-0.5 pr-1 pl-2.5 text-xs text-[var(--text)]"
                      >
                        <span className="text-[var(--focus)] [&>svg]:size-3.5" aria-hidden="true">
                          {item.icon ?? <AtSign />}
                        </span>
                        <span className="font-medium">@{item.handle}</span>
                        <Button
                          type="button"
                          variant="text"
                          tone="secondary"
                          size="small"
                          icon={<X className="size-3" />}
                          aria-label={`Remove context ${item.label}`}
                          className="h-[18px] w-[18px] rounded-full p-0"
                          onClick={() => removeMention(item.id)}
                        />
                      </motion.div>
                    ))}

                    {activeToolsList.map((tool) => (
                      <motion.div
                        key={`active-tool-${tool.id}`}
                        layout={!reduceMotion}
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                        transition={panelSpring}
                      >
                        <Badge
                          variant="filled"
                          tone="neutral"
                          size="medium"
                          icon={tool.icon}
                          className="gap-1.5 pr-[5px]"
                        >
                          <span>{tool.label}</span>
                          <Button
                            type="button"
                            variant="text"
                            tone="secondary"
                            size="small"
                            icon={<X className="size-3" />}
                            aria-label={`Disable ${tool.label}`}
                            className="h-[18px] w-[18px] rounded-full p-0 text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--text)_12%,transparent)] hover:text-[var(--text)]"
                            onClick={() => toggleTool(tool.id)}
                          />
                        </Badge>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </LayoutGroup>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Inline Reference / Snippet Drawer (Level 2 height expansion) */}
        <AnimatePresence initial={false}>
          {referenceDrawerOpen ? (
            <motion.div
              key="reference-drawer"
              initial={reduceMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={panelSpring}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--canvas)] p-2">
                <div className="min-w-[12rem] flex-1">
                  <Input
                    ref={referenceInputRef}
                    variant="filled"
                    focusRingOnPointer={focusRingOnPointer}
                    prefixIcon={<Link2 />}
                    placeholder="Paste URL or snippet label (e.g. https://...)"
                    aria-label="Reference URL or snippet"
                    value={referenceValue}
                    onValueChange={setReferenceValue}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addReferenceAttachment();
                      } else if (event.key === "Escape") {
                        event.preventDefault();
                        setReferenceDrawerOpen(false);
                      }
                    }}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="filled"
                    tone="primary"
                    size="small"
                    className="h-8 px-3 text-xs"
                    disabled={!referenceValue.trim()}
                    onClick={addReferenceAttachment}
                  >
                    Attach
                  </Button>
                  <Button
                    type="button"
                    variant="text"
                    tone="secondary"
                    size="small"
                    className="h-8 px-2.5 text-xs"
                    onClick={() => setReferenceDrawerOpen(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Prompt Editor — contenteditable flow where the @ or / token itself expands into a flat Rhoe Popover and smoothly shifts following words */}
        <div ref={editorAreaRef} className="relative w-full min-w-0">
          <span id={placeholderId} className="sr-only">
            {placeholder}
          </span>
          {currentPrompt.length === 0 ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 select-none px-3.5 py-3 text-sm leading-relaxed text-[var(--text-secondary)]"
            >
              {placeholder}
            </span>
          ) : null}

          <div
            ref={editorRef}
            role="combobox"
            aria-label="Prompt message"
            aria-describedby={currentPrompt.length === 0 ? placeholderId : undefined}
            aria-autocomplete="list"
            aria-expanded={triggerPopoverOpen}
            aria-controls={triggerPopoverOpen ? listboxId : undefined}
            aria-activedescendant={activeOptionId}
            aria-disabled={disabled || undefined}
            contentEditable={!disabled}
            suppressContentEditableWarning
            spellCheck
            style={{
              minHeight: `${minRows * 22.75 + 24}px`,
              maxHeight: triggerPopoverOpen || closingSlot ? undefined : `${maxRows * 22.75 + 24}px`,
            }}
            onInput={handleEditorFallbackInput}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
              const editor = editorRef.current;
              if (!editor) return;
              const entries = collectEditableTextNodes(editor);
              const rawText = entries.map((entry) => entry.node.data).join("");
              const offsets = readSelectionOffsets(editor) ?? { start: rawText.length, end: rawText.length };
              applyPromptEdit(rawText, offsets.start, offsets.end);
            }}
            onPaste={handleEditorPaste}
            onCut={handleEditorCut}
            onKeyDown={handleEditorKeyDown}
            onFocus={() => {
              setIsEditorFocused(true);
              syncSelectionState();
            }}
            onBlur={(event) => {
              const nextFocus = event.relatedTarget as Node | null;
              if (nextFocus && triggerPopoverRef.current?.contains(nextFocus)) return;
              setIsEditorFocused(false);
            }}
            onClick={() => {
              syncSelectionState();
            }}
            onKeyUp={(event) => {
              if (
                event.key === "ArrowLeft" ||
                event.key === "ArrowRight" ||
                event.key === "ArrowUp" ||
                event.key === "ArrowDown" ||
                event.key === "Home" ||
                event.key === "End" ||
                event.key === "PageUp" ||
                event.key === "PageDown"
              ) {
                syncSelectionState();
              }
            }}
            className={[
              "w-full min-w-0 rounded-[var(--radius-control)] border border-transparent px-3.5 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words text-[var(--text)] caret-[var(--focus)] transition-colors duration-[var(--duration-fast)] outline-none focus-visible:border-[var(--focus)]",
              focusRingOnPointer ? "focus:border-[var(--focus)]" : "",
              triggerPopoverOpen || closingSlot ? "overflow-visible" : "overflow-y-auto",
              disabled ? "cursor-not-allowed" : "cursor-text",
            ].join(" ")}
          >
            {(() => {
              const charItems = characterState.items;
              const activeSlot =
                isWaitingForOtherClose && closingSlot
                  ? {
                      open: false,
                      start: Math.min(closingSlot.start, charItems.length),
                      end: Math.min(closingSlot.end, charItems.length),
                      kind: closingSlot.kind,
                      items: closingSlot.items,
                      highlightedIndex: closingSlot.highlightedIndex,
                    }
                  : triggerPopoverOpen && activeTrigger
                    ? {
                        open: true,
                        start: activeTrigger.start,
                        end: activeTrigger.end,
                        kind: activeTrigger.kind,
                        items: triggerItems,
                        highlightedIndex: safeHighlightIndex,
                      }
                    : closingSlot
                      ? {
                          open: false,
                          start: Math.min(closingSlot.start, charItems.length),
                          end: Math.min(closingSlot.end, charItems.length),
                          kind: closingSlot.kind,
                          items: closingSlot.items,
                          highlightedIndex: closingSlot.highlightedIndex,
                        }
                      : null;

              if (!activeSlot) {
                return (
                  <>
                    {renderStyledAnimatedText(charItems, knownInlineTokens, settleCharacter, "plain")}
                    {currentPrompt.endsWith("\n") ? <br data-editor-ignore="true" /> : null}
                  </>
                );
              }

              const beforeItems = charItems.slice(0, activeSlot.start);
              const slotText = currentPrompt.slice(activeSlot.start, activeSlot.end);
              const afterItems = charItems.slice(activeSlot.end);

              return (
                <>
                  {renderStyledAnimatedText(beforeItems, knownInlineTokens, settleCharacter, "before")}
                  <span
                    key={`inline-slot-wrap-${activeSlot.start}`}
                    ref={triggerPopoverRef}
                    className="inline-flex align-bottom"
                  >
                    <Popover
                      key={`inline-slot-${activeSlot.start}`}
                      open={activeSlot.open}
                      onOpenChange={(nextOpen) => {
                        if (!nextOpen) dismissActiveTrigger();
                      }}
                      variant="filled"
                      elevation="flat"
                      expandLayout
                      side={menuSide === "bottom" ? "bottom" : "top"}
                      align="start"
                      autoFocus={false}
                      dismissOnOutsideClick={false}
                      ariaLabel={
                        activeSlot.kind === "command"
                          ? "Slash commands and tools"
                          : "Context mentions"
                      }
                      triggerClassName="h-[1.625em] min-h-0 px-1 py-0 text-sm leading-relaxed text-[var(--focus)]"
                      surfaceClassName="rounded-[6px] border-transparent bg-[var(--surface-muted)] shadow-none data-[open]:rounded-[var(--radius-surface)] data-[open]:border-[color-mix(in_srgb,var(--border)_75%,transparent)] data-[open]:!bg-[var(--surface-muted)]"
                      contentClassName="w-[336px] max-w-[min(336px,calc(100vw-32px))] p-1.5"
                      anchorContent={
                        <span data-inline-anchor="true" className="text-[var(--focus)]">
                          {slotText}
                        </span>
                      }
                    >
                      <InlineTriggerList
                        kind={activeSlot.kind}
                        items={activeSlot.items}
                        highlightedIndex={activeSlot.highlightedIndex}
                        listboxId={listboxId}
                        instanceId={instanceId}
                        reduceMotion={reduceMotion}
                        tokens={tokens}
                        onHighlight={setHighlightedIndex}
                        onSelect={selectTriggerItem}
                        onClose={() => {
                          dismissActiveTrigger();
                          editorRef.current?.focus({ preventScroll: true });
                        }}
                      />
                    </Popover>
                  </span>
                  {renderStyledAnimatedText(afterItems, knownInlineTokens, settleCharacter, "after")}
                  {currentPrompt.endsWith("\n") ? <br data-editor-ignore="true" /> : null}
                </>
              );
            })()}
          </div>
        </div>

        {/* Composer Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {allowAttachments ? (
              <DropdownMenu
                label="Attach"
                ariaLabel="Add attachment"
                icon={<Plus />}
                triggerContent="icon"
                variant="filled"
                size="small"
                side={menuSide}
                align="start"
                expandedWidth={210}
                triggerClassName={iconButtonClassName}
                items={attachmentMenuItems}
              />
            ) : null}

            {showToolsPopover && tools.length > 0 ? (
              <Popover
                label={activeToolsList.length > 0 ? `Tools · ${activeToolsList.length}` : "Tools"}
                ariaLabel="Capabilities and tools"
                icon={<SlidersHorizontal />}
                variant="filled"
                size="small"
                side={menuSide}
                align="start"
                triggerClassName={controlClassName}
                open={toolsPopoverOpen}
                onOpenChange={setToolsPopoverOpen}
              >
                <div className="w-[min(19.5rem,calc(100vw-48px))] p-2.5 text-[var(--text)]">
                  <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Tools
                    </span>
                    {activeToolsList.length > 0 ? (
                      <Button
                        type="button"
                        variant="text"
                        tone="secondary"
                        size="small"
                        className="h-5 px-1.5 text-[11px]"
                        onClick={() => updateToolIds([])}
                      >
                        Clear
                      </Button>
                    ) : null}
                  </div>

                  <div className="grid gap-1">
                    {tools.map((tool) => {
                      const active = currentToolIds.includes(tool.id);
                      return (
                        <Button
                          key={tool.id}
                          type="button"
                          variant={active ? "filled" : "text"}
                          tone="secondary"
                          size="small"
                          disabled={tool.disabled}
                          aria-pressed={active}
                          onClick={() => toggleTool(tool.id)}
                          className="h-auto w-full min-w-0 justify-between overflow-hidden rounded-[var(--radius-panel)] px-2.5 py-2 text-left"
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span className="grid shrink-0 place-items-center text-[var(--text-secondary)] [&>svg]:size-3.5" aria-hidden="true">
                              {tool.icon ?? <Wand2 />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold leading-tight text-[var(--text)]">
                                {tool.label}
                              </span>
                              {tool.description ? (
                                <span className="mt-0.5 block truncate text-[11px] font-normal text-[var(--text-secondary)]">
                                  {tool.description}
                                </span>
                              ) : null}
                            </span>
                          </span>
                          {active ? (
                            <Check className="size-3.5 shrink-0 text-[var(--text)]" aria-hidden="true" />
                          ) : null}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </Popover>
            ) : null}

            {toolbarStart}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {toolbarEnd}

            {models.length > 0 && activeModel ? (
              <Popover
                label={modelTriggerNode}
                ariaLabel={`Select model (${modelTriggerLabel})`}
                icon={<ChevronDown />}
                iconPosition="end"
                variant="text"
                size="small"
                side={menuSide}
                align="end"
                triggerClassName={controlClassName}
                open={modelPopoverOpen}
                onOpenChange={setModelPopoverOpen}
              >
                <div className="w-[min(18.5rem,calc(100vw-48px))] p-2.5 text-[var(--text)]">
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                    Model
                  </div>

                  <div className="grid gap-1">
                    {models.map((item) => {
                      const selected = item.id === activeModel.id;
                      return (
                        <Button
                          key={item.id}
                          type="button"
                          variant={selected ? "filled" : "text"}
                          tone={selected ? "secondary" : "primary"}
                          size="small"
                          disabled={item.disabled}
                          aria-pressed={selected}
                          onClick={() => handleModelSelect(item)}
                          className="h-auto w-full min-w-0 justify-between overflow-hidden rounded-[var(--radius-panel)] px-2.5 py-2 text-left"
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span className="grid shrink-0 place-items-center text-[var(--text-secondary)] [&>svg]:size-3.5" aria-hidden="true">
                              {item.icon ?? <Sparkles />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5 text-xs font-semibold leading-tight text-[var(--text)]">
                                <span className="truncate">{item.label}</span>
                                {item.badge ? (
                                  <span className="rounded-full bg-[var(--canvas)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                    {item.badge}
                                  </span>
                                ) : null}
                              </span>
                              {item.description ? (
                                <span className="mt-0.5 block truncate text-[11px] font-normal text-[var(--text-secondary)]">
                                  {item.description}
                                </span>
                              ) : null}
                            </span>
                          </span>
                          {selected ? (
                            <Check className="size-3.5 shrink-0 text-[var(--focus)]" aria-hidden="true" />
                          ) : null}
                        </Button>
                      );
                    })}
                  </div>

                  {shouldShowEffort ? (
                    <div className="mt-2.5 border-t border-[var(--border)] px-2 pt-2.5 pb-0.5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text)]">
                          <Brain className="size-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                          <span>Thinking effort</span>
                        </span>
                        <span
                          className={[
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors",
                            activeEffortIndex >= Math.max(1, effortOptions.length - 1)
                              ? "bg-orange-500/15 text-orange-500"
                              : "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
                          ].join(" ")}
                        >
                          {activeEffortIndex >= Math.max(1, effortOptions.length - 1) ? (
                            <Flame className="size-2.5 fill-current" aria-hidden="true" />
                          ) : null}
                          <span>{activeEffortOption?.label ?? currentEffort}</span>
                        </span>
                      </div>
                      <EffortIntensitySlider
                        options={effortOptions}
                        valueIndex={activeEffortIndex}
                        reduceMotion={reduceMotion}
                        onSelectIndex={(nextIndex) => {
                          const nextOption = effortOptions[nextIndex];
                          if (nextOption) handleEffortSelect(nextOption);
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              </Popover>
            ) : null}

            {showMic ? (
              <Button
                type="button"
                variant={currentListening ? "filled" : "text"}
                tone={currentListening ? "danger" : "secondary"}
                size="small"
                icon={<Mic className="size-4" />}
                aria-label={micLabel}
                aria-pressed={currentListening}
                disabled={disabled}
                className={iconButtonClassName}
                onClick={handleMicToggle}
              />
            ) : null}

            <AnimatePresence initial={false}>
              {isGenerating ? (
                <motion.span
                  key="generating-atom"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                  transition={panelSpring}
                  className="grid size-8 place-items-center text-[var(--focus)]"
                >
                  <Atom
                    pattern="thinking"
                    size="small"
                    tone="primary"
                    label="Generating response"
                  />
                </motion.span>
              ) : null}
            </AnimatePresence>

            <Button
              type="button"
              variant="filled"
              tone={isGenerating ? "danger" : "primary"}
              size="small"
              state={isGenerating ? 1 : 0}
              icon={[
                <ArrowUp key="send" className="size-4" />,
                <Square key="stop" className="size-3.5 fill-current" />,
              ]}
              aria-label={isGenerating ? stopLabel : submitLabel}
              className={iconButtonClassName}
              disabled={disabled || (!isGenerating && !canSubmit)}
              onClick={handleSubmit}
            />
          </div>
        </div>

        {footer ? (
          <div className="px-1.5 pb-0.5">{footer}</div>
        ) : null}
      </div>
    </section>
  );
}
