"use client";

import { useState } from "react";
import {
  MetricCard,
  type MetricCardVariant,
} from "@/registry/components/metric-card/metric-card";
import { Switch } from "@/registry/components/switch/switch";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

type Period = "7d" | "30d" | "12m";

const METRIC_BY_PERIOD: Record<
  Period,
  { value: number; badge: string; context: string }
> = {
  "7d": { value: 12480, badge: "+11.2%", context: "vs previous 7 days" },
  "30d": { value: 48920, badge: "+18.4%", context: "vs previous 30 days" },
  "12m": { value: 564200, badge: "+64.8%", context: "Annual recurring revenue" },
};

export function MetricCardSandbox() {
  const [variant, setVariant] = useState<MetricCardVariant>("bordered");
  const [period, setPeriod] = useState<Period>("30d");
  const [spotlight, setSpotlight] = useState(false);
  const current = METRIC_BY_PERIOD[period];

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Metric card surface variant"
          value={variant}
          onValueChange={(next) => setVariant(next as MetricCardVariant)}
          items={[
            { value: "bordered", label: "Bordered", content: <span /> },
            { value: "filled", label: "Filled", content: <span /> },
            { value: "elevated", label: "Elevated", content: <span /> },
          ]}
        />
      }
    >
      <div className="flex w-full flex-col items-center justify-center gap-5 px-4 py-6 sm:px-6">
        <Tabs
          variant="grouped"
          ariaLabel="Revenue period"
          value={period}
          onValueChange={(next) => setPeriod(next as Period)}
          panelClassName="hidden"
          items={[
            { value: "7d", label: "7D", content: null },
            { value: "30d", label: "30D", content: null },
            { value: "12m", label: "12M", content: null },
          ]}
        />

        <div className="w-full max-w-[340px]">
          <MetricCard
            variant={variant}
            spotlight={spotlight}
            interactive
            label="Net Revenue"
            prefix="$"
            value={current.value}
            badge={current.badge}
            badgeTone="success"
            context={current.context}
          />
        </div>

        <Switch
          label="Spotlight"
          checked={spotlight}
          onCheckedChange={setSpotlight}
        />
      </div>
    </PreviewCanvas>
  );
}
