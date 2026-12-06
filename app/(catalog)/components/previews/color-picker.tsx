"use client";

import { useState } from "react";
import {
  formatColor,
  hsvaToHsla,
  hsvaToRgba,
  parseColor,
  rgbaToOklcha,
} from "@/registry/components/color-picker/color-math";
import {
  ColorPicker,
  type ColorFormat,
  type ColorPickerMode,
  type ColorPickerVariant,
} from "@/registry/components/color-picker/color-picker";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import { RollingNumber } from "@/registry/components/rolling-number/rolling-number";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const INT_FMT: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 0 };
const DEC1_FMT: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 1 };
const DEC3_FMT: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 3 };

function SelectedColorValue({
  color,
  format,
  showAlpha,
}: {
  color: string;
  format: ColorFormat;
  showAlpha: boolean;
}) {
  const [prevFormat, setPrevFormat] = useState<ColorFormat>(format);
  const [prevColor, setPrevColor] = useState(color);
  const [changeSource, setChangeSource] = useState<"value" | "format">("value");

  if (prevFormat !== format) {
    setPrevFormat(format);
    setPrevColor(color);
    setChangeSource("format");
  } else if (prevColor !== color) {
    setPrevColor(color);
    setChangeSource("value");
  }

  const parsed = parseColor(color);
  const showRolling = changeSource === "value" && format !== "hex" && parsed !== null;
  const hasAlpha = showAlpha && parsed !== null && parsed.a < 0.999;
  const alphaPct = parsed ? Math.round(parsed.a * 100) : 100;

  const renderRolling = () => {
    if (!parsed) return null;
    if (format === "rgb") {
      const rgba = hsvaToRgba(parsed);
      return (
        <>
          <span>rgb(</span>
          <RollingNumber value={rgba.r} locale="en-US" format={INT_FMT} />
          <span> </span>
          <RollingNumber value={rgba.g} locale="en-US" format={INT_FMT} />
          <span> </span>
          <RollingNumber value={rgba.b} locale="en-US" format={INT_FMT} />
          {hasAlpha ? (
            <>
              <span> / </span>
              <RollingNumber value={alphaPct} locale="en-US" format={INT_FMT} />
              <span>%</span>
            </>
          ) : null}
          <span>)</span>
        </>
      );
    }
    if (format === "hsl") {
      const hsla = hsvaToHsla(parsed);
      return (
        <>
          <span>hsl(</span>
          <RollingNumber value={Math.round(hsla.h)} locale="en-US" format={INT_FMT} />
          <span> </span>
          <RollingNumber value={Math.round(hsla.s)} locale="en-US" format={INT_FMT} />
          <span>% </span>
          <RollingNumber value={Math.round(hsla.l)} locale="en-US" format={INT_FMT} />
          <span>%</span>
          {hasAlpha ? (
            <>
              <span> / </span>
              <RollingNumber value={alphaPct} locale="en-US" format={INT_FMT} />
              <span>%</span>
            </>
          ) : null}
          <span>)</span>
        </>
      );
    }
    if (format === "oklch") {
      const oklch = rgbaToOklcha(hsvaToRgba(parsed));
      return (
        <>
          <span>oklch(</span>
          <RollingNumber value={Number((oklch.l * 100).toFixed(1))} locale="en-US" format={DEC1_FMT} />
          <span>% </span>
          <RollingNumber value={Number(oklch.c.toFixed(3))} locale="en-US" format={DEC3_FMT} />
          <span> </span>
          <RollingNumber value={Number(oklch.h.toFixed(1))} locale="en-US" format={DEC1_FMT} />
          {hasAlpha ? (
            <>
              <span> / </span>
              <RollingNumber value={alphaPct} locale="en-US" format={INT_FMT} />
              <span>%</span>
            </>
          ) : null}
          <span>)</span>
        </>
      );
    }
    return null;
  };

  return (
    <span className="relative inline-flex max-w-full items-center whitespace-pre">
      <span
        aria-hidden={showRolling || undefined}
        className={showRolling ? "pointer-events-none invisible absolute inset-0 inline-flex items-center" : "inline-flex items-center"}
      >
        <MorphingText value={color} />
      </span>
      {format !== "hex" && parsed ? (
        <span
          aria-hidden={!showRolling || undefined}
          className={showRolling ? "inline-flex items-center" : "pointer-events-none invisible absolute inset-0 inline-flex items-center"}
        >
          {renderRolling()}
        </span>
      ) : null}
    </span>
  );
}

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
      <div className="mx-auto flex min-h-[460px] w-full max-w-[360px] flex-col items-center justify-start gap-6 px-4 pt-10 pb-8">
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

        <div className="flex w-full items-center gap-3 rounded-[18px] border border-[color-mix(in_srgb,var(--border)_70%,transparent)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          <span
            aria-hidden="true"
            style={{ backgroundColor: color }}
            className="size-7 shrink-0 rounded-full ring-1 ring-inset ring-black/10 dark:ring-white/15"
          />
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] text-[var(--text-secondary)]">Selected value</span>
            <span className="block truncate font-mono text-xs font-medium tabular-nums text-[var(--text)]">
              <SelectedColorValue
                color={color}
                format={format}
                showAlpha={alphaMode === "on"}
              />
            </span>
          </div>
        </div>
      </div>
    </PreviewCanvas>
  );
}
