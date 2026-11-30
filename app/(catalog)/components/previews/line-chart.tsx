"use client";

import { useState } from "react";
import { LineChart, type LineChartVariant } from "@/registry/components/line-chart/line-chart";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const weeklyRevenue = [
  { label: "Nov 15", value: 4200 },
  { label: "Nov 16", value: 5800 },
  { label: "Nov 17", value: 5100 },
  { label: "Nov 18", value: 7600 },
  { label: "Nov 19", value: 6800 },
  { label: "Nov 20", value: 9100 },
  { label: "Nov 21", value: 8400 },
];

const prevWeeklyRevenue = [
  { label: "Nov 8", value: 3700 },
  { label: "Nov 9", value: 4600 },
  { label: "Nov 10", value: 4900 },
  { label: "Nov 11", value: 6200 },
  { label: "Nov 12", value: 5900 },
  { label: "Nov 13", value: 7100 },
  { label: "Nov 14", value: 6800 },
];

const monthlyRevenue = [
  { label: "Week 1", value: 24800 },
  { label: "Week 2", value: 31200 },
  { label: "Week 3", value: 28900 },
  { label: "Week 4", value: 36400 },
];

const prevMonthlyRevenue = [
  { label: "Week 1", value: 21400 },
  { label: "Week 2", value: 26800 },
  { label: "Week 3", value: 27200 },
  { label: "Week 4", value: 29500 },
];

const quarterlyRevenue = [
  { label: "Sep", value: 79400 },
  { label: "Oct", value: 94800 },
  { label: "Nov", value: 108500 },
  { label: "Dec", value: 121900 },
];

const prevQuarterlyRevenue = [
  { label: "May", value: 64200 },
  { label: "Jun", value: 71800 },
  { label: "Jul", value: 82100 },
  { label: "Aug", value: 89400 },
];

const ranges = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
];

const dataByRange = {
  "7d": {
    current: weeklyRevenue,
    previous: prevWeeklyRevenue,
    comparisonLabel: "Previous 7 days",
  },
  "30d": {
    current: monthlyRevenue,
    previous: prevMonthlyRevenue,
    comparisonLabel: "Previous 30 days",
  },
  "90d": {
    current: quarterlyRevenue,
    previous: prevQuarterlyRevenue,
    comparisonLabel: "Previous 90 days",
  },
};

export function LineChartSandbox() {
  const [variant, setVariant] = useState<LineChartVariant>("bordered");
  const [range, setRange] = useState<keyof typeof dataByRange>("7d");
  const active = dataByRange[range];

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Line chart surface variant"
          value={variant}
          onValueChange={(next) => setVariant(next as LineChartVariant)}
          items={[
            { value: "bordered", label: "Bordered", content: <span /> },
            { value: "filled", label: "Filled", content: <span /> },
            { value: "ghost", label: "Ghost", content: <span /> },
          ]}
        />
      }
    >
      <div className="mx-auto w-full max-w-4xl p-5 sm:p-8">
        <LineChart
          variant={variant}
          data={active.current}
          comparisonData={active.previous}
          comparisonLabel={active.comparisonLabel}
          title="Total revenue"
          description="Hover any point to compare against the previous period."
          ranges={ranges}
          range={range}
          onRangeChange={(next) => setRange(next as keyof typeof dataByRange)}
          averageLabel="Average"
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
        />
      </div>
    </PreviewCanvas>
  );
}
