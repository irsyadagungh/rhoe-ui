"use client";

import { useState } from "react";
import { LogOut, Settings, UserRound } from "lucide-react";
import { Avatar, AvatarGroup } from "@/registry/components/avatar/avatar";
import {
  AvatarInfo,
  type AvatarInfoPlacement,
  type AvatarInfoVariant,
} from "@/registry/components/avatar-info/avatar-info";
import { Dialog } from "@/registry/components/dialog/dialog";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function AvatarExample({ grouped = false }: { grouped?: boolean }) {
  const items = ["Ava Morgan", "Noah Lee", "Maya Chen", "Leo Martin", "Isla Jackson"].map((name) => ({ name }));
  return <div className="flex min-h-40 items-center justify-center p-8">{grouped ? <AvatarGroup items={items} /> : <Avatar name="Ava Morgan" />}</div>;
}

export function AvatarInfoExample({
  side = "right",
  placement = "top",
  variant = "compact",
}: {
  side?: "left" | "right";
  placement?: AvatarInfoPlacement;
  variant?: AvatarInfoVariant;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div
      className={[
        "flex min-h-80 w-full justify-center px-12 py-8",
        placement === "bottom" ? "items-end" : "items-start",
      ].join(" ")}
    >
      <AvatarInfo
        name="Ava Morgan"
        email="ava@example.com"
        side={side}
        placement={placement}
        variant={variant}
        items={[
          { id: "profile", label: "Profile", icon: <UserRound />, onSelect: () => {} },
          { id: "settings", label: "Settings", icon: <Settings />, onSelect: () => {} },
        ]}
        signOutDialogOpen={dialogOpen}
        signOutTrigger={
          <Dialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            title="Sign out?"
            description="You will need to sign in again to access your account."
            tone="danger"
            height={220}
            continueLabel="Sign out"
            onContinue={() => {}}
            trigger={
              <button
                type="button"
                className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-[var(--danger-surface-foreground)] focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
              >
                <LogOut className="size-4" />
                Sign out
              </button>
            }
          />
        }
      />
    </div>
  );
}

export function AvatarInfoSandbox() {
  const [variant, setVariant] = useState<AvatarInfoVariant>("compact");
  const [placement, setPlacement] = useState<AvatarInfoPlacement>("top");
  const [side, setSide] = useState<"left" | "right">("right");

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Avatar info variant"
            value={variant}
            onValueChange={(value) => setVariant(value as AvatarInfoVariant)}
            items={[
              { value: "compact", label: "Compact", content: <span /> },
              { value: "full", label: "Full", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Avatar info placement"
            value={placement}
            onValueChange={(value) => setPlacement(value as AvatarInfoPlacement)}
            items={[
              { value: "top", label: "Top", content: <span /> },
              { value: "bottom", label: "Bottom", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Avatar info side"
            value={side}
            onValueChange={(value) => setSide(value as "left" | "right")}
            items={[
              { value: "right", label: "Right", content: <span /> },
              { value: "left", label: "Left", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <AvatarInfoExample side={side} placement={placement} variant={variant} />
    </PreviewCanvas>
  );
}
