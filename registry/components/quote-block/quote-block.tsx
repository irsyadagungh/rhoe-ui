"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "../button/button";
import { IconMorph } from "../icon-morph/icon-morph";
import { MorphingText } from "../morphing-text/morphing-text";
import "../foundation.css";

export type QuoteBlockVariant = "rail" | "surface";
export type QuoteBlockFont = "sans" | "serif" | "mono";

export interface QuoteBlockProps {
  /** Plain text, quoted excerpt, or code snippet content. */
  children: ReactNode;
  /** "rail" shows only a quiet left border; "surface" frames the block in a plain minimal surface (like a gutterless CodeViewer). Defaults to "rail". */
  variant?: QuoteBlockVariant;
  /** Typography family: "sans" for plain prose/notes, "serif" for editorial quotes, "mono" for code/terminal quotes. Defaults to "sans". */
  font?: QuoteBlockFont;
  /** Hides the top header bar and falls back to a subtle floating Copy button on hover. Defaults to false. */
  headless?: boolean;
  /** Optional header label or filename shown in the top bar when `headless` is false. */
  label?: ReactNode;
  /** Enables a Copy button. Automatically copies string children unless `copyText` is provided. */
  copyable?: boolean;
  /** Explicit plain-text payload to copy (also enables the Copy button when set). */
  copyText?: string;
  /** Optional maximum scrollable height in pixels. */
  maxHeight?: number;
  /** Wraps long lines instead of horizontal scrolling (applies mainly to font="mono"). Defaults to true. */
  wrapLines?: boolean;
  /** Accessible label for the quote region. */
  ariaLabel?: string;
  /** Accessible label for the copy button. Defaults to "Copy content". */
  copyAriaLabel?: string;
  className?: string;
}

async function copyString(text: string): Promise<boolean> {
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

export function QuoteBlock({
  children,
  variant = "rail",
  font = "sans",
  headless = false,
  label,
  copyable = false,
  copyText,
  maxHeight,
  wrapLines = true,
  ariaLabel,
  copyAriaLabel = "Copy content",
  className,
}: QuoteBlockProps) {
  const [copied, setCopied] = useState(false);

  const resolvedCopyText =
    copyText ?? (typeof children === "string" ? children : undefined);
  const showCopy = Boolean((copyable || copyText) && resolvedCopyText);
  const isSurface = variant === "surface";

  const handleCopy = async () => {
    if (!resolvedCopyText) return;
    const ok = await copyString(resolvedCopyText);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const fontClass =
    font === "mono"
      ? [
          "font-mono text-[12px] leading-[1.65] text-[var(--text)]",
          wrapLines ? "whitespace-pre-wrap break-words" : "whitespace-pre",
        ].join(" ")
      : font === "serif"
        ? "font-serif italic text-[14.5px] leading-relaxed text-[var(--text)]"
        : "font-sans text-[13.5px] leading-relaxed text-[var(--text)]";

  const scrollStyle: CSSProperties | undefined = maxHeight
    ? { maxHeight: `${maxHeight}px` }
    : undefined;

  const isScrollable = Boolean(maxHeight || (font === "mono" && !wrapLines));
  const bodyContent = font === "mono" ? <code>{children}</code> : children;
  const copyLiveRegion = showCopy ? (
    <span className="sr-only" aria-live="polite">
      {copied ? "Copied to clipboard" : ""}
    </span>
  ) : null;

  if (!isSurface) {
    const showRailTopBar = !headless && Boolean(label || showCopy);

    return (
      <figure
        aria-label={ariaLabel}
        className={[
          "group/quote relative m-0 min-w-0 border-l-2 border-[var(--border)] py-0.5 pl-3.5",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {copyLiveRegion}
        {showRailTopBar ? (
          <div className="mb-1 flex items-center justify-between gap-2">
            {label ? (
              <figcaption className="truncate font-mono text-[11px] text-[var(--text-secondary)]">
                {label}
              </figcaption>
            ) : (
              <span />
            )}
            {showCopy ? (
              <Button
                aria-label={copyAriaLabel}
                className="-my-1 -mr-1.5 gap-1.5 whitespace-nowrap"
                onClick={handleCopy}
                size="small"
                variant="text"
              >
                <IconMorph
                  state={copied}
                  size={12}
                  from={<Copy aria-hidden="true" size={12} />}
                  to={<Check aria-hidden="true" size={12} />}
                />
                <MorphingText value={copied ? "Copied" : "Copy"} aria-live="off" />
              </Button>
            ) : null}
          </div>
        ) : headless && showCopy ? (
          <div className="pointer-events-none absolute top-0 right-0 z-10 opacity-0 transition-opacity duration-[var(--duration-fast)] focus-within:opacity-100 group-hover/quote:opacity-100">
            <Button
              aria-label={copyAriaLabel}
              className="pointer-events-auto gap-1.5 bg-[var(--surface)]/95 whitespace-nowrap shadow-[var(--shadow-control)] backdrop-blur-sm"
              onClick={handleCopy}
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

        <blockquote
          tabIndex={isScrollable ? 0 : undefined}
          className={[
            "m-0 min-w-0 overflow-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]",
            fontClass,
          ].join(" ")}
          style={scrollStyle}
        >
          {bodyContent}
        </blockquote>
      </figure>
    );
  }

  const showSurfaceHeader = !headless && Boolean(label || showCopy);

  return (
    <figure
      aria-label={ariaLabel}
      className={[
        "group/quote relative m-0 min-w-0 overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-muted)]/60",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {copyLiveRegion}
      {showSurfaceHeader ? (
        <div className="flex min-h-[36px] items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-1.5">
          <figcaption className="truncate font-mono text-[11.5px] text-[var(--text-secondary)]">
            {label ?? (font === "mono" ? "Snippet" : "Quote")}
          </figcaption>
          {showCopy ? (
            <Button
              aria-label={copyAriaLabel}
              className="-mr-1 gap-1.5 whitespace-nowrap"
              onClick={handleCopy}
              size="small"
              variant="text"
            >
              <IconMorph
                state={copied}
                size={12}
                from={<Copy aria-hidden="true" size={12} />}
                to={<Check aria-hidden="true" size={12} />}
              />
              <MorphingText value={copied ? "Copied" : "Copy"} aria-live="off" />
            </Button>
          ) : null}
        </div>
      ) : showCopy ? (
        <div className="pointer-events-none absolute top-2 right-2 z-10 opacity-0 transition-opacity duration-[var(--duration-fast)] focus-within:opacity-100 group-hover/quote:opacity-100">
          <Button
            aria-label={copyAriaLabel}
            className="pointer-events-auto gap-1.5 bg-[var(--surface)]/95 whitespace-nowrap shadow-[var(--shadow-control)] backdrop-blur-sm"
            onClick={handleCopy}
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

      <blockquote
        tabIndex={isScrollable ? 0 : undefined}
        className={[
          "m-0 min-w-0 overflow-auto px-3.5 py-3 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus)]",
          fontClass,
        ].join(" ")}
        style={scrollStyle}
      >
        {bodyContent}
      </blockquote>
    </figure>
  );
}
