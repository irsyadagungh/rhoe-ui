"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  InviteModal,
  type InviteMember,
  type InviteModalTriggerVariant,
} from "@/registry/blocks/invite-modal/invite-modal";
import { Button } from "@/registry/components/button/button";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../../components/preview-canvas";

const INITIAL_MEMBERS: InviteMember[] = [
  {
    id: "ava",
    name: "Ava Morgan",
    email: "ava@rhoe.ui",
    role: "admin",
    presence: "online",
    isOwner: true,
  },
  {
    id: "kai",
    name: "Kai Chen",
    email: "kai@rhoe.ui",
    role: "edit",
    presence: "online",
  },
  {
    id: "nia",
    name: "Nia Patel",
    email: "nia@rhoe.ui",
    role: "edit",
    presence: "busy",
  },
  {
    id: "leo",
    name: "Leo Park",
    email: "leo@rhoe.ui",
    role: "view",
    presence: "away",
  },
  {
    id: "mina",
    name: "Mina Sato",
    email: "mina@rhoe.ui",
    role: "view",
    status: "pending",
  },
  {
    id: "noah",
    name: "Noah Williams",
    email: "noah@rhoe.ui",
    role: "view",
    presence: "offline",
  },
];

export function InviteModalSandbox() {
  const [triggerVariant, setTriggerVariant] =
    useState<InviteModalTriggerVariant>("avatar-group");
  const [maxVisible, setMaxVisible] = useState("3");
  const [members, setMembers] = useState<InviteMember[]>(INITIAL_MEMBERS);

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <Tabs
            variant="flat"
            ariaLabel="Trigger variant"
            value={triggerVariant}
            onValueChange={(next) =>
              setTriggerVariant(next as InviteModalTriggerVariant)
            }
            items={[
              { value: "avatar-group", label: "AvatarGroup morph", content: <span /> },
              { value: "button", label: "Button trigger", content: <span /> },
            ]}
          />
          {triggerVariant === "avatar-group" ? (
            <Tabs
              variant="flat"
              ariaLabel="Visible avatars before +N"
              value={maxVisible}
              onValueChange={setMaxVisible}
              items={[
                { value: "2", label: "Max 2 (+4)", content: <span /> },
                { value: "3", label: "Max 3 (+3)", content: <span /> },
                { value: "4", label: "Max 4 (+2)", content: <span /> },
              ]}
            />
          ) : null}
          <Button
            type="button"
            variant="text"
            size="small"
            icon={<RotateCcw />}
            onClick={() => setMembers(INITIAL_MEMBERS)}
          >
            Reset members
          </Button>
        </div>
      }
    >
      <div className="flex min-h-[24rem] w-full flex-col items-center justify-center gap-4 p-6">
        <InviteModal
          triggerVariant={triggerVariant}
          maxVisibleAvatars={Number(maxVisible)}
          members={members}
          onMembersChange={setMembers}
          onInvite={async () => {
            await new Promise((resolve) => setTimeout(resolve, 650));
          }}
        />
        <p className="text-center text-xs text-[var(--text-secondary)]">
          {triggerVariant === "avatar-group"
            ? "Click any avatar or +N to morph the pill into the modal and glide avatars into the list."
            : "Click the button to open the invite modal with spatial morphing."}
        </p>
      </div>
    </PreviewCanvas>
  );
}
