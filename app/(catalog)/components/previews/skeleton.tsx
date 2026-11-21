"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Avatar } from "@/registry/components/avatar/avatar";
import { Badge } from "@/registry/components/badge/badge";
import { Button } from "@/registry/components/button/button";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import {
  Skeleton,
  type SkeletonAnimation,
} from "@/registry/components/skeleton/skeleton";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

type SkeletonPreviewMode = "auto" | "primitive";

export function SkeletonSandbox() {
  const [mode, setMode] = useState<SkeletonPreviewMode>("auto");
  const [loading, setLoading] = useState(true);
  const [animation, setAnimation] = useState<SkeletonAnimation>("shimmer");

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Skeleton mode"
            value={mode}
            onValueChange={(next) => setMode(next as SkeletonPreviewMode)}
            items={[
              { value: "auto", label: "Auto HTML", content: <span /> },
              { value: "primitive", label: "Primitive", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Skeleton animation"
            value={animation}
            onValueChange={(next) => setAnimation(next as SkeletonAnimation)}
            items={[
              { value: "shimmer", label: "Shimmer", content: <span /> },
              { value: "pulse", label: "Pulse", content: <span /> },
              { value: "none", label: "Static", content: <span /> },
            ]}
          />
          {mode === "auto" ? (
            <button
              type="button"
              onClick={() => setLoading((prev) => !prev)}
              className="rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-[580] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
            >
              <MorphingText value={loading ? "Show loaded content" : "Show skeleton"} />
            </button>
          ) : null}
        </div>
      }
    >
      <div className="mx-auto flex min-h-72 w-full max-w-[460px] items-center justify-center px-4 py-6">
        {mode === "auto" ? (
          <div className="w-full rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-5">
            <Skeleton loading={loading} animation={animation}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name="Ava Morgan" size={44} />
                  <div>
                    <p className="m-0 text-[15px] font-[620] text-[var(--text)]">
                      Ava Morgan
                    </p>
                    <p className="m-0 text-xs text-[var(--text-secondary)]">
                      Design Engineer · Release v2.4
                    </p>
                  </div>
                </div>
                <Badge tone="success">Published</Badge>
              </div>

              <p className="mt-4 mb-0 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Refined the shared motion tokens and added automatic DOM scanning for
                loading placeholders with zero layout shift across responsive cards.
              </p>

              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Updated 4 minutes ago
                </span>
                <Button size="small" icon={<ArrowUpRight />}>
                  View release
                </Button>
              </div>
            </Skeleton>
          </div>
        ) : (
          <div className="w-full rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-center gap-3">
              <Skeleton shape="circle" size={44} animation={animation} />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton width="46%" height={14} animation={animation} />
                <Skeleton width="32%" height={11} animation={animation} />
              </div>
              <Skeleton shape="pill" width={76} height={26} animation={animation} />
            </div>

            <div className="mt-5">
              <Skeleton lines={3} animation={animation} />
            </div>

            <div className="mt-5 flex items-center justify-between">
              <Skeleton width={116} height={12} animation={animation} />
              <Skeleton width={112} height={36} radius="var(--radius-control)" animation={animation} />
            </div>
          </div>
        )}
      </div>
    </PreviewCanvas>
  );
}
