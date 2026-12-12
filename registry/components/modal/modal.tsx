"use client";

import { createContext, useContext, useId, useMemo, type ReactNode } from "react";
import { X } from "lucide-react";
import { MorphOverlay } from "../lib/morph-overlay";
import "../foundation.css";

export interface ModalContextValue {
  close: () => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

/** Returns controls for the enclosing Modal component. */
export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a Modal component.");
  }
  return context;
}

export interface ModalProps {
  /** Optional interactive element that triggers the modal with spatial morphing. */
  trigger?: ReactNode;
  /** Free-form content or render-function receiving helpers including close(). */
  children: ReactNode | ((helpers: { close: () => void }) => ReactNode);
  /** Optional visible or accessible modal title. */
  title?: ReactNode;
  /** Optional visible or accessible supporting description. */
  description?: ReactNode;
  /** Accessible label when no title is provided. */
  ariaLabel?: string;
  /** Controlled open state. */
  open?: boolean;
  /** Initial uncontrolled open state. */
  defaultOpen?: boolean;
  /** Called whenever the requested open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Runs when the modal closes from any close interaction. */
  onClose?: () => void;
  /** Shows or hides the built-in top-right close icon button. Defaults to true. */
  showCloseButton?: boolean;
  /** Prevents backdrop and Escape dismissal. */
  blocking?: boolean;
  /** Target width for the modal panel in pixels. Defaults to 520. */
  width?: number;
  /** Target height in pixels, or "auto" to fit content up to maxHeight / viewport. Defaults to 340. */
  height?: number | "auto";
  /** Maximum height in pixels when fitting content or clamping to the viewport. */
  maxHeight?: number;
  /** Delay in seconds before the modal content fades in. */
  contentOpenDelay?: number;
  /** Re-measure the trigger when surrounding layout can change while open. */
  followTriggerOnClose?: boolean;
  /** Hide the default trigger ghost when a custom morph surface is used. */
  hideTriggerGhost?: boolean;
  /** Temporarily yield keyboard handling to a nested overlay. */
  suspendFocusTrap?: boolean;
  /** Additional CSS class names for the modal panel. */
  className?: string;
}

const DEFAULT_MODAL_WIDTH = 520;
const DEFAULT_MODAL_HEIGHT = 340;

function ModalScope({ close, children }: { close: () => void; children: ReactNode }) {
  const value = useMemo(() => ({ close }), [close]);
  return <ModalContext.Provider value={value}>{children}</ModalContext.Provider>;
}

/** Flexible container modal matching Dialog's spatial morphing and automatic scroll lock. */
export function Modal({
  trigger,
  children,
  title,
  description,
  ariaLabel,
  open,
  defaultOpen = false,
  onOpenChange,
  onClose,
  showCloseButton = true,
  blocking = false,
  width: requestedWidth,
  height: requestedHeight,
  maxHeight,
  contentOpenDelay,
  followTriggerOnClose = true,
  hideTriggerGhost = false,
  suspendFocusTrap = false,
  className,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();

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
      maxHeight={maxHeight}
      defaultWidth={DEFAULT_MODAL_WIDTH}
      defaultHeight={DEFAULT_MODAL_HEIGHT}
      contentOpenDelay={contentOpenDelay}
      followTriggerOnClose={followTriggerOnClose}
      hideTriggerGhost={hideTriggerGhost}
      suspendFocusTrap={suspendFocusTrap}
      zIndexBackdropClass="z-[250]"
      zIndexPanelClass="z-[251]"
      backdropLabel="Close modal"
      ariaLabel={!title ? (ariaLabel ?? "Modal dialog") : undefined}
      ariaLabelledBy={title ? titleId : undefined}
      ariaDescribedBy={description ? descriptionId : undefined}
      contentClassName="p-6"
      className={className}
    >
      {({ close }) => (
        <ModalScope close={close}>
          {title || description || showCloseButton ? (
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                {title ? (
                  <h2 id={titleId} className="text-lg [font-weight:var(--font-weight-bold)] leading-6 text-[var(--text)]">
                    {title}
                  </h2>
                ) : null}
                {description ? (
                  <p id={descriptionId} className="mt-1.5 text-sm leading-5 text-[var(--text-secondary)]">
                    {description}
                  </p>
                ) : null}
              </div>
              {showCloseButton ? (
                <button
                  type="button"
                  aria-label="Close"
                  onClick={close}
                  className="-mr-1 -mt-1 grid size-8 place-items-center rounded-full text-[var(--text-secondary)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] motion-reduce:duration-[0.01ms]"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="w-full">
            {typeof children === "function" ? children({ close }) : children}
          </div>
        </ModalScope>
      )}
    </MorphOverlay>
  );
}
