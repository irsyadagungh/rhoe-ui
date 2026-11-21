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
  type TimeRange,
  type TimeRangeFor,
  type TimeValue,
  type TimeValueFor,
  type TimeValueType,
  type WheelClockHourCycle,
} from "../wheel-clock/wheel-clock";

export type { TimeObject, TimeRange, TimeRangeFor, TimeValue, TimeValueFor, TimeValueType, WheelClockHourCycle };

export interface TimeRangePickerProps<T extends TimeValueType = "string"> {
  /** Output and controlled value representation for `from` and `to`. */
  valueType?: T;
  value?: TimeRangeFor<T>;
  defaultValue?: TimeRangeFor<T>;
  onValueChange?: (range: TimeRangeFor<T>) => void;
  label?: ReactNode;
  placeholder?: string;
  hourCycle?: WheelClockHourCycle;
  minuteStep?: number;
  secondStep?: number;
  showSeconds?: boolean;
  minTime?: TimeValue;
  maxTime?: TimeValue;
  allowOvernight?: boolean;
  showFooter?: boolean;
  showNow?: boolean;
  nowLabel?: string;
  doneLabel?: string;
  fromName?: string;
  toName?: string;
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

export function TimeRangePicker<T extends TimeValueType = "string">({
  valueType = "string" as T,
  value,
  defaultValue,
  onValueChange,
  label,
  placeholder = "Choose a time range",
  hourCycle = "24h",
  minuteStep = 1,
  secondStep = 1,
  showSeconds = false,
  minTime,
  maxTime,
  allowOvernight = false,
  showFooter = true,
  showNow = true,
  nowLabel = "Now",
  doneLabel = "Done",
  fromName,
  toName,
  panelWidth = "full",
  ...fieldProps
}: TimeRangePickerProps<T>) {
  const [internalValue, setInternalValue] = useState<TimeRangeFor<T>>(defaultValue ?? {});
  const selected = value !== undefined ? value : internalValue;
  const parsedFrom = useMemo(() => parseTimeToParts(selected.from), [selected.from]);
  const parsedTo = useMemo(() => parseTimeToParts(selected.to), [selected.to]);

  const valueText = useMemo(() => {
    if (parsedFrom) {
      const fromText = formatTimeDisplay(parsedFrom, { hourCycle, showSeconds });
      const toText = parsedTo ? formatTimeDisplay(parsedTo, { hourCycle, showSeconds }) : "…";
      return `${fromText} – ${toText}`;
    }
    if (parsedTo) {
      return `… – ${formatTimeDisplay(parsedTo, { hourCycle, showSeconds })}`;
    }
    return undefined;
  }, [hourCycle, parsedFrom, parsedTo, showSeconds]);

  const valueDisplay = useMemo(() => {
    if (!parsedFrom && !parsedTo) return undefined;
    return (
      <span className="inline-flex items-center whitespace-nowrap tabular-nums">
        {parsedFrom ? (
          <RollingTimeText parts={parsedFrom} hourCycle={hourCycle} showSeconds={showSeconds} />
        ) : (
          <span>…</span>
        )}
        <span className="mx-1">–</span>
        {parsedTo ? (
          <RollingTimeText parts={parsedTo} hourCycle={hourCycle} showSeconds={showSeconds} />
        ) : (
          <span>…</span>
        )}
      </span>
    );
  }, [hourCycle, parsedFrom, parsedTo, showSeconds]);

  const hiddenFrom = useMemo(
    () => (parsedFrom ? serializeTimeValue(parsedFrom, "string", showSeconds) : ""),
    [parsedFrom, showSeconds],
  );
  const hiddenTo = useMemo(
    () => (parsedTo ? serializeTimeValue(parsedTo, "string", showSeconds) : ""),
    [parsedTo, showSeconds],
  );

  return (
    <>
      {fromName ? <input type="hidden" name={fromName} value={hiddenFrom} /> : null}
      {toName ? <input type="hidden" name={toName} value={hiddenTo} /> : null}
      <DateFieldPopover
        {...fieldProps}
        label={label}
        placeholder={placeholder}
        valueText={valueText}
        valueDisplay={valueDisplay}
        ariaLabel={typeof label === "string" ? label : "Choose a time range"}
        dialogLabel={typeof label === "string" ? label : "Choose a time range"}
        prefixIcon={<Clock />}
        openLabel="Open time range picker"
        closeLabel="Close time range picker"
        panelWidth={panelWidth}
        scaleBaseWidth={false}
      >
        {({ close }) => (
          <WheelClock<T>
            valueType={valueType}
            selectionMode="range"
            range={selected}
            defaultRange={defaultValue}
            hourCycle={hourCycle}
            minuteStep={minuteStep}
            secondStep={secondStep}
            showSeconds={showSeconds}
            minTime={minTime}
            maxTime={maxTime}
            allowOvernight={allowOvernight}
            showSelectedTime={false}
            showFooter={showFooter}
            showNow={showNow}
            nowLabel={nowLabel}
            doneLabel={doneLabel}
            ariaLabel="Time range picker wheel clock"
            className="!max-w-none !rounded-none !border-0 !bg-transparent !shadow-none"
            onConfirm={close}
            onRangeChange={(next) => {
              if (value === undefined) setInternalValue(next);
              onValueChange?.(next);
            }}
          />
        )}
      </DateFieldPopover>
    </>
  );
}
