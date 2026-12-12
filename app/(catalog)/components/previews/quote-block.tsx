"use client";

import {
  QuoteBlock,
  type QuoteBlockFont,
  type QuoteBlockVariant,
} from "@/registry/components/quote-block/quote-block";

const PLAIN_CODE = [
  "const margin = Math.max(0, competitorSeat - teamSeat);",
  'return `Saves $${margin}/seat/mo across annual billing.`;',
].join("\n");

const PLAIN_TEXT =
  "Notewise advertises $14/seat on the main grid, but enforces a 25-guest cap and 50 GB storage ceiling on the Team plan—making our $10/seat tier $4/seat cheaper with double the storage.";

export function QuoteBlockExample({
  variant = "rail",
  font = "mono",
  headless = false,
}: {
  variant?: QuoteBlockVariant;
  font?: QuoteBlockFont;
  headless?: boolean;
}) {
  const body = font === "mono" ? PLAIN_CODE : PLAIN_TEXT;

  return (
    <div className="mx-auto w-full max-w-[640px] p-4 sm:p-6">
      <QuoteBlock
        variant={variant}
        font={font}
        headless={headless}
        label={!headless && font === "mono" ? "src/pricing/compare.ts" : undefined}
        copyable
      >
        {body}
      </QuoteBlock>
    </div>
  );
}
