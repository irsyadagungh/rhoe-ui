"use client";

import { useState } from "react";
import {
  Progress,
  type ProgressSize,
  type ProgressTone,
  type ProgressVariant,
} from "@/registry/components/progress/progress";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

type ProgressMode = "determinate" | "buffered" | "indeterminate";

export function ProgressSandbox() {
  const [variant, setVariant] = useState<ProgressVariant>("linear");
  const [mode, setMode] = useState<ProgressMode>("determinate");
  const [size, setSize] = useState<ProgressSize>("medium");
  const [tone, setTone] = useState<ProgressTone>("primary");
  const [value, setValue] = useState(64);

  const isIndeterminate = mode === "indeterminate";
  const bufferValue = mode === "buffered" ? Math.min(100, value + 22) : undefined;

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <Tabs
            variant="flat"
            ariaLabel="Progress variant"
            value={variant}
            onValueChange={(next) => setVariant(next as ProgressVariant)}
            items={[
              { value: "linear", label: "Linear", content: <span /> },
              { value: "circular", label: "Circular", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Progress mode"
            value={mode}
            onValueChange={(next) => setMode(next as ProgressMode)}
            items={[
              { value: "determinate", label: "Determinate", content: <span /> },
              { value: "buffered", label: "Buffered", content: <span /> },
              { value: "indeterminate", label: "Indeterminate", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Progress size"
            value={size}
            onValueChange={(next) => setSize(next as ProgressSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
              { value: "large", label: "Large", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Progress tone"
            value={tone}
            onValueChange={(next) => setTone(next as ProgressTone)}
            items={[
              { value: "primary", label: "Primary", content: <span /> },
              { value: "info", label: "Info", content: <span /> },
              { value: "success", label: "Success", content: <span /> },
              { value: "warning", label: "Warning", content: <span /> },
              { value: "danger", label: "Danger", content: <span /> },
            ]}
          />
          {!isIndeterminate ? (
            <div className="flex items-center gap-2 text-xs font-[580] text-[var(--text-secondary)]">
              <span>Value:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={value}
                onChange={(event) => setValue(Number(event.target.value))}
                className="w-24 cursor-pointer accent-[var(--primary)]"
              />
              <span className="w-9 tabular-nums text-[var(--text)]">{value}%</span>
            </div>
          ) : null}
        </div>
      }
    >
      <div className="mx-auto flex min-h-60 w-full max-w-[460px] items-center justify-center px-4 py-6">
        <Progress
          variant={variant}
          size={size}
          tone={tone}
          value={isIndeterminate ? null : value}
          buffer={bufferValue}
          indeterminate={isIndeterminate}
          label={isIndeterminate ? "Syncing workspace assets…" : "Uploading build archive"}
          showValue={!isIndeterminate}
        />
      </div>
    </PreviewCanvas>
  );
}
