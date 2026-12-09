"use client";

import { useState } from "react";
import {
  formatColor,
  parseColor,
} from "@/registry/components/color-picker/color-math";
import {
  ColorPicker,
  type ColorFormat,
  type ColorPickerMode,
  type ColorPickerVariant,
} from "@/registry/components/color-picker/color-picker";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function ColorPickerSandbox() {
  const [variant, setVariant] = useState<ColorPickerVariant>("full");
  const [pickerMode, setPickerMode] = useState<ColorPickerMode>("area");
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [alphaMode, setAlphaMode] = useState<"on" | "off">("on");
  const [color, setColor] = useState("#3B82F6");

  const handleFormatChange = (nextFormat: ColorFormat) => {
    setFormat(nextFormat);
    const parsed = parseColor(color);
    if (parsed) {
      setColor(formatColor(parsed, nextFormat, alphaMode === "on"));
    }
  };

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Color picker variant"
            value={variant}
            onValueChange={(next) => setVariant(next as ColorPickerVariant)}
            items={[
              { value: "full", label: "Full", content: <span /> },
              { value: "compact", label: "Compact", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Color picker mode"
            value={pickerMode}
            onValueChange={(next) => setPickerMode(next as ColorPickerMode)}
            items={[
              { value: "area", label: "2D Area", content: <span /> },
              { value: "sliders", label: "Sliders", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Color format"
            value={format}
            onValueChange={(next) => handleFormatChange(next as ColorFormat)}
            items={[
              { value: "hex", label: "HEX", content: <span /> },
              { value: "rgb", label: "RGB", content: <span /> },
              { value: "hsl", label: "HSL", content: <span /> },
              { value: "oklch", label: "OKLCH", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Alpha channel"
            value={alphaMode}
            onValueChange={(next) => setAlphaMode(next as "on" | "off")}
            items={[
              { value: "on", label: "Alpha on", content: <span /> },
              { value: "off", label: "Opaque", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="mx-auto flex min-h-[460px] w-full max-w-[360px] flex-col items-center justify-start px-4 pt-10 pb-8">
        <ColorPicker
          variant={variant}
          pickerMode={pickerMode}
          label="Brand accent"
          value={color}
          onValueChange={setColor}
          format={format}
          onFormatChange={setFormat}
          showAlpha={alphaMode === "on"}
        />
      </div>
    </PreviewCanvas>
  );
}
