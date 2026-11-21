"use client";

import { useState } from "react";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import {
  Pagination,
  type PaginationMode,
  type PaginationSize,
  type PaginationVariant,
} from "@/registry/components/pagination/pagination";
import { RollingNumber } from "@/registry/components/rolling-number/rolling-number";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function PaginationSandbox() {
  const [page, setPage] = useState(4);
  const [variant, setVariant] = useState<PaginationVariant>("bordered");
  const [mode, setMode] = useState<PaginationMode>("full");
  const [size, setSize] = useState<PaginationSize>("medium");
  const [showEdges, setShowEdges] = useState(true);

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Pagination variant"
            value={variant}
            onValueChange={(next) => setVariant(next as PaginationVariant)}
            items={[
              { value: "bordered", label: "Bordered", content: <span /> },
              { value: "filled", label: "Filled", content: <span /> },
              { value: "ghost", label: "Ghost", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Pagination mode"
            value={mode}
            onValueChange={(next) => setMode(next as PaginationMode)}
            items={[
              { value: "full", label: "Full", content: <span /> },
              { value: "compact", label: "Compact", content: <span /> },
              { value: "jump", label: "Jump", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Pagination size"
            value={size}
            onValueChange={(next) => setSize(next as PaginationSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
            ]}
          />
          <button
            type="button"
            onClick={() => setShowEdges((prev) => !prev)}
            className="rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-[580] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            <MorphingText value={showEdges ? "Edges: On" : "Edges: Off"} />
          </button>
        </div>
      }
    >
      <div className="mx-auto flex min-h-52 w-full flex-col items-center justify-center gap-4 px-4 py-6">
        <Pagination
          totalPages={12}
          page={page}
          onPageChange={setPage}
          variant={variant}
          mode={mode}
          size={size}
          showEdges={showEdges}
        />
        <p className="m-0 inline-flex items-center gap-1 text-xs tabular-nums text-[var(--text-secondary)]">
          <span>Showing records</span>
          <span className="inline-flex items-center font-[600] text-[var(--text)]">
            <RollingNumber value={(page - 1) * 20 + 1} />
            <span>–</span>
            <RollingNumber value={page * 20} />
          </span>
          <span>of 240</span>
        </p>
      </div>
    </PreviewCanvas>
  );
}
