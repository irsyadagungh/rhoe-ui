"use client";

import { useState } from "react";
import { BarChart } from "@/registry/components/bar-chart/bar-chart";

const monthlyData = [
  { label: "Jan", value: 2900 },
  { label: "Feb", value: 6400 },
  { label: "Mar", value: 8600 },
  { label: "Apr", value: 6100 },
  { label: "May", value: 3300 },
  { label: "Jun", value: 2100 },
  { label: "Jul", value: 3500 },
  { label: "Aug", value: 4600 },
  { label: "Sep", value: 6000 },
  { label: "Oct", value: 4200 },
  { label: "Nov", value: 10000 },
  { label: "Dec", value: 7200 },
];

const datasets = {
  weekly: {
    metric: 7462,
    delta: "+14.8%",
    data: monthlyData.map((item, idx) => ({
      ...item,
      value: Math.round(item.value * [0.85, 0.92, 0.98, 0.9, 0.88, 0.82, 0.9, 0.94, 0.96, 0.89, 1.05, 0.95][idx]),
    })),
  },
  monthly: {
    metric: 28490,
    delta: "+21.4%",
    data: monthlyData,
  },
  yearly: {
    metric: 142800,
    delta: "+34.2%",
    data: monthlyData.map((item, idx) => ({
      ...item,
      value: Math.round(item.value * [1.1, 1.15, 1.22, 1.12, 1.04, 0.96, 1.08, 1.18, 1.24, 1.14, 1.32, 1.26][idx]),
    })),
  },
};

const ranges = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export function BarChartExample({ orientation }: { orientation: "vertical" | "horizontal" }) {
  const [range, setRange] = useState<keyof typeof datasets>("weekly");
  const current = datasets[range];

  return (
    <div className="mx-auto w-full max-w-4xl p-5 sm:p-8">
      <BarChart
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
  );
}
