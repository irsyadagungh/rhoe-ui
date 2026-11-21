"use client";

import { useState } from "react";
import { Tabs } from "@/registry/components/tabs/tabs";
import {
  WheelClock,
  type TimeValueType,
  type WheelClockHourCycle,
} from "@/registry/components/wheel-clock/wheel-clock";
import { PreviewCanvas } from "../preview-canvas";

export function WheelClockSandbox() {
  const [hourCycle, setHourCycle] = useState<WheelClockHourCycle>("24h");
  const [showSeconds, setShowSeconds] = useState<"off" | "on">("off");
  const [valueType, setValueType] = useState<TimeValueType>("string");
  const [stringTime, setStringTime] = useState("09:30");
  const [objectTime, setObjectTime] = useState({ hours: 9, minutes: 30, seconds: 0 });
  const [dateTime, setDateTime] = useState(() => {
    const d = new Date();
    d.setHours(9, 30, 0, 0);
    return d;
  });

  const formattedPreview = valueType === "string"
    ? JSON.stringify(stringTime)
    : valueType === "object"
      ? JSON.stringify(objectTime)
      : dateTime.toTimeString().slice(0, 8);

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={(
        <div className="flex flex-wrap gap-3">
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
            ariaLabel="Seconds column"
            value={showSeconds}
            onValueChange={(next) => setShowSeconds(next as "off" | "on")}
            items={[
              { value: "off", label: "HH:MM", content: <span /> },
              { value: "on", label: "HH:MM:SS", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Value type variant"
            value={valueType}
            onValueChange={(next) => setValueType(next as TimeValueType)}
            items={[
              { value: "string", label: "String", content: <span /> },
              { value: "object", label: "Object", content: <span /> },
              { value: "date", label: "Date", content: <span /> },
            ]}
          />
        </div>
      )}
    >
      <div className="flex min-h-[26rem] w-full flex-col items-center justify-center gap-3 py-6">
        {valueType === "string" ? (
          <WheelClock
            valueType="string"
            value={stringTime}
            onValueChange={setStringTime}
            hourCycle={hourCycle}
            showSeconds={showSeconds === "on"}
          />
        ) : valueType === "object" ? (
          <WheelClock
            valueType="object"
            value={objectTime}
            onValueChange={(next) => setObjectTime({ hours: next.hours, minutes: next.minutes, seconds: next.seconds ?? 0 })}
            hourCycle={hourCycle}
            showSeconds={showSeconds === "on"}
          />
        ) : (
          <WheelClock
            valueType="date"
            value={dateTime}
            onValueChange={setDateTime}
            hourCycle={hourCycle}
            showSeconds={showSeconds === "on"}
          />
        )}
        <p className="text-xs font-mono text-[var(--text-secondary)]">
          value ({valueType}): {formattedPreview}
        </p>
      </div>
    </PreviewCanvas>
  );
}
