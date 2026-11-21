"use client";

import { useState } from "react";
import {
  CreditCard,
  FileText,
  FolderPlus,
  KeyRound,
  Moon,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { Button } from "@/registry/components/button/button";
import {
  CommandPalette,
  type CommandPaletteItem,
} from "@/registry/components/command-palette/command-palette";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import { PreviewCanvas } from "../preview-canvas";

const COMMAND_ITEMS: readonly CommandPaletteItem[] = [
  {
    id: "new-project",
    label: "Create new project",
    description: "Initialize a repository with default tokens",
    group: "Actions",
    icon: <FolderPlus />,
    shortcut: ["⌘", "N"],
    keywords: ["create", "repo", "init"],
  },
  {
    id: "invite",
    label: "Invite team member",
    description: "Send a role-scoped workspace invite",
    group: "Actions",
    icon: <Users />,
    shortcut: ["I"],
    keywords: ["member", "share", "access"],
  },
  {
    id: "rotate-token",
    label: "Generate registry token",
    description: "Create a scoped CLI token for CI pipelines",
    group: "Actions",
    icon: <KeyRound />,
    keywords: ["api", "key", "auth", "token"],
  },
  {
    id: "docs",
    label: "Open documentation",
    description: "Browse theming, motion presets, and component guides",
    group: "Navigation",
    icon: <FileText />,
    shortcut: ["G", "D"],
    keywords: ["guide", "help", "reference"],
  },
  {
    id: "billing",
    label: "Billing & invoices",
    description: "Manage seats, receipts, and payment methods",
    group: "Navigation",
    icon: <CreditCard />,
    shortcut: ["G", "B"],
    keywords: ["plan", "card", "subscription"],
  },
  {
    id: "settings",
    label: "Workspace settings",
    description: "Configure domains, webhooks, and security",
    group: "Navigation",
    icon: <Settings />,
    shortcut: ["G", "S"],
    keywords: ["preferences", "config"],
  },
  {
    id: "theme",
    label: "Toggle color appearance",
    description: "Switch between light and dark surfaces",
    group: "Appearance",
    icon: <Moon />,
    shortcut: ["⌘", "J"],
    keywords: ["dark", "light", "mode"],
  },
];

export function CommandPaletteSandbox() {
  const [open, setOpen] = useState(false);
  const [lastSelected, setLastSelected] = useState<string>("None yet");

  return (
    <PreviewCanvas showReplay={false}>
      <div className="mx-auto flex min-h-56 w-full max-w-[440px] flex-col items-center justify-center gap-4 px-4 py-6 text-center">
        <Button
          variant="bordered"
          icon={<Search />}
          onClick={() => setOpen(true)}
        >
          <span>Open command palette</span>
          <kbd className="ml-2 rounded-[var(--radius-subtle)] border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
            ⌘K
          </kbd>
        </Button>

        <p className="m-0 text-xs text-[var(--text-secondary)]">
          Last executed command:{" "}
          <span className="font-[600] text-[var(--text)]">
            <MorphingText value={lastSelected} />
          </span>
        </p>

        <CommandPalette
          items={COMMAND_ITEMS}
          open={open}
          onOpenChange={setOpen}
          shortcut={false}
          onSelect={(item) => setLastSelected(item.label)}
        />
      </div>
    </PreviewCanvas>
  );
}
