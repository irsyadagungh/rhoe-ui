"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  Alert,
  type AlertTone,
  type AlertVariant,
} from "@/registry/components/alert/alert";
import { Button } from "@/registry/components/button/button";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const COPY_BY_TONE: Record<AlertTone, { title: string; description: string }> = {
  neutral: {
    title: "Scheduled maintenance window",
    description: "Read-only replicas remain available while background indexing finishes.",
  },
  info: {
    title: "Token rotation available",
    description: "Generate a scoped registry token in your workspace settings before migrating CI pipelines.",
  },
  success: {
    title: "Production release verified",
    description: "All 42 health checks passed across edge regions with zero elevated latency.",
  },
  warning: {
    title: "API key expires in 3 days",
    description: "Rotate your production key now to prevent interrupted webhook deliveries.",
  },
  danger: {
    title: "Unable to save billing details",
    description: "The card issuer declined the authorization request. Check the billing address or try another card.",
  },
};

export function AlertSandbox() {
  const [tone, setTone] = useState<AlertTone>("info");
  const [variant, setVariant] = useState<AlertVariant>("filled");
  const [dismissible, setDismissible] = useState(true);
  const [open, setOpen] = useState(true);

  const copy = COPY_BY_TONE[tone];

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Alert tone"
            value={tone}
            onValueChange={(next) => {
              setTone(next as AlertTone);
              setOpen(true);
            }}
            items={[
              { value: "neutral", label: "Neutral", content: <span /> },
              { value: "info", label: "Info", content: <span /> },
              { value: "success", label: "Success", content: <span /> },
              { value: "warning", label: "Warning", content: <span /> },
              { value: "danger", label: "Danger", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Alert variant"
            value={variant}
            onValueChange={(next) => setVariant(next as AlertVariant)}
            items={[
              { value: "filled", label: "Filled", content: <span /> },
              { value: "bordered", label: "Bordered", content: <span /> },
              { value: "accent", label: "Accent", content: <span /> },
            ]}
          />
          <button
            type="button"
            onClick={() => {
              setDismissible((prev) => !prev);
              setOpen(true);
            }}
            className="rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-[580] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            <MorphingText value={dismissible ? "Dismissible: On" : "Dismissible: Off"} />
          </button>
        </div>
      }
    >
      <div className="mx-auto flex min-h-60 w-full max-w-[520px] flex-col items-center justify-center gap-4 px-4 py-6">
        <Alert
          tone={tone}
          variant={variant}
          title={copy.title}
          description={copy.description}
          dismissible={dismissible}
          open={open}
          onOpenChange={setOpen}
        />

        {!open ? (
          <Button
            size="small"
            variant="bordered"
            icon={<RotateCcw />}
            onClick={() => setOpen(true)}
          >
            Restore alert
          </Button>
        ) : null}
      </div>
    </PreviewCanvas>
  );
}
