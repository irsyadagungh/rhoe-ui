"use client";

import {
  JsonViewer,
  type JsonViewerVariant,
} from "@/registry/components/json-viewer/json-viewer";

const SAMPLE_PAYLOAD = {
  tool: "pricing.compare",
  status: "ok",
  latencyMs: 142,
  cached: false,
  tiers: {
    team: {
      pricePerSeat: 10,
      currency: "USD",
      storageGb: 100,
      unlimitedGuests: true,
    },
    competitor: {
      vendor: "Notewise",
      pricePerSeat: 14,
      guestLimit: 25,
      storageGb: 50,
    },
  },
  sources: [
    "data/pricing/team-plan.json",
    "sources/notewise/pricing-matrix.md",
  ],
  notes: null,
};

export function JsonViewerExample({
  variant = "header",
  defaultExpandedDepth = 2,
}: {
  variant?: JsonViewerVariant;
  defaultExpandedDepth?: number;
}) {
  return (
    <div className="mx-auto w-full max-w-[640px] p-4 sm:p-6">
      <JsonViewer
        variant={variant}
        name="pricing-compare.json"
        data={SAMPLE_PAYLOAD}
        defaultExpandedDepth={defaultExpandedDepth}
      />
    </div>
  );
}
