"use client";

import { useState } from "react";
import { UserMinus, UserPlus } from "lucide-react";
import {
  AvatarGroup,
  type AvatarGroupMember,
  type AvatarGroupMode,
} from "@/registry/components/avatar-group/avatar-group";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const ALL_MEMBERS: readonly AvatarGroupMember[] = [
  { id: "ava", name: "Ava Morgan", role: "Design Engineer", status: "online" },
  { id: "kai", name: "Kai Chen", role: "Frontend Architect", status: "online" },
  { id: "nia", name: "Nia Patel", role: "Product Lead", status: "busy" },
  { id: "leo", name: "Leo Park", role: "Motion Systems", status: "away" },
  { id: "mina", name: "Mina Sato", role: "Staff Designer", status: "online" },
  { id: "omar", name: "Omar Faruq", role: "Backend Engineer", status: "offline" },
  { id: "clara", name: "Clara Vance", role: "Design Ops", status: "online" },
  { id: "devon", name: "Devon Brooks", role: "Accessibility Lead", status: "away" },
  { id: "hana", name: "Hana Takahashi", role: "QA Engineer", status: "online" },
  { id: "soren", name: "Soren Lind", role: "Platform Engineer", status: "offline" },
];

export function AvatarGroupSandbox() {
  const [mode, setMode] = useState<AvatarGroupMode>("morph");
  const [count, setCount] = useState(7);
  const [lastSelected, setLastSelected] = useState<string>("Click the group or +N pill");

  const activeMembers = ALL_MEMBERS.slice(0, count);

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Avatar group expand mode"
            value={mode}
            onValueChange={(next) => setMode(next as AvatarGroupMode)}
            items={[
              { value: "morph", label: "Morph", content: <span /> },
              { value: "roster", label: "Roster", content: <span /> },
              { value: "none", label: "None", content: <span /> },
            ]}
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={count <= 2}
              onClick={() => setCount((prev) => Math.max(2, prev - 1))}
              className="inline-flex items-center gap-1 rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-[580] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)] disabled:opacity-40"
            >
              <UserMinus className="size-3.5" aria-hidden="true" />
              Remove
            </button>
            <button
              type="button"
              disabled={count >= ALL_MEMBERS.length}
              onClick={() => setCount((prev) => Math.min(ALL_MEMBERS.length, prev + 1))}
              className="inline-flex items-center gap-1 rounded-[var(--radius-compact)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-[580] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)] disabled:opacity-40"
            >
              <UserPlus className="size-3.5" aria-hidden="true" />
              Add
            </button>
          </div>
        </div>
      }
    >
      <div className="mx-auto flex min-h-[340px] w-full max-w-[460px] flex-col items-center justify-start gap-4 px-4 pt-12 pb-6">
        <AvatarGroup
          items={activeMembers}
          max={4}
          size={44}
          mode={mode}
          title="Design Team"
          onMemberSelect={(member) => setLastSelected(`${member.name} (${member.role ?? "Member"})`)}
        />
        <p className="m-0 text-xs text-[var(--text-secondary)]">
          Selected:{" "}
          <span className="font-[600] text-[var(--text)]">
            <MorphingText value={lastSelected} />
          </span>
        </p>
      </div>
    </PreviewCanvas>
  );
}
