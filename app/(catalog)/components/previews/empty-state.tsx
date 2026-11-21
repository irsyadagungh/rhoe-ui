"use client";

import { useState } from "react";
import { FolderPlus, Inbox } from "lucide-react";
import { Button } from "@/registry/components/button/button";
import {
  EmptyState,
  type EmptyStateAlign,
  type EmptyStateSize,
  type EmptyStateVariant,
} from "@/registry/components/empty-state/empty-state";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function EmptyStateSandbox() {
  const [variant, setVariant] = useState<EmptyStateVariant>("bordered");
  const [size, setSize] = useState<EmptyStateSize>("medium");
  const [align, setAlign] = useState<EmptyStateAlign>("center");

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Empty state variant"
            value={variant}
            onValueChange={(next) => setVariant(next as EmptyStateVariant)}
            items={[
              { value: "bordered", label: "Bordered", content: <span /> },
              { value: "dashed", label: "Dashed", content: <span /> },
              { value: "subtle", label: "Subtle", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Empty state size"
            value={size}
            onValueChange={(next) => setSize(next as EmptyStateSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
              { value: "large", label: "Large", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Empty state alignment"
            value={align}
            onValueChange={(next) => setAlign(next as EmptyStateAlign)}
            items={[
              { value: "center", label: "Center", content: <span /> },
              { value: "start", label: "Start", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="mx-auto flex min-h-80 w-full max-w-[520px] items-center px-4 py-6">
        <EmptyState
          variant={variant}
          size={size}
          align={align}
          icon={<Inbox />}
          title="No deployments yet"
          description="Connect a repository or trigger your first build to inspect release logs and preview environments here."
          action={
            <Button size="small" icon={<FolderPlus />}>
              New project
            </Button>
          }
          secondaryAction={
            <Button size="small" variant="bordered">
              Import template
            </Button>
          }
        />
      </div>
    </PreviewCanvas>
  );
}
