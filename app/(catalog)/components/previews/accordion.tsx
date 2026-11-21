"use client";

import { useState } from "react";
import {
  Accordion,
  type AccordionItem,
  type AccordionVariant,
} from "@/registry/components/accordion/accordion";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const DEMO_ITEMS: readonly AccordionItem[] = [
  {
    value: "tokens",
    title: "Zero-lock-in token architecture",
    meta: "CSS",
    content:
      "Components consume semantic CSS custom properties with safe defaults. Override them directly or connect an existing Tailwind theme through the adapter.",
  },
  {
    value: "motion",
    title: "Live physics presets",
    meta: "5 modes",
    content:
      "Switch between spring, bounce, snappy, smooth, and reduced motion globally at runtime without changing individual component props.",
  },
  {
    value: "ownership",
    title: "Direct source ownership",
    meta: "CLI",
    content:
      "Every component installs cleanly into your repository so you can inspect, adapt, and ship without opaque wrapper dependencies.",
  },
];

export function AccordionSandbox() {
  const [variant, setVariant] = useState<AccordionVariant>("flush");
  const [selectionMode, setSelectionMode] = useState<"single" | "multiple">(
    "single",
  );

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Accordion variant"
            value={variant}
            onValueChange={(next) => setVariant(next as AccordionVariant)}
            items={[
              { value: "flush", label: "Flush", content: <span /> },
              { value: "bordered", label: "Bordered", content: <span /> },
              { value: "separated", label: "Separated", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Selection type"
            value={selectionMode}
            onValueChange={(next) =>
              setSelectionMode(next as "single" | "multiple")
            }
            items={[
              { value: "single", label: "Single", content: <span /> },
              { value: "multiple", label: "Multiple", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="mx-auto flex min-h-72 w-full max-w-[480px] items-center px-3 py-6">
        {selectionMode === "multiple" ? (
          <Accordion
            type="multiple"
            variant={variant}
            defaultValue={["tokens"]}
            items={DEMO_ITEMS}
          />
        ) : (
          <Accordion
            type="single"
            variant={variant}
            defaultValue="tokens"
            items={DEMO_ITEMS}
          />
        )}
      </div>
    </PreviewCanvas>
  );
}
