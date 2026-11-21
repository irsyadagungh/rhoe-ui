"use client";

import { useState } from "react";
import { Code2, Globe, Sparkles } from "lucide-react";
import {
  SegmentedControl,
  type SegmentedControlSize,
  type SegmentedControlVariant,
} from "@/registry/components/segmented-control/segmented-control";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

type ContentStyle = "label" | "icons" | "badge";

export function SegmentedControlSandbox() {
  const [variant, setVariant] = useState<SegmentedControlVariant>("filled");
  const [size, setSize] = useState<SegmentedControlSize>("medium");
  const [style, setStyle] = useState<ContentStyle>("label");
  const [value, setValue] = useState("ask");

  const items =
    style === "icons"
      ? [
          { value: "ask", label: "Ask", icon: <Sparkles /> },
          { value: "web", label: "Web", icon: <Globe /> },
          { value: "code", label: "Code", icon: <Code2 /> },
        ]
      : style === "badge"
        ? [
            { value: "ask", label: "Monthly" },
            { value: "web", label: "Annual", badge: "-20%" },
          ]
        : [
            { value: "ask", label: "Overview" },
            { value: "web", label: "Activity" },
            { value: "code", label: "Settings" },
          ];

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Control variant"
            value={variant}
            onValueChange={(next) => setVariant(next as SegmentedControlVariant)}
            items={[
              { value: "filled", label: "Filled", content: <span /> },
              { value: "bordered", label: "Bordered", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Content style"
            value={style}
            onValueChange={(next) => setStyle(next as ContentStyle)}
            items={[
              { value: "label", label: "Labels", content: <span /> },
              { value: "icons", label: "With icons", content: <span /> },
              { value: "badge", label: "With badge", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Control size"
            value={size}
            onValueChange={(next) => setSize(next as SegmentedControlSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
              { value: "large", label: "Large", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="grid min-h-52 place-items-center px-4">
        <SegmentedControl
          variant={variant}
          size={size}
          items={items}
          value={value}
          onValueChange={setValue}
          ariaLabel="Segmented control demo"
        />
      </div>
    </PreviewCanvas>
  );
}
