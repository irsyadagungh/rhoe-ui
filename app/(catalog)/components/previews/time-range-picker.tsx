"use client";

import { useState } from "react";
import { Tabs } from "@/registry/components/tabs/tabs";
import {
  TimeRangePicker,
  type TimeRange,
  type WheelClockHourCycle,
} from "@/registry/components/time-range-picker/time-range-picker";
import { PreviewCanvas } from "../preview-canvas";

export function TimeRangePickerSandbox() {
  const [variant, setVariant] = useState<"filled" | "bordered">("filled");
  const [hourCycle, setHourCycle] = useState<WheelClockHourCycle>("24h");
  const [overnight, setOvernight] = useState<"clamped" | "overnight">("clamped");
  const [range, setRange] = useState<TimeRange>({ from: "09:00", to: "17:00" });

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={(
        <div className="flex flex-wrap gap-3">
          <Tabs
            variant="flat"
            ariaLabel="Time range picker variant"
            value={variant}
            onValueChange={(next) => setVariant(next as "filled" | "bordered")}
            items={[
              { value: "filled", label: "Filled", content: <span /> },
              { value: "bordered", label: "Bordered", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Hour cycle"
            value={hourCycle}
            onValueChange={(next) => setHourCycle(next as WheelClockHourCycle)}
            items={[
              { value: "24h", label: "24h", content: <span /> },
              { value: "12h", label: "12h", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Range clamping"
            value={overnight}
            onValueChange={(next) => setOvernight(next as "clamped" | "overnight")}
            items={[
              { value: "clamped", label: "Clamped", content: <span /> },
              { value: "overnight", label: "Overnight", content: <span /> },
            ]}
          />
        </div>
      )}
    >
      <div className="flex min-h-[30rem] w-full items-start justify-center p-8 pt-20">
        <div className="w-full max-w-md">
          <TimeRangePicker
            label="Focus block"
            value={range}
            onValueChange={setRange}
            variant={variant}
            hourCycle={hourCycle}
            allowOvernight={overnight === "overnight"}
          />
        </div>
      </div>
    </PreviewCanvas>
  );
}
