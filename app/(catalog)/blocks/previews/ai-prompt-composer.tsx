"use client";

import { useEffect, useRef, useState } from "react";
import {
  AiPromptComposer,
  type AiComposerSubmitPayload,
  type AiComposerVariant,
} from "@/registry/blocks/ai-prompt-composer/ai-prompt-composer";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../../components/preview-canvas";

export function AiPromptComposerSandbox() {
  const [variant, setVariant] = useState<AiComposerVariant>("elevated");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [lastPayload, setLastPayload] = useState<AiComposerSubmitPayload | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSubmit = (payload: AiComposerSubmitPayload) => {
    setLastPayload(payload);
    setIsListening(false);
    setIsGenerating(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIsGenerating(false);
    }, 2200);
  };

  const handleStop = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setIsGenerating(false);
  };

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <Tabs
          variant="flat"
          ariaLabel="Composer surface variant"
          value={variant}
          onValueChange={(next) => setVariant(next as AiComposerVariant)}
          items={[
            { value: "elevated", label: "Elevated", content: <span /> },
            { value: "bordered", label: "Bordered", content: <span /> },
          ]}
        />
      }
    >
      <div className="flex min-h-[30rem] w-full flex-col items-center justify-end gap-4 px-3 pt-44 pb-10 sm:px-6">
        <div className="w-full max-w-2xl">
          <AiPromptComposer
            variant={variant}
            isGenerating={isGenerating}
            isListening={isListening}
            onListeningChange={setIsListening}
            onSubmit={handleSubmit}
            onStop={handleStop}
            defaultActiveToolIds={["web-search"]}
          />
        </div>

        <p className="text-center text-xs text-[var(--text-secondary)]">
          {isGenerating
            ? `Generating with ${lastPayload?.model?.label ?? "model"} (Thinking: ${lastPayload?.effort ?? "medium"}) — click Stop to cancel.`
            : isListening
              ? "Voice input listening — click the mic button again to stop."
              : lastPayload
                ? `Submitted "${lastPayload.prompt || "(attachments/context only)"}" · ${lastPayload.model?.label ?? "Model"} · Thinking ${lastPayload.effort} · ${lastPayload.activeTools.length} tool(s), ${lastPayload.mentions.length} context, ${lastPayload.attachments.length} attachment(s).`
                : "Type / for tools & commands, @ for context, or open Model to adjust thinking effort."}
        </p>
      </div>
    </PreviewCanvas>
  );
}
