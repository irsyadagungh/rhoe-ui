"use client";

import { useState } from "react";
import { BarChart, type BarChartVariant } from "@/registry/components/bar-chart/bar-chart";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const weeklyData = [
  { label: "Mon", value: 920 },
  { label: "Tue", value: 1480 },
  { label: "Wed", value: 1180 },
  { label: "Thu", value: 1890 },
  { label: "Fri", value: 1640 },
  { label: "Sat", value: 2240 },
  { label: "Sun", value: 1950 },
];

const monthlyData = [
  { label: "Week 1", value: 9400 },
  { label: "Week 2", value: 12800 },
  { label: "Week 3", value: 11200 },
  { label: "Week 4", value: 15400 },
];

const yearlyData = [
  { label: "Jan", value: 29000 },
  { label: "Feb", value: 34000 },
  { label: "Mar", value: 41000 },
  { label: "Apr", value: 38000 },
  { label: "May", value: 33000 },
  { label: "Jun", value: 28000 },
  { label: "Jul", value: 35000 },
  { label: "Aug", value: 42000 },
  { label: "Sep", value: 46000 },
  { label: "Oct", value: 44000 },
  { label: "Nov", value: 52000 },
  { label: "Dec", value: 49000 },
];

const sumValues = (items: readonly { value: number }[]) =>
  items.reduce((total, item) => total + item.value, 0);

const datasets = {
  weekly: {
    metric: sumValues(weeklyData),
    delta: "+14.8%",
    data: weeklyData,
  },
  monthly: {
    metric: sumValues(monthlyData),
    delta: "+21.4%",
    data: monthlyData,
  },
  yearly: {
    metric: sumValues(yearlyData),
    delta: "+34.2%",
    data: yearlyData,
  },
};

const ranges = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export function BarChartSandbox() {
  const [variant, setVariant] = useState<BarChartVariant>("bordered");
  const [range, setRange] = useState<keyof typeof datasets>("weekly");
  const [orientation, setOrientation] = useState<"vertical" | "horizontal">("vertical");
  const current = datasets[range];

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Bar chart surface variant"
          value={variant}
          onValueChange={(next) => setVariant(next as BarChartVariant)}
          items={[
            { value: "bordered", label: "Bordered", content: <span /> },
            { value: "filled", label: "Filled", content: <span /> },
            { value: "ghost", label: "Ghost", content: <span /> },
          ]}
        />
      }
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-5 sm:p-8">
        <div className="flex justify-end">
          <Tabs
            variant="grouped"
            ariaLabel="Bar orientation"
            value={orientation}
            onValueChange={(next) => setOrientation(next as "vertical" | "horizontal")}
            panelClassName="hidden"
            items={[
              { value: "vertical", label: "Vertical", content: null },
              { value: "horizontal", label: "Horizontal", content: null },
            ]}
          />
        </div>
        <BarChart
          variant={variant}
          data={current.data}
          title="Earned so far"
          metric={current.metric}
          metricFormat={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          delta={current.delta}
          orientation={orientation}
          ranges={ranges}
          range={range}
          onRangeChange={(next) => setRange(next as keyof typeof datasets)}
          format={{ style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 0 }}
        />
      </div>
    </PreviewCanvas>
  );
}
