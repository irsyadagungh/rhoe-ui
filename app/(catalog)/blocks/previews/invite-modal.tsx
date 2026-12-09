"use client";

import { useState } from "react";
import {
  InviteModal,
  type InviteMember,
} from "@/registry/blocks/invite-modal/invite-modal";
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
  const [members, setMembers] = useState<InviteMember[]>(INITIAL_MEMBERS);

  return (
    <PreviewCanvas showReplay={false}>
      <div className="flex min-h-[24rem] w-full flex-col items-center justify-center gap-4 p-6">
        <InviteModal
          triggerVariant="avatar-group"
          maxVisibleAvatars={3}
          members={members}
          onMembersChange={setMembers}
          onInvite={async () => {
            await new Promise((resolve) => setTimeout(resolve, 650));
          }}
        />
        <p className="text-center text-xs text-[var(--text-secondary)]">
          Click any avatar or +N to morph the pill into the modal and glide avatars into the list.
        </p>
      </div>
    </PreviewCanvas>
  );
}
