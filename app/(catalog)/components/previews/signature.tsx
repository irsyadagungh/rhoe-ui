"use client";

import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/registry/components/button/button";
import {
  Signature,
  type SignatureDrawMode,
  type SignatureRef,
  type SignatureStroke,
  type SignatureVariant,
} from "@/registry/components/signature/signature";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

export function SignatureSandbox() {
  const sigRef = useRef<SignatureRef>(null);
  const [variant, setVariant] = useState<SignatureVariant>("bordered");
  const [drawMode, setDrawMode] = useState<SignatureDrawMode>("drag");
  const [strokeWidth, setStrokeWidth] = useState<string>("2.6");
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);
  const [exportedSvg, setExportedSvg] = useState<string | null>(null);

  const handleExportSvg = () => {
    if (!sigRef.current || sigRef.current.isEmpty()) {
      setExportedSvg(null);
      return;
    }
    setExportedSvg(sigRef.current.toSVG());
  };

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <Tabs
            variant="flat"
            ariaLabel="Signature variant"
            value={variant}
            onValueChange={(next) => setVariant(next as SignatureVariant)}
            items={[
              { value: "bordered", label: "Bordered", content: <span /> },
              { value: "filled", label: "Filled", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Signature draw mode"
            value={drawMode}
            onValueChange={(next) => setDrawMode(next as SignatureDrawMode)}
            items={[
              { value: "drag", label: "Drag", content: <span /> },
              { value: "trackpad", label: "Trackpad", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Stroke width"
            value={strokeWidth}
            onValueChange={setStrokeWidth}
            items={[
              { value: "1.6", label: "Fine", content: <span /> },
              { value: "2.6", label: "Medium", content: <span /> },
              { value: "4", label: "Bold", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-4 py-6">
        <Signature
          ref={sigRef}
          variant={variant}
          drawMode={drawMode}
          onDrawModeChange={setDrawMode}
          strokeWidth={Number(strokeWidth)}
          onChange={(next) => {
            setStrokes(next);
            if (next.length === 0) setExportedSvg(null);
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>
            {strokes.length === 0
              ? "No strokes yet"
              : `${strokes.length} ${strokes.length === 1 ? "stroke" : "strokes"} captured`}
          </span>
          <Button
            variant="bordered"
            size="small"
            icon={<Download />}
            disabled={strokes.length === 0}
            onClick={handleExportSvg}
          >
            Preview SVG output
          </Button>
        </div>

        {exportedSvg ? (
          <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="mb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              Vector SVG export
            </div>
            <div
              className="max-h-28 overflow-hidden [&_svg]:h-auto [&_svg]:max-h-24 [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: exportedSvg }}
            />
          </div>
        ) : null}
      </div>
    </PreviewCanvas>
  );
}
