"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Braces, Check, ChevronRight, Copy } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "../button/button";
import { IconMorph } from "../icon-morph/icon-morph";
import { MorphingText } from "../morphing-text/morphing-text";
import {
  useMotionSnapshot,
  type MotionTokens,
} from "../lib/motion-tokens";
import "../foundation.css";

export type JsonViewerVariant = "header" | "headless";

export interface JsonViewerProps {
  /** Any JSON-serializable value or a raw JSON string (parsed automatically when valid). */
  data: unknown;
  /** Layout variant: "header" includes the top filename/copy bar; "headless" omits the header bar with an optional floating copy button. Defaults to "header". */
  variant?: JsonViewerVariant;
  /** Optional header label or root filename, e.g. "response.json". */
  name?: string;
  /** Nesting depth expanded on initial mount. Defaults to 2. */
  defaultExpandedDepth?: number;
  /** Explicit override to show or hide the top header bar (overrides `variant`). */
  showHeader?: boolean;
  /** Show inline item/key counts on collapsed nodes. Defaults to true. */
  showItemCount?: boolean;
  /** Show the Copy JSON action and per-node copy buttons on hover. Defaults to true. */
  copyable?: boolean;
  /** Tighter spacing for modals, drawers, and agent logs. Defaults to false. */
  compact?: boolean;
  /** Optional maximum height in pixels before the JSON tree scrolls vertically. */
  maxHeight?: number;
  ariaLabel?: string;
  className?: string;
}

function normalizeJsonData(input: unknown): { value: unknown; rawText: string } {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    ) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        return { value: parsed, rawText: JSON.stringify(parsed, null, 2) };
      } catch {
        return { value: input, rawText: input };
      }
    }
    return { value: input, rawText: JSON.stringify(input, null, 2) };
  }
  try {
    return { value: input, rawText: JSON.stringify(input, null, 2) ?? String(input) };
  } catch {
    return { value: String(input), rawText: String(input) };
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through
    }
  }
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  return ok;
}

function PrimitiveValue({ value }: { value: unknown }) {
  if (value === null) {
    return <span className="text-[var(--text-secondary)] italic">null</span>;
  }
  if (value === undefined) {
    return <span className="text-[var(--text-secondary)] italic">undefined</span>;
  }
  if (typeof value === "boolean") {
    return (
      <span
        className="[font-weight:var(--font-weight-medium)]"
        style={{ color: value ? "var(--success)" : "var(--danger)" }}
      >
        {String(value)}
      </span>
    );
  }
  if (typeof value === "number") {
    return (
      <span
        className="tabular-nums"
        style={{ color: "var(--warning)" }}
      >
        {String(value)}
      </span>
    );
  }
  if (typeof value === "string") {
    return (
      <span
        className="break-words"
        style={{ color: "var(--success)" }}
      >
        {JSON.stringify(value)}
      </span>
    );
  }
  return <span className="text-[var(--text)]">{String(value)}</span>;
}

