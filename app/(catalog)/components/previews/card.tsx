"use client";

import { useState } from "react";
import { ArrowUpRight, Layers } from "lucide-react";
import { Card, type CardVariant } from "@/registry/components/card/card";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import { Switch } from "@/registry/components/switch/switch";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function CardSandbox() {
  const [variant, setVariant] = useState<CardVariant>("bordered");
  const [spotlight, setSpotlight] = useState(true);
  const [status, setStatus] = useState("Click the card or its footer action button.");

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Card surface variant"
          value={variant}
          onValueChange={(next) => setVariant(next as CardVariant)}
          items={[
            { value: "bordered", label: "Bordered", content: <span /> },
            { value: "filled", label: "Filled", content: <span /> },
            { value: "elevated", label: "Elevated", content: <span /> },
          ]}
        />
      }
    >
      <div className="flex w-full flex-col items-center justify-center gap-5 px-4 py-6 sm:px-6">
        <div className="w-full max-w-[380px]">
          <Card
            variant={variant}
            spotlight={spotlight}
            icon={<Layers aria-hidden="true" />}
            title="Motion Tokens"
            subtitle="Spring & timing presets"
            badge="Ready"
            badgeTone="success"
            description="Shared physics curves and duration tokens that automatically adapt when users prefer reduced motion."
            footerContext="Updated 2h ago"
            onClick={() => setStatus("Opened Motion Tokens card directly.")}
            action={{
              label: "Configure",
              variant: "bordered",
              icon: <ArrowUpRight size={14} aria-hidden="true" />,
              onClick: () => setStatus("Triggered Configure button inside card."),
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Switch
            label="Spotlight"
            checked={spotlight}
            onCheckedChange={setSpotlight}
          />
          <p className="text-xs text-[var(--text-secondary)]">
            <MorphingText value={status} />
          </p>
        </div>
      </div>
    </PreviewCanvas>
  );
}
