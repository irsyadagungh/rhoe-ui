"use client";

import { useState } from "react";
import { Tabs } from "@/registry/components/tabs/tabs";
import {
  TimePicker,
  type WheelClockHourCycle,
} from "@/registry/components/time-picker/time-picker";
import { PreviewCanvas } from "../preview-canvas";

export function TimePickerSandbox() {
  const [variant, setVariant] = useState<"filled" | "bordered">("filled");
  const [hourCycle, setHourCycle] = useState<WheelClockHourCycle>("24h");
  const [panelWidth, setPanelWidth] = useState<"full" | "three-quarter" | "custom">("full");
  const [time, setTime] = useState("09:30");

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={(
        <div className="flex flex-wrap gap-3">
          <Tabs
            variant="flat"
            ariaLabel="Time picker variant"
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
            ariaLabel="Panel width"
            value={panelWidth}
            onValueChange={(next) => setPanelWidth(next as typeof panelWidth)}
            items={[
              { value: "full", label: "Full", content: <span /> },
              { value: "three-quarter", label: "75%", content: <span /> },
              { value: "custom", label: "260px", content: <span /> },
            ]}
          />
        </div>
      )}
    >
      <div className="flex min-h-[28rem] w-full items-start justify-center p-8 pt-20">
        <div className="w-full max-w-md">
          <TimePicker
            label="Standup time"
            value={time}
            onValueChange={setTime}
            variant={variant}
            hourCycle={hourCycle}
            panelWidth={panelWidth === "custom" ? 260 : panelWidth}
          />
        </div>
      </div>
    </PreviewCanvas>
  );
}
