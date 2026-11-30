"use client";

import { useState } from "react";
import {
  DonutChart,
  type DonutChartBreakdown,
  type DonutChartBreakdownPlacement,
  type DonutChartVariant,
} from "@/registry/components/donut-chart/donut-chart";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const datasets = {
  "7d": [
    { label: "Subscriptions", value: 18400 },
    { label: "Enterprise", value: 11200 },
    { label: "Add-ons", value: 6450 },
    { label: "Services", value: 3850 },
  ],
  "30d": [
    { label: "Subscriptions", value: 74200 },
    { label: "Enterprise", value: 48600 },
    { label: "Add-ons", value: 23400 },
    { label: "Services", value: 14800 },
  ],
  "90d": [
    { label: "Subscriptions", value: 218000 },
    { label: "Enterprise", value: 156400 },
    { label: "Add-ons", value: 68200 },
    { label: "Services", value: 41900 },
  ],
};

const ranges = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
];

export function DonutChartSandbox() {
  const [variant, setVariant] = useState<DonutChartVariant>("bordered");
  const [breakdown, setBreakdown] = useState<DonutChartBreakdown>("full");
  const [placement, setPlacement] = useState<DonutChartBreakdownPlacement>("right");
  const [range, setRange] = useState<keyof typeof datasets>("30d");

  const isWideLayout = breakdown !== "none" && placement === "right";

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Donut chart surface variant"
          value={variant}
          onValueChange={(next) => setVariant(next as DonutChartVariant)}
          items={[
            { value: "bordered", label: "Bordered", content: <span /> },
            { value: "filled", label: "Filled", content: <span /> },
            { value: "ghost", label: "Ghost", content: <span /> },
          ]}
        />
      }
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 p-4 sm:p-6">
        <div className="flex w-full flex-wrap items-center justify-center gap-3 sm:justify-between">
          <Tabs
            variant="grouped"
            ariaLabel="Breakdown style"
            value={breakdown}
            onValueChange={(next) => setBreakdown(next as DonutChartBreakdown)}
            panelClassName="hidden"
            items={[
              { value: "full", label: "Full", content: null },
              { value: "compact", label: "Compact", content: null },
              { value: "none", label: "Donut only", content: null },
            ]}
          />
          {breakdown !== "none" ? (
            <Tabs
              variant="grouped"
              ariaLabel="Breakdown placement"
              value={placement}
              onValueChange={(next) => setPlacement(next as DonutChartBreakdownPlacement)}
              panelClassName="hidden"
              items={[
                { value: "right", label: "Right", content: null },
                { value: "bottom", label: "Bottom", content: null },
              ]}
            />
          ) : null}
        </div>

        <div
          className={[
            "w-full transition-[max-width] duration-[var(--duration-standard)] ease-[var(--ease-standard)]",
            isWideLayout ? "max-w-[580px]" : "max-w-[400px]",
          ].join(" ")}
        >
          <DonutChart
            variant={variant}
            breakdown={breakdown}
            breakdownPlacement={placement}
            data={datasets[range]}
            title="Revenue mix"
            description="Share by revenue stream."
            totalLabel="Total revenue"
            ranges={ranges}
            range={range}
            onRangeChange={(next) => setRange(next as keyof typeof datasets)}
            format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          />
        </div>
      </div>
    </PreviewCanvas>
  );
}
