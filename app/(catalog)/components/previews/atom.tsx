"use client";

import { useState } from "react";
import {
  Atom,
  ATOM_PATTERNS,
  type AtomPattern,
  type AtomShape,
  type AtomSize,
  type AtomTone,
} from "@/registry/components/atom/atom";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function AtomSandbox() {
  const [shape, setShape] = useState<AtomShape>("dot");
  const [grid, setGrid] = useState<string>("5");
  const [size, setSize] = useState<AtomSize>("medium");
  const [tone, setTone] = useState<AtomTone>("primary");

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <Tabs
            variant="flat"
            ariaLabel="Atom shape"
            value={shape}
            onValueChange={(next) => setShape(next as AtomShape)}
            items={[
              { value: "dot", label: "Dot", content: <span /> },
              { value: "square", label: "Square", content: <span /> },
              { value: "rounded", label: "Rounded", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Atom grid"
            value={grid}
            onValueChange={setGrid}
            items={[
              { value: "3", label: "3×3", content: <span /> },
              { value: "4", label: "4×4", content: <span /> },
              { value: "5", label: "5×5", content: <span /> },
              { value: "7", label: "7×7", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Atom size"
            value={size}
            onValueChange={(next) => setSize(next as AtomSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
              { value: "large", label: "Large", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Atom tone"
            value={tone}
            onValueChange={(next) => setTone(next as AtomTone)}
            items={[
              { value: "primary", label: "Primary", content: <span /> },
              { value: "success", label: "Success", content: <span /> },
              { value: "warning", label: "Warning", content: <span /> },
              { value: "danger", label: "Danger", content: <span /> },
              { value: "muted", label: "Muted", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="grid w-full grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-5">
        {ATOM_PATTERNS.map((pattern: AtomPattern) => (
          <div
            key={pattern}
            className="flex min-h-28 flex-col items-center justify-center gap-3 rounded-2xl bg-[var(--surface)] p-3"
          >
            <Atom
              pattern={pattern}
              grid={Number(grid)}
              shape={shape}
              size={size}
              tone={tone}
              decorative
            />
            <span className="text-center text-[11px] font-medium text-[var(--text-secondary)]">
              {pattern}
            </span>
          </div>
        ))}
      </div>
    </PreviewCanvas>
  );
}
