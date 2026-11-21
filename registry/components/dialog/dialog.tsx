"use client";

import { createContext, useContext, useId, useMemo, type ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleX, Info } from "lucide-react";
import { Button } from "../button/button";
import { MorphOverlay } from "../lib/morph-overlay";
import "../foundation.css";

export type DialogTone = "neutral" | "success" | "warning" | "danger";
export type DialogActions = "confirm" | "close";

export interface DialogProps {
  /** Optional native interactive element that opens the dialog. */
  trigger?: ReactNode;
  /** Visible dialog heading. */
  title: ReactNode;
  /** Optional supporting text below the heading. */
  description?: ReactNode;
  /** Optional custom dialog body. */
  children?: ReactNode;
  /** Neutral or semantic treatment for the leading icon and continue button. */
  tone?: DialogTone;
  /** Optional icon. A semantic icon is used when omitted. */
  icon?: ReactNode;
  /** Whether to show close and continue, or a single close action. */
  actions?: DialogActions;
  /** Controlled open state. */
  open?: boolean;
  /** Initial uncontrolled open state. */
  defaultOpen?: boolean;
  /** Called whenever the requested open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Runs before the dialog closes after pressing Continue. */
  onContinue?: () => void;
  /** Runs when the dialog closes from any supported close action. */
  onClose?: () => void;
  /** Visible label for the primary action. */
  continueLabel?: ReactNode;
  /** Visible label for the close action. */
  closeLabel?: ReactNode;
  /** Disables the primary action while custom content is incomplete. */
  continueDisabled?: boolean;
  /** Dialog panel width in pixels. */
  width?: number;
  /** Dialog panel height in pixels. */
  height?: number;
  /** Prevents backdrop and Escape dismissal. The visible Close action remains available. */
  blocking?: boolean;
  /** Additional classes for the dialog panel. */
  className?: string;
}

interface DialogContextValue {
  close: () => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

const defaultIcons: Record<DialogTone, ReactNode> = {
  neutral: <Info />,
  success: <CircleCheck />,
  warning: <CircleAlert />,
  danger: <CircleX />,
};

const iconClasses: Record<DialogTone, string> = {
  neutral: "bg-[var(--surface-muted)] text-[var(--text)]",
  success: "bg-[var(--success-surface)] text-[var(--success-surface-foreground)]",
  warning: "bg-[var(--warning-surface)] text-[var(--warning-surface-foreground)]",
  danger: "bg-[var(--danger-surface)] text-[var(--danger-surface-foreground)]",
};

const continueTones: Record<DialogTone, "primary" | "success" | "warning" | "danger"> = {
  neutral: "primary",
  success: "success",
  warning: "warning",
  danger: "danger",
};

const DIALOG_WIDTH = 520;
const DIALOG_HEIGHT = 260;
const CLOSE_ONLY_DIALOG_HEIGHT = 236;

function DialogScope({ close, children }: { close: () => void; children: ReactNode }) {
  const value = useMemo(() => ({ close }), [close]);
  return <DialogContext.Provider value={value}>{children}</DialogContext.Provider>;
}

/** Morphing modal dialog with semantic feedback, scroll lock, and contextual actions. */
export function Dialog({
  trigger,
  title,
  description,
  children,
  tone = "neutral",
  icon,
  actions = "confirm",
  open,
  defaultOpen = false,
  onOpenChange,
  onContinue,
  onClose,
  continueLabel = "Continue",
  closeLabel = "Close",
  continueDisabled = false,
  width: requestedWidth,
  height: requestedHeight,
  blocking = false,
  className,
}: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogIcon = icon ?? defaultIcons[tone];

  return (
    <MorphOverlay
      trigger={trigger}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      onClose={onClose}
      blocking={blocking}
      requestedWidth={requestedWidth}
      requestedHeight={requestedHeight}
      defaultWidth={DIALOG_WIDTH}
      defaultHeight={actions === "close" ? CLOSE_ONLY_DIALOG_HEIGHT : DIALOG_HEIGHT}
      zIndexBackdropClass="z-[230]"
      zIndexPanelClass="z-[231]"
      backdropLabel="Close dialog"
      ariaLabelledBy={titleId}
      ariaDescribedBy={description ? descriptionId : undefined}
      contentClassName={`pt-5 px-5 ${actions === "close" ? "pb-4" : "pb-5"}`}
      className={className}
    >
      {({ close }) => (
        <DialogScope close={close}>
          <div className="flex flex-col items-center text-center">
            <span className={`grid size-11 place-items-center rounded-[var(--radius-panel)] [&>svg]:size-6 ${iconClasses[tone]}`} aria-hidden="true">
              {dialogIcon}
            </span>
            <div className="mt-3 min-w-0">
              <h2 id={titleId} className="text-lg [font-weight:var(--font-weight-bold)] leading-6 text-[var(--text)]">{title}</h2>
              {description ? <p id={descriptionId} className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{description}</p> : null}
            </div>
          </div>
          {children ? <div className="mt-4 text-left">{children}</div> : null}
          <div className="mt-5 flex items-center justify-center gap-3">
            {actions === "confirm" ? <Button variant="text" tone="secondary" onClick={close}>{closeLabel}</Button> : null}
            <Button
              tone={actions === "confirm" ? continueTones[tone] : "primary"}
              disabled={continueDisabled}
              onClick={() => {
                if (actions === "confirm") onContinue?.();
                close();
              }}
            >
              {actions === "confirm" ? continueLabel : closeLabel}
            </Button>
          </div>
        </DialogScope>
      )}
    </MorphOverlay>
  );
}

/** Returns controls for the enclosing Dialog component. */
export function useDialog() {
  const context = useContext(DialogContext);
  if (!context) throw new Error("useDialog must be used inside Dialog.");
  return context;
}
