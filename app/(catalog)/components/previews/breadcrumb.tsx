"use client";

import { useState } from "react";
import { ChevronRight, FileCode2, Folder, Home } from "lucide-react";
import {
  Breadcrumb,
  type BreadcrumbItem,
  type BreadcrumbSeparator,
  type BreadcrumbSize,
} from "@/registry/components/breadcrumb/breadcrumb";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

interface FolderNode {
  id: string;
  name: string;
  kind: "folder" | "file";
  meta?: string;
  children?: readonly FolderNode[];
}

const FOLDER_TREE: FolderNode = {
  id: "workspace",
  name: "Workspace",
  kind: "folder",
  children: [
    {
      id: "design-system",
      name: "Design System",
      kind: "folder",
      meta: "3 folders",
      children: [
        {
          id: "components",
          name: "Components",
          kind: "folder",
          meta: "2 folders · 1 file",
          children: [
            {
              id: "motion",
              name: "Motion",
              kind: "folder",
              meta: "1 folder · 1 file",
              children: [
                {
                  id: "presets",
                  name: "Presets",
                  kind: "folder",
                  meta: "2 files",
                  children: [
                    { id: "spring-ts", name: "spring.ts", kind: "file", meta: "1.4 KB" },
                    { id: "snappy-ts", name: "snappy.ts", kind: "file", meta: "1.1 KB" },
                  ],
                },
                { id: "motion-tokens-ts", name: "motion-tokens.ts", kind: "file", meta: "4.8 KB" },
              ],
            },
            {
              id: "navigation",
              name: "Navigation",
              kind: "folder",
              meta: "2 files",
              children: [
                { id: "breadcrumb-tsx", name: "breadcrumb.tsx", kind: "file", meta: "6.2 KB" },
                { id: "pagination-tsx", name: "pagination.tsx", kind: "file", meta: "7.5 KB" },
              ],
            },
            { id: "index-ts", name: "index.ts", kind: "file", meta: "0.9 KB" },
          ],
        },
        {
          id: "foundations",
          name: "Foundations",
          kind: "folder",
          meta: "2 files",
          children: [
            { id: "foundation-css", name: "foundation.css", kind: "file", meta: "18.2 KB" },
            { id: "theme-tailwind-css", name: "theme-tailwind.css", kind: "file", meta: "4.4 KB" },
          ],
        },
        {
          id: "tokens",
          name: "Tokens",
          kind: "folder",
          meta: "1 file",
          children: [
            { id: "palettes-json", name: "palettes.json", kind: "file", meta: "3.1 KB" },
          ],
        },
      ],
    },
    {
      id: "billing",
      name: "Billing",
      kind: "folder",
      meta: "2 files",
      children: [
        { id: "invoices-pdf", name: "invoices-2026.pdf", kind: "file", meta: "420 KB" },
        { id: "subscription-json", name: "subscription.json", kind: "file", meta: "1.2 KB" },
      ],
    },
    {
      id: "readme-md",
      name: "README.md",
      kind: "file",
      meta: "2.3 KB",
    },
  ],
};

function resolvePathNodes(ids: readonly string[]): FolderNode[] {
  const nodes: FolderNode[] = [FOLDER_TREE];
  let current: FolderNode = FOLDER_TREE;

  for (let i = 1; i < ids.length; i += 1) {
    const next = current.children?.find((child) => child.id === ids[i] && child.kind === "folder");
    if (!next) break;
    nodes.push(next);
    current = next;
  }

  return nodes;
}

export function BreadcrumbSandbox() {
  const [separator, setSeparator] = useState<BreadcrumbSeparator>("chevron");
  const [size, setSize] = useState<BreadcrumbSize>("medium");
  const [collapsed, setCollapsed] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [pathIds, setPathIds] = useState<string[]>(["workspace", "design-system"]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const pathNodes = resolvePathNodes(pathIds);
  const currentFolder = pathNodes[pathNodes.length - 1];
  const entries = currentFolder.children ?? [];

  const breadcrumbItems: BreadcrumbItem[] = pathNodes.map((node, index) => {
    const isLast = index === pathNodes.length - 1;
    return {
      id: node.id,
      label: node.name,
      icon: index === 0 ? <Home /> : undefined,
      onClick: isLast
        ? undefined
        : () => {
            setPathIds(pathNodes.slice(0, index + 1).map((n) => n.id));
            setSelectedFile(null);
          },
    };
  });

  const handleOpenEntry = (entry: FolderNode) => {
    if (entry.kind === "folder") {
      setPathIds([...pathNodes.map((n) => n.id), entry.id]);
      setSelectedFile(null);
    } else {
      setSelectedFile(entry.name);
    }
  };

  const statusText = selectedFile
    ? `Opened ${selectedFile}`
    : `${entries.length} ${entries.length === 1 ? "item" : "items"} in ${currentFolder.name}`;

  return (
    <PreviewCanvas
      showReplay
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Breadcrumb separator"
            value={separator}
            onValueChange={(next) => setSeparator(next as BreadcrumbSeparator)}
            items={[
              { value: "chevron", label: "Chevron", content: <span /> },
              { value: "slash", label: "Slash", content: <span /> },
              { value: "dot", label: "Dot", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Breadcrumb size"
            value={size}
            onValueChange={(next) => setSize(next as BreadcrumbSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
            ]}
          />
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-[580] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            <MorphingText value={collapsed ? "Collapse: Max 3" : "Collapse: Off"} />
          </button>
          <button
            type="button"
            onClick={() => setReveal((prev) => !prev)}
            className="rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-[580] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            <MorphingText value={reveal ? "Initial reveal: On" : "Initial reveal: Off"} />
          </button>
        </div>
      }
    >
      <div className="mx-auto flex min-h-72 w-full max-w-[520px] flex-col justify-center gap-3.5 px-4 py-6">
        <div className="rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="border-b border-[color-mix(in_srgb,var(--border)_65%,transparent)] pb-2.5">
            <Breadcrumb
              key={reveal ? "reveal-on" : "reveal-off"}
              items={breadcrumbItems}
              separator={separator}
              size={size}
              reveal={reveal}
              maxItems={collapsed ? 3 : undefined}
            />
          </div>

          <div className="mt-2 flex flex-col gap-0.5">
            {entries.map((entry) => {
              const isFolder = entry.kind === "folder";
              const isSelected = !isFolder && selectedFile === entry.name;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleOpenEntry(entry)}
                  className={[
                    "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-compact)] px-2.5 py-2 text-left text-[13px] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] focus-visible:-outline-offset-2",
                    isSelected ? "bg-[var(--surface-muted)] text-[var(--text)]" : "text-[var(--text)]",
                  ].join(" ")}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {isFolder ? (
                      <Folder className="size-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                    ) : (
                      <FileCode2 className="size-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                    )}
                    <span className="truncate">{entry.name}</span>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    {entry.meta ? <span>{entry.meta}</span> : null}
                    {isFolder ? <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="m-0 text-center text-xs text-[var(--text-secondary)]">
          <MorphingText value={statusText} />
        </p>
      </div>
    </PreviewCanvas>
  );
}
