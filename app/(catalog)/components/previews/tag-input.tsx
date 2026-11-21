"use client";

import { useState } from "react";
import { Tag } from "lucide-react";
import { Tabs } from "@/registry/components/tabs/tabs";
import {
  TagInput,
  type TagInputLayout,
  type TagInputPlacement,
  type TagInputVariant,
} from "@/registry/components/tag-input/tag-input";
import { PreviewCanvas } from "../preview-canvas";

export function TagInputSandbox() {
  const [placement, setPlacement] = useState<TagInputPlacement>("bottom");
  const [layout, setLayout] = useState<TagInputLayout>("wrap");
  const [variant, setVariant] = useState<TagInputVariant>("filled");
  const [tags, setTags] = useState<string[]>([
    "Design system",
    "Motion",
    "Minimal",
    "Typography",
  ]);

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Tag placement"
            value={placement}
            onValueChange={(next) => setPlacement(next as TagInputPlacement)}
            items={[
              { value: "bottom", label: "Bottom", content: <span /> },
              { value: "top", label: "Top", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Tag layout"
            value={layout}
            onValueChange={(next) => setLayout(next as TagInputLayout)}
            items={[
              { value: "wrap", label: "Wrap (stack)", content: <span /> },
              { value: "scroll", label: "Scroll (inline)", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Input variant"
            value={variant}
            onValueChange={(next) => setVariant(next as TagInputVariant)}
            items={[
              { value: "filled", label: "Filled", content: <span /> },
              { value: "bordered", label: "Bordered", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-center px-4 py-8">
        <TagInput
          variant={variant}
          tagPlacement={placement}
          tagLayout={layout}
          label="Topics"
          hint="Press Enter or comma to add. Backspace highlights and removes the last tag."
          placeholder="Add topic..."
          maxTags={10}
          clearable
          prefixIcon={<Tag />}
          value={tags}
          onValueChange={setTags}
        />
      </div>
    </PreviewCanvas>
  );
}