function JsonNode({
  keyName,
  value,
  depth,
  defaultExpandedDepth,
  isLast,
  showItemCount,
  copyable,
  path,
  reduceMotion,
  tokens,
}: {
  keyName?: string;
  value: unknown;
  depth: number;
  defaultExpandedDepth: number;
  isLast: boolean;
  showItemCount: boolean;
  copyable: boolean;
  path: string;
  reduceMotion: boolean;
  tokens: MotionTokens;
}) {
  const isArray = Array.isArray(value);
  const isObject = isPlainRecord(value);
  const isBranch = isArray || isObject;
  const [expanded, setExpanded] = useState(depth < defaultExpandedDepth);
  const [copiedNode, setCopiedNode] = useState(false);

  const entries: Array<[string | number, unknown]> = useMemo(() => {
    if (isArray) return value.map((item, idx) => [idx, item]);
    if (isObject) return Object.entries(value);
    return [];
  }, [isArray, isObject, value]);

  const handleCopyNode = async (event: React.MouseEvent) => {
    event.stopPropagation();
    const serialized =
      typeof value === "string"
        ? value
        : JSON.stringify(value, null, 2) ?? String(value);
    const ok = await copyText(serialized);
    if (!ok) return;
    setCopiedNode(true);
    window.setTimeout(() => setCopiedNode(false), 1400);
  };

  const trailingComma = !isLast ? (
    <span className="text-[var(--text-secondary)]/70">,</span>
  ) : null;

  if (!isBranch) {
    return (
      <div className="group/row flex items-start gap-1 rounded-[var(--radius-subtle)] py-[2px] pr-1.5 pl-4 transition-colors duration-[var(--duration-fast)] hover:bg-[var(--surface-muted)]/70">
        <div className="min-w-0 flex-1 break-words">
          {keyName !== undefined ? (
            <>
              <span style={{ color: "var(--info)" }}>{JSON.stringify(keyName)}</span>
              <span className="text-[var(--text-secondary)]">: </span>
            </>
          ) : null}
          <PrimitiveValue value={value} />
          {trailingComma}
        </div>
        {copyable ? (
          <button
            type="button"
            onClick={handleCopyNode}
            aria-label={`Copy ${path}`}
            title={`Copy ${path}`}
            className="mt-0.5 grid size-4 shrink-0 cursor-pointer place-items-center rounded text-[var(--text-secondary)] opacity-0 transition-opacity duration-[var(--duration-fast)] hover:text-[var(--text)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--focus)] group-hover/row:opacity-100"
          >
            <IconMorph
              state={copiedNode}
              size={11}
              from={<Copy aria-hidden="true" size={11} />}
              to={<Check aria-hidden="true" size={11} />}
            />
          </button>
        ) : null}
      </div>
    );
  }

  const openBrace = isArray ? "[" : "{";
  const closeBrace = isArray ? "]" : "}";
  const isEmpty = entries.length === 0;
  const countLabel = isArray
    ? `${entries.length} ${entries.length === 1 ? "item" : "items"}`
    : `${entries.length} ${entries.length === 1 ? "key" : "keys"}`;

  if (isEmpty) {
    return (
      <div className="flex items-start gap-1 py-[2px] pl-4">
        {keyName !== undefined ? (
          <>
            <span style={{ color: "var(--info)" }}>{JSON.stringify(keyName)}</span>
            <span className="text-[var(--text-secondary)]">: </span>
          </>
        ) : null}
        <span className="text-[var(--text-secondary)]">
          {openBrace}
          {closeBrace}
        </span>
        {trailingComma}
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div className="group/row flex items-center gap-1 rounded-[var(--radius-subtle)] py-[2px] pr-1.5 transition-colors duration-[var(--duration-fast)] hover:bg-[var(--surface-muted)]/70">
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`${expanded ? "Collapse" : "Expand"} ${keyName ?? (isArray ? "array" : "object")} (${countLabel})`}
          onClick={() => setExpanded((prev) => !prev)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus)]"
        >
          <motion.span
            aria-hidden="true"
            className="grid size-3.5 shrink-0 place-items-center text-[var(--text-secondary)]"
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={reduceMotion ? { duration: 0 } : tokens.spring.snappy}
          >
            <ChevronRight size={12} />
          </motion.span>
          <span className="min-w-0 truncate">
            {keyName !== undefined ? (
              <>
                <span style={{ color: "var(--info)" }}>{JSON.stringify(keyName)}</span>
                <span className="text-[var(--text-secondary)]">: </span>
              </>
            ) : null}
            <span className="text-[var(--text-secondary)]">{openBrace}</span>
            {!expanded ? (
              <>
                <span className="mx-1 text-[11px] text-[var(--text-secondary)]/75">
                  {showItemCount ? `… ${countLabel}` : "…"}
                </span>
                <span className="text-[var(--text-secondary)]">{closeBrace}</span>
                {trailingComma}
              </>
            ) : null}
          </span>
        </button>

        {copyable ? (
          <button
            type="button"
            onClick={handleCopyNode}
            aria-label={`Copy ${path}`}
            title={`Copy ${path}`}
            className="grid size-4 shrink-0 cursor-pointer place-items-center rounded text-[var(--text-secondary)] opacity-0 transition-opacity duration-[var(--duration-fast)] hover:text-[var(--text)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--focus)] group-hover/row:opacity-100"
          >
            <IconMorph
              state={copiedNode}
              size={11}
              from={<Copy aria-hidden="true" size={11} />}
              to={<Check aria-hidden="true" size={11} />}
            />
          </button>
        ) : null}
      </div>

      {/* Level 2 inline disclosure: morph open, non-bouncing smooth close, fast content exit */}
      <motion.div
        initial={false}
        animate={expanded ? { height: "auto" } : { height: 0 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : expanded
              ? tokens.spring.morph
              : { ...tokens.spring.smooth, delay: tokens.duration.instant / 2 }
        }
        inert={!expanded ? true : undefined}
        className="overflow-hidden"
      >
        <motion.div
          initial={false}
          animate={expanded ? { opacity: 1 } : { opacity: 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : expanded
                ? { duration: tokens.duration.standard, ease: tokens.ease.enter }
                : { duration: tokens.duration.instant, ease: tokens.ease.standard }
          }
          className="ml-[7px] border-l border-[var(--border)]/75 pl-2.5"
        >
          {entries.map(([entryKey, entryVal], idx) => (
            <JsonNode
              key={String(entryKey)}
              keyName={isArray ? undefined : String(entryKey)}
              value={entryVal}
              depth={depth + 1}
              defaultExpandedDepth={defaultExpandedDepth}
              isLast={idx === entries.length - 1}
              showItemCount={showItemCount}
              copyable={copyable}
              path={isArray ? `${path}[${entryKey}]` : `${path}.${entryKey}`}
              reduceMotion={reduceMotion}
              tokens={tokens}
            />
          ))}
        </motion.div>
        <div className="pl-4 text-[var(--text-secondary)]">
          {closeBrace}
          {trailingComma}
        </div>
      </motion.div>
    </div>
  );
}

export function JsonViewer({
  data,
  variant = "header",
  name,
  defaultExpandedDepth = 2,
  showHeader,
  showItemCount = true,
  copyable = true,
  compact = false,
  maxHeight,
  ariaLabel = "JSON viewer",
  className,
}: JsonViewerProps) {
  const { preset, tokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
  const [copied, setCopied] = useState(false);

  const { value, rawText } = useMemo(() => normalizeJsonData(data), [data]);
  const hasHeader = showHeader ?? variant === "header";

  const handleCopyAll = async () => {
    const ok = await copyText(rawText);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const scrollStyle: CSSProperties | undefined = maxHeight
    ? { maxHeight: `${maxHeight}px` }
    : undefined;

  return (
    <section
      aria-label={ariaLabel}
      className={[
        "group/viewer relative min-w-0 overflow-hidden border border-[var(--border)] bg-[var(--surface)]",
        compact
          ? "rounded-[var(--radius-compact)]"
          : "rounded-[var(--radius-control)] shadow-[var(--shadow-control)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {copyable ? (
        <span className="sr-only" aria-live="polite">
          {copied ? "Copied JSON to clipboard" : ""}
        </span>
      ) : null}
      {hasHeader ? (
        <div
          className={[
            "flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)]/60",
            compact ? "px-2.5 py-1.5" : "min-h-[38px] px-3 py-1.5",
          ].join(" ")}
        >
          <div className="flex min-w-0 items-center gap-1.5 font-mono text-[11.5px] text-[var(--text-secondary)]">
            <Braces aria-hidden="true" size={13} className="shrink-0" />
            <span className="truncate">{name ?? "JSON"}</span>
          </div>

          {copyable ? (
            <Button
              aria-label="Copy JSON"
              className="-mr-1 gap-1.5 whitespace-nowrap"
              onClick={handleCopyAll}
              size="small"
              variant="text"
            >
              <IconMorph
                state={copied}
                size={13}
                from={<Copy aria-hidden="true" size={13} />}
                to={<Check aria-hidden="true" size={13} />}
              />
              <MorphingText value={copied ? "Copied" : "Copy"} aria-live="off" />
            </Button>
          ) : null}
        </div>
      ) : copyable ? (
        <div className="pointer-events-none absolute top-2 right-2 z-10 opacity-0 transition-opacity duration-[var(--duration-fast)] focus-within:opacity-100 group-hover/viewer:opacity-100">
          <Button
            aria-label="Copy JSON"
            className="pointer-events-auto gap-1.5 bg-[var(--surface)]/95 whitespace-nowrap shadow-[var(--shadow-control)] backdrop-blur-sm"
            onClick={handleCopyAll}
            size="small"
            variant="bordered"
          >
            <IconMorph
              state={copied}
              size={12}
              from={<Copy aria-hidden="true" size={12} />}
              to={<Check aria-hidden="true" size={12} />}
            />
            <MorphingText value={copied ? "Copied" : "Copy"} aria-live="off" />
          </Button>
        </div>
      ) : null}

      <div
        tabIndex={maxHeight ? 0 : undefined}
        className={[
          "overflow-auto font-mono leading-[1.6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus)]",
          compact ? "px-2.5 py-2 text-[11.5px]" : "px-3 py-2.5 text-[12px]",
        ].join(" ")}
        style={scrollStyle}
      >
        <JsonNode
          value={value}
          depth={0}
          defaultExpandedDepth={defaultExpandedDepth}
          isLast
          showItemCount={showItemCount}
          copyable={copyable}
          path="$"
          reduceMotion={reduceMotion}
          tokens={tokens}
        />
      </div>
    </section>
  );
}
