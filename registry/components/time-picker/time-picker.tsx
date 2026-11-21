"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Clock } from "lucide-react";
import { DateFieldPopover } from "../lib/date-field-popover";
import {
  RollingTimeText,
  WheelClock,
  formatTimeDisplay,
  parseTimeToParts,
  serializeTimeValue,
  type TimeObject,
  type TimeValue,
  type TimeValueFor,
  type TimeValueType,
  type WheelClockHourCycle,
} from "../wheel-clock/wheel-clock";

export type { TimeObject, TimeValue, TimeValueFor, TimeValueType, WheelClockHourCycle };

export interface TimePickerProps<T extends TimeValueType = "string"> {
  /** Output and controlled value representation. */
  valueType?: T;
  value?: TimeValueFor<T>;
  defaultValue?: TimeValueFor<T>;
  onValueChange?: (value: TimeValueFor<T>) => void;
  label?: ReactNode;
  placeholder?: string;
  hourCycle?: WheelClockHourCycle;
  minuteStep?: number;
  secondStep?: number;
  showSeconds?: boolean;
  minTime?: TimeValue;
  maxTime?: TimeValue;
  showFooter?: boolean;
  showNow?: boolean;
  nowLabel?: string;
  doneLabel?: string;
  name?: string;
  disabled?: boolean;
  errorMessage?: ReactNode;
  variant?: "filled" | "bordered";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  /** Panel width relative to the field, or a custom width in pixels. */
  panelWidth?: "full" | "three-quarter" | number;
}

export function TimePicker<T extends TimeValueType = "string">({
  valueType = "string" as T,
  value,
  defaultValue,
  onValueChange,
  label,
  placeholder = "Choose a time",
  hourCycle = "24h",
  minuteStep = 1,
  secondStep = 1,
  showSeconds = false,
  minTime,
  maxTime,
  showFooter = true,
  showNow = true,
  nowLabel = "Now",
  doneLabel = "Done",
  name,
  panelWidth = "full",
  ...fieldProps
}: TimePickerProps<T>) {
  const [internalValue, setInternalValue] = useState<TimeValueFor<T> | undefined>(defaultValue);
  const selected = value !== undefined ? value : internalValue;
  const parsed = useMemo(() => parseTimeToParts(selected), [selected]);
  const valueText = useMemo(
    () => (parsed ? formatTimeDisplay(parsed, { hourCycle, showSeconds }) : undefined),
    [hourCycle, parsed, showSeconds],
  );
  const hiddenValue = useMemo(
    () => (parsed ? serializeTimeValue(parsed, "string", showSeconds) : ""),
    [parsed, showSeconds],
  );

  return (
    <>
      {name ? <input type="hidden" name={name} value={hiddenValue} /> : null}
      <DateFieldPopover
        {...fieldProps}
        label={label}
        placeholder={placeholder}
        valueText={valueText}
        valueDisplay={parsed ? (
          <RollingTimeText parts={parsed} hourCycle={hourCycle} showSeconds={showSeconds} />
        ) : undefined}
        ariaLabel={typeof label === "string" ? label : "Choose a time"}
        dialogLabel={typeof label === "string" ? label : "Choose a time"}
        prefixIcon={<Clock />}
        openLabel="Open time picker"
        closeLabel="Close time picker"
        panelWidth={panelWidth}
        scaleBaseWidth={false}
      >
        {({ close }) => (
          <WheelClock<T>
            valueType={valueType}
            selectionMode="single"
            value={selected}
            defaultValue={defaultValue}
            hourCycle={hourCycle}
            minuteStep={minuteStep}
            secondStep={secondStep}
            showSeconds={showSeconds}
            minTime={minTime}
            maxTime={maxTime}
            showSelectedTime={false}
            showFooter={showFooter}
            showNow={showNow}
            nowLabel={nowLabel}
            doneLabel={doneLabel}
            ariaLabel="Time picker wheel clock"
            className="!max-w-none !rounded-none !border-0 !bg-transparent !shadow-none"
            onConfirm={close}
            onValueChange={(next) => {
              if (value === undefined) setInternalValue(next);
              onValueChange?.(next);
            }}
          />
        )}
      </DateFieldPopover>
    </>
  );
}
