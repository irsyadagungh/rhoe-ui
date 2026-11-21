"use client";

import { useState } from "react";
import { Slider } from "@/registry/components/slider/slider";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function SliderSandbox() {
  const [mode, setMode] = useState<"single" | "range" | "marks">("single");
  const [singleValue, setSingleValue] = useState(12);
  const [rangeValue, setRangeValue] = useState<[number, number]>([20, 75]);
  const [tempValue, setTempValue] = useState(0.5);

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Slider mode"
          value={mode}
          onValueChange={(next) => setMode(next as "single" | "range" | "marks")}
          items={[
            { value: "single", label: "Single", content: <span /> },
            { value: "range", label: "Dual range", content: <span /> },
            { value: "marks", label: "Stepped marks", content: <span /> },
          ]}
        />
      }
    >
      <div className="mx-auto flex min-h-56 w-full max-w-[380px] items-center px-4 py-6">
        {mode === "single" ? (
          <Slider
            label="Team seats"
            min={1}
            max={30}
            step={1}
            showValue
            value={singleValue}
            formatValue={(val) => `${val} ${val === 1 ? "seat" : "seats"}`}
            onValueChange={setSingleValue}
          />
        ) : mode === "range" ? (
          <Slider
            range
            label="Price filter"
            min={0}
            max={100}
            step={5}
            showValue
            value={rangeValue}
            formatValue={(val) => `$${val}`}
            onValueChange={setRangeValue}
          />
        ) : (
          <Slider
            label="Temperature"
            min={0}
            max={1}
            step={0.25}
            showValue
            value={tempValue}
            formatValue={(val) => val.toFixed(2)}
            marks={[
              { value: 0, label: "Precise" },
              { value: 0.5, label: "Balanced" },
              { value: 1, label: "Creative" },
            ]}
            onValueChange={setTempValue}
          />
        )}
      </div>
    </PreviewCanvas>
  );
}
