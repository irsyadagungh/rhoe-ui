"use client";

import type { ReactNode } from "react";
import { OverlayPanel, type OverlayPanelVariant } from "../lib/overlay-panel";

export type AppDrawerVariant = OverlayPanelVariant;

export interface AppDrawerProps {
  trigger?: ReactNode;
  children: ReactNode | ((helpers: { close: () => void }) => ReactNode);
  title?: ReactNode;
  description?: ReactNode;
  ariaLabel?: string;
  side?: "left" | "right";
  /** Positioning variant: anchored flush to viewport edge ("docked") or inset with all four corners rounded ("floating"). Defaults to "docked". */
  variant?: AppDrawerVariant;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  showCloseButton?: boolean;
  blocking?: boolean;
  width?: number | string;
  className?: string;
}

export function AppDrawer({
  side = "right",
  variant = "docked",
  width,
  ...props
}: AppDrawerProps) {
  return <OverlayPanel placement={side} variant={variant} size={width} {...props} />;
}
