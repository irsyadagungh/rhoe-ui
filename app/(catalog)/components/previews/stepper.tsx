"use client";

import { useState } from "react";
import { Button } from "@/registry/components/button/button";
import { MorphingText } from "@/registry/components/morphing-text/morphing-text";
import {
  Stepper,
  type StepperOrientation,
  type StepperSize,
  type StepperStep,
} from "@/registry/components/stepper/stepper";
import { Tabs } from "@/registry/components/tabs/tabs";
import { PreviewCanvas } from "../preview-canvas";

const STEPS: readonly StepperStep[] = [
  {
    id: "workspace",
    title: "Workspace",
    description: "Name and region",
  },
  {
    id: "members",
    title: "Invite team",
    description: "Roles and access",
    optional: "Optional",
  },
  {
    id: "billing",
    title: "Plan",
    description: "Billing cadence",
  },
  {
    id: "launch",
    title: "Deploy",
    description: "Review and publish",
  },
];

export function StepperSandbox() {
  const [orientation, setOrientation] = useState<StepperOrientation>("horizontal");
  const [size, setSize] = useState<StepperSize>("medium");
  const [activeStep, setActiveStep] = useState(1);

  return (
    <PreviewCanvas
      showReplay={false}
      toolbar={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Tabs
            variant="flat"
            ariaLabel="Stepper orientation"
            value={orientation}
            onValueChange={(next) => setOrientation(next as StepperOrientation)}
            items={[
              { value: "horizontal", label: "Horizontal", content: <span /> },
              { value: "vertical", label: "Vertical", content: <span /> },
            ]}
          />
          <Tabs
            variant="flat"
            ariaLabel="Stepper size"
            value={size}
            onValueChange={(next) => setSize(next as StepperSize)}
            items={[
              { value: "small", label: "Small", content: <span /> },
              { value: "medium", label: "Medium", content: <span /> },
            ]}
          />
        </div>
      }
    >
      <div className="mx-auto flex min-h-72 w-full max-w-[560px] flex-col items-center justify-center gap-6 px-4 py-6">
        <div className={orientation === "vertical" ? "w-full max-w-[320px]" : "w-full"}>
          <Stepper
            steps={STEPS}
            activeStep={activeStep}
            onStepChange={setActiveStep}
            orientation={orientation}
            size={size}
            clickable
          />
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            size="small"
            variant="bordered"
            disabled={activeStep <= 0}
            onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
          >
            Back
          </Button>
          <Button
            size="small"
            onClick={() =>
              setActiveStep((prev) => (prev >= STEPS.length ? 0 : prev + 1))
            }
          >
            <MorphingText
              value={
                activeStep >= STEPS.length
                  ? "Restart"
                  : activeStep === STEPS.length - 1
                    ? "Finish"
                    : "Next step"
              }
            />
          </Button>
        </div>
      </div>
    </PreviewCanvas>
  );
}
