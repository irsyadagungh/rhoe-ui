"use client";

import { useState } from "react";
import { RotateCcw, ShieldAlert } from "lucide-react";
import { Button } from "@/registry/components/button/button";
import {
  HoldConfirm,
  type HoldConfirmSize,
  type HoldConfirmStatus,
  type HoldConfirmTone,
  type HoldConfirmVariant,
} from "@/registry/components/hold-confirm/hold-confirm";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function HoldConfirmSandbox() {
  const [variant, setVariant] = useState<HoldConfirmVariant>("filled");
  const [tone, setTone] = useState<HoldConfirmTone>("danger");
  const [size, setSize] = useState<HoldConfirmSize>("medium");
  const [status, setStatus] = useState<HoldConfirmStatus>("idle");

  const handleConfirm = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
  };

  const labelByTone: Record<HoldConfirmTone, { idle: string; loading: string; success: string }> = {
    danger: { idle: "Delete", loading: "Deleting...", success: "Deleted" },
    warning: { idle: "Revoke", loading: "Revoking...", success: "Revoked" },
    neutral: { idle: "Confirm", loading: "Confirming...", success: "Confirmed" },
    success: { idle: "Approve", loading: "Approving...", success: "Approved" },
  };

  const activeLabels = labelByTone[tone];

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <Tabs
            variant="flat"
            ariaLabel="HoldConfirm variant"
            value={variant}
            onValueChange={(next) => setVariant(next as HoldConfirmVariant)}
            items={[
              { value: "filled", label: "Filled", content: <span /> },
              { value: "bordered", label: "Bordered", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="HoldConfirm tone"
            value={tone}
            onValueChange={(next) => setTone(next as HoldConfirmTone)}
            items={[
              { value: "danger", label: "Danger", content: <span /> },
              { value: "warning", label: "Warning", content: <span /> },
              { value: "neutral", label: "Neutral", content: <span /> },
              { value: "success", label: "Success", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="HoldConfirm size"
            value={size}
            onValueChange={(next) => setSize(next as HoldConfirmSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
              { value: "large", label: "Large", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 px-4 py-8">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <HoldConfirm
            variant={variant}
            tone={tone}
            size={size}
            status={status}
            onStatusChange={setStatus}
            onConfirm={handleConfirm}
            labels={activeLabels}
            icons={tone === "warning" ? { idle: <ShieldAlert /> } : undefined}
          />
          {status !== "idle" ? (
            <Button
              variant="text"
              size="small"
              icon={<RotateCcw />}
              onClick={() => setStatus("idle")}
            >
              Reset
            </Button>
          ) : null}
        </div>

        <p className="text-center text-xs text-[var(--text-secondary)]">
          Press and hold (or focus + hold Space/Enter)
        </p>
      </div>
    </PreviewCanvas>
  );
}
