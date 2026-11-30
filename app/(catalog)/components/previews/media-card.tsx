"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  MediaCard,
  type MediaCardVariant,
} from "@/registry/components/media-card/media-card";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import { Switch } from "@/registry/components/switch/switch";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function MediaCardSandbox() {
  const [variant, setVariant] = useState<MediaCardVariant>("bordered");
  const [spotlight, setSpotlight] = useState(false);
  const [status, setStatus] = useState("Hover to zoom the photo, or click the card.");

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Media card variant"
          value={variant}
          onValueChange={(next) => setVariant(next as MediaCardVariant)}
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
          <MediaCard
            variant={variant}
            spotlight={spotlight}
            aspectRatio="16/9"
            image="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80"
            imageAlt="Glacial valley reflections at dusk"
            badge="Case Study"
            badgeTone="neutral"
            title="Alpine Telemetry"
            description="Real-time spatial interfaces designed for clarity in low-contrast field conditions."
            footerContext="6 min read · Nov 2026"
            onClick={() => setStatus("Opened Alpine Telemetry via card click.")}
            action={{
              label: "Read",
              icon: <ArrowUpRight size={14} aria-hidden="true" />,
              onClick: () => setStatus("Clicked Read button inside footer."),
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
