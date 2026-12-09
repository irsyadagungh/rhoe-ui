"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Check, Copy, Pipette } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Button } from "../button/button";
import { useMotionSnapshot, type MotionSpringSpec } from "../lib/motion-tokens";
import { MorphingText } from "../morphing-text/morphing-text";
import { RollingNumber } from "../rolling-number/rolling-number";
import {
  clamp,
  colorsMatch,
  formatColor,
  hslaToHsva,
  hsvaToCssRgba,
  hsvaToHsla,
  hsvaToRgba,
  oklchaToRgba,
  parseColor,
  rgbaToHsva,
  rgbaToOklcha,
  type ColorFormat,
  type HsvaColor,
  type OklchaColor,
} from "./color-math";
import "../foundation.css";

export type { ColorFormat };
export type ColorPickerVariant = "compact" | "full";
export type ColorPickerMode = "area" | "sliders";
type ChangeSource = "value" | "format";

const DEFAULT_FORMATS: readonly ColorFormat[] = ["hex", "rgb", "hsl", "oklch"];

const DEFAULT_SWATCHES: readonly string[] = [
  "#0F172A",
  "#3B82F6",
  "#6366F1",
  "#10B981",
  "#F59E0B",
  "#F43F5E",
  "#EC4899",
  "#8B5CF6",
];

const DEFAULT_HSVA: HsvaColor = { h: 217, s: 76, v: 96, a: 1 };
const COMPACT_SIZE = 46;
const PANEL_WIDTH = 296;
const VIEWPORT_PADDING = 12;
const HUE_GRADIENT =
  "linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)";

const CHECKERBOARD_STYLE = {
  backgroundImage:
    "linear-gradient(45deg, color-mix(in srgb, var(--border) 65%, transparent) 25%, transparent 25%), linear-gradient(-45deg, color-mix(in srgb, var(--border) 65%, transparent) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, color-mix(in srgb, var(--border) 65%, transparent) 75%), linear-gradient(-45deg, transparent 75%, color-mix(in srgb, var(--border) 65%, transparent) 75%)",
  backgroundSize: "10px 10px",
  backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0",
} as const;

const INT_FORMAT: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 0 };
const DEC1_FORMAT: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 1 };
const DEC3_FORMAT: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 3 };
const DEC3_FIXED_FORMAT: Intl.NumberFormatOptions = {
  useGrouping: false,
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
};

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperConstructor {
  new (): { open: () => Promise<EyeDropperResult> };
}

interface ChannelSliderConfig {
  id: string;
  label: string;
  displayValue: string;
  value: number;
  unit: string;
  numberFormat: Intl.NumberFormatOptions;
  min: number;
  max: number;
  step: number;
  valueText: string;
  trackBackground: string;
  thumbColor: string;
  onChange: (next: number) => void;
}

export interface ColorPickerProps {
  /** Controlled CSS color string (HEX, RGB, HSL, or OKLCH). */
  value?: string;
  /** Initial uncontrolled CSS color string. */
  defaultValue?: string;
  /** Fires whenever the color changes, formatted in the active format. */
  onValueChange?: (value: string) => void;
  /** Compact shows a circular swatch; full shows the swatch plus live color value. */
  variant?: ColorPickerVariant;
  /** Diameter in pixels when variant="compact" is closed (defaults to 46). */
  compactSize?: number;
  /** Visual selector style: 2D saturation-brightness area or channel sliders (RGB / HSL / OKLCH). */
  pickerMode?: ColorPickerMode;
  /** Controlled output/display format. */
  format?: ColorFormat;
  /** Initial format when uncontrolled. */
  defaultFormat?: ColorFormat;
  /** Fires when the user switches the color format. */
  onFormatChange?: (format: ColorFormat) => void;
  /** Available formats shown in the format selector. */
  formats?: readonly ColorFormat[];
  /** Optional label displayed in the full trigger and expanded header. */
  label?: ReactNode;
  /** Show the alpha (opacity) slider and include alpha in formatted output when < 1. */
  showAlpha?: boolean;
  /** Show the HEX / RGB / HSL / OKLCH format switcher. */
  showFormatSelector?: boolean;
  /** Show the editable color value input inside the panel. */
  showInput?: boolean;
  /** Show the copy-to-clipboard button inside the panel. */
  showCopy?: boolean;
  /** Show the browser EyeDropper button when supported. */
  showEyeDropper?: boolean;
  /** Show preset color swatches inside the panel. */
  showSwatches?: boolean;
  /** Custom preset swatch colors. */
  swatches?: readonly string[];
  /** Controlled open state. */
  open?: boolean;
  /** Initial uncontrolled open state. */
  defaultOpen?: boolean;
  /** Fires when the morphing panel opens or closes. */
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  /** Optional form field name for a hidden input. */
  name?: string;
  ariaLabel?: string;
  className?: string;
}

function getEyeDropper(): EyeDropperConstructor | null {
  if (typeof window === "undefined") return null;
  const ctor = (window as Window & { EyeDropper?: EyeDropperConstructor }).EyeDropper;
  return typeof ctor === "function" ? ctor : null;
}

function rgbCss(r: number, g: number, b: number) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function buildOklchGradient(stops: number, sample: (t: number) => OklchaColor) {
  const parts: string[] = [];
  for (let i = 0; i <= stops; i += 1) {
    const t = i / stops;
    const rgba = oklchaToRgba(sample(t));
    parts.push(`${rgbCss(rgba.r, rgba.g, rgba.b)} ${Math.round(t * 100)}%`);
  }
  return `linear-gradient(to right, ${parts.join(", ")})`;
}

function estimatePanelHeight({
  pickerMode,
  showAlpha,
  showFormatSelector,
  showInput,
  showSwatches,
  swatchCount,
}: {
  pickerMode: ColorPickerMode;
  showAlpha: boolean;
  showFormatSelector: boolean;
  showInput: boolean;
  showSwatches: boolean;
  swatchCount: number;
}) {
  let height = pickerMode === "sliders" ? 156 : 228;
  if (showAlpha) height += pickerMode === "sliders" ? 42 : 28;
  if (showFormatSelector) height += 38;
  if (showInput) height += 48;
  if (showSwatches && swatchCount > 0) height += 44;
  return height;
}

function ColorSwatchCircle({
  color,
  size = 30,
  className = "",
}: {
  color: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, ...CHECKERBOARD_STYLE }}
      className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-[var(--surface)] ${className}`}
    >
      <span
        style={{ backgroundColor: color }}
        className="absolute inset-0 rounded-full ring-1 ring-inset ring-black/12 dark:ring-white/15"
      />
    </span>
  );
}

/**
 * Displays a formatted CSS color value:
 * - Uses MorphingText when transitioning between format tabs (or for alphanumeric HEX strings).
 * - Uses RollingNumber for every numeric segment when the color changes within RGB, HSL, or OKLCH.
 */
function AnimatedColorValue({
  hsva,
  format,
  showAlpha,
  formattedValue,
  changeSource,
}: {
  hsva: HsvaColor;
  format: ColorFormat;
  showAlpha: boolean;
  formattedValue: string;
  changeSource: ChangeSource;
}) {
  const showRolling = changeSource === "value" && format !== "hex";
  const hasAlpha = showAlpha && hsva.a < 0.999;
  const alphaPct = Math.round(hsva.a * 100);

  const renderRollingNumbers = () => {
    if (format === "rgb") {
      const rgba = hsvaToRgba(hsva);
      return (
        <>
          <span>rgb(</span>
          <RollingNumber value={rgba.r} locale="en-US" format={INT_FORMAT} />
          <span> </span>
          <RollingNumber value={rgba.g} locale="en-US" format={INT_FORMAT} />
          <span> </span>
          <RollingNumber value={rgba.b} locale="en-US" format={INT_FORMAT} />
          {hasAlpha ? (
            <>
              <span> / </span>
              <RollingNumber value={alphaPct} locale="en-US" format={INT_FORMAT} />
              <span>%</span>
            </>
          ) : null}
          <span>)</span>
        </>
      );
    }

    if (format === "hsl") {
      const hsla = hsvaToHsla(hsva);
      return (
        <>
          <span>hsl(</span>
          <RollingNumber value={Math.round(hsla.h)} locale="en-US" format={INT_FORMAT} />
          <span> </span>
          <RollingNumber value={Math.round(hsla.s)} locale="en-US" format={INT_FORMAT} />
          <span>% </span>
          <RollingNumber value={Math.round(hsla.l)} locale="en-US" format={INT_FORMAT} />
          <span>%</span>
          {hasAlpha ? (
            <>
              <span> / </span>
              <RollingNumber value={alphaPct} locale="en-US" format={INT_FORMAT} />
              <span>%</span>
            </>
          ) : null}
          <span>)</span>
        </>
      );
    }

    if (format === "oklch") {
      const oklch = rgbaToOklcha(hsvaToRgba(hsva));
      const lPct = Number((oklch.l * 100).toFixed(1));
      const cVal = Number(oklch.c.toFixed(3));
      const hVal = Number(oklch.h.toFixed(1));
      return (
        <>
          <span>oklch(</span>
          <RollingNumber value={lPct} locale="en-US" format={DEC1_FORMAT} />
          <span>% </span>
          <RollingNumber value={cVal} locale="en-US" format={DEC3_FORMAT} />
          <span> </span>
          <RollingNumber value={hVal} locale="en-US" format={DEC1_FORMAT} />
          {hasAlpha ? (
            <>
              <span> / </span>
              <RollingNumber value={alphaPct} locale="en-US" format={INT_FORMAT} />
              <span>%</span>
            </>
          ) : null}
          <span>)</span>
        </>
      );
    }

    return null;
  };

  return (
    <span className="relative inline-flex max-w-full items-center whitespace-pre">
      <span
        aria-hidden={showRolling || undefined}
        className={showRolling ? "pointer-events-none invisible absolute inset-0 inline-flex items-center" : "inline-flex items-center"}
      >
        <MorphingText value={formattedValue} />
      </span>
      {format !== "hex" ? (
        <span
          aria-hidden={!showRolling || undefined}
          className={showRolling ? "inline-flex items-center" : "pointer-events-none invisible absolute inset-0 inline-flex items-center"}
        >
          {renderRollingNumbers()}
        </span>
      ) : null}
    </span>
  );
}

/**
 * Displays a channel slider's numeric readout:
 * - Morphs with MorphingText when switching format tabs (e.g. Red `59` -> Hue `217°` -> Lightness `62.3%`).
 * - Rolls with RollingNumber whenever the numeric value changes.
 */
function AnimatedChannelValue({
  value,
  unit,
  numberFormat,
  displayValue,
  changeSource,
}: {
  value: number;
  unit: string;
  numberFormat: Intl.NumberFormatOptions;
  displayValue: string;
  changeSource: ChangeSource;
}) {
  const showRolling = changeSource === "value";

  return (
    <span className="relative inline-flex items-center justify-end whitespace-pre">
      <span
        aria-hidden={showRolling || undefined}
        className={showRolling ? "pointer-events-none invisible absolute inset-y-0 right-0 inline-flex items-center" : "inline-flex items-center"}
      >
        <MorphingText value={displayValue} />
      </span>
      <span
        aria-hidden={!showRolling || undefined}
        className={showRolling ? "inline-flex items-center" : "pointer-events-none invisible absolute inset-y-0 right-0 inline-flex items-center"}
      >
        <RollingNumber value={value} locale="en-US" format={numberFormat} />
        {unit ? <span>{unit}</span> : null}
      </span>
    </span>
  );
}

const DRAG_SPRING = { type: "spring" as const, stiffness: 580, damping: 42, mass: 0.3 };

function SaturationArea({
  hsva,
  disabled,
  reduceMotion,
  springTransition,
  onChange,
}: {
  hsva: HsvaColor;
  disabled: boolean;
  reduceMotion: boolean;
  springTransition: MotionSpringSpec;
  onChange: (next: Partial<HsvaColor>) => void;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const pointerOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [pressed, setPressed] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);

  const targetX = clamp(hsva.s, 0, 100);
  const targetY = clamp(100 - hsva.v, 0, 100);
  const motionX = useMotionValue(targetX);
  const motionY = useMotionValue(targetY);

  useEffect(() => {
    if (reduceMotion) {
      motionX.jump(targetX);
      return;
    }
    const controls = animate(motionX, targetX, scrubbing ? DRAG_SPRING : springTransition);
    return () => controls.stop();
  }, [motionX, reduceMotion, scrubbing, springTransition, targetX]);

  useEffect(() => {
    if (reduceMotion) {
      motionY.jump(targetY);
      return;
    }
    const controls = animate(motionY, targetY, scrubbing ? DRAG_SPRING : springTransition);
    return () => controls.stop();
  }, [motionY, reduceMotion, scrubbing, springTransition, targetY]);

  const thumbLeft = useTransform(motionX, (p) => `${p}%`);
  const thumbTop = useTransform(motionY, (p) => `${p}%`);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const rect = areaRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
      const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
      onChange({ s, v });
    },
    [onChange],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerOriginRef.current = { x: event.clientX, y: event.clientY };
    setPressed(true);
    setScrubbing(false);
    updateFromPointer(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pressed) return;
    if (!scrubbing && pointerOriginRef.current) {
      const dx = event.clientX - pointerOriginRef.current.x;
      const dy = event.clientY - pointerOriginRef.current.y;
      if (Math.hypot(dx, dy) >= 3) setScrubbing(true);
    }
    updateFromPointer(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pressed) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerOriginRef.current = null;
    setPressed(false);
    setScrubbing(false);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const step = event.shiftKey ? 10 : 1;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      onChange({ s: clamp(hsva.s + step, 0, 100) });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      onChange({ s: clamp(hsva.s - step, 0, 100) });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      onChange({ v: clamp(hsva.v + step, 0, 100) });
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      onChange({ v: clamp(hsva.v - step, 0, 100) });
    }
  };

  const solid = hsvaToRgba({ ...hsva, a: 1 });
  const solidCss = rgbCss(solid.r, solid.g, solid.b);

  return (
    <div
      ref={areaRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="Color saturation and brightness"
      aria-valuetext={`Saturation ${Math.round(hsva.s)}%, brightness ${Math.round(hsva.v)}%`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(hsva.s)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      style={{ backgroundColor: `hsl(${hsva.h}, 100%, 50%)` }}
      className="relative h-[156px] w-full cursor-crosshair touch-none select-none overflow-hidden rounded-[14px] ring-1 ring-inset ring-black/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] dark:ring-white/12"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black to-transparent"
      />
      <motion.span
        aria-hidden="true"
        style={{
          left: thumbLeft,
          top: thumbTop,
          backgroundColor: solidCss,
        }}
        animate={{ scale: pressed ? 1.2 : 1 }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", visualDuration: 0.2, bounce: 0.2 }}
        className="pointer-events-none absolute size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_5px_rgb(0_0_0/0.45)]"
      />
    </div>
  );
}

function ChannelTrack({
  label,
  value,
  min,
  max,
  step = 1,
  valueText,
  trackBackground,
  checkerboard = false,
  thumbColor,
  disabled,
  reduceMotion,
  springTransition,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  valueText: string;
  trackBackground: string;
  checkerboard?: boolean;
  thumbColor: string;
  disabled: boolean;
  reduceMotion: boolean;
  springTransition: MotionSpringSpec;
  onChange: (value: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pointerOriginXRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);

  const percent = ((clamp(value, min, max) - min) / (max - min)) * 100;
  const motionPct = useMotionValue(percent);

  useEffect(() => {
    if (reduceMotion) {
      motionPct.jump(percent);
      return;
    }
    const controls = animate(motionPct, percent, scrubbing ? DRAG_SPRING : springTransition);
    return () => controls.stop();
  }, [motionPct, percent, reduceMotion, scrubbing, springTransition]);

  const thumbLeft = useTransform(motionPct, (p) => `${p}%`);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      const next = min + ratio * (max - min);
      const snapped = Math.round(next / step) * step;
      onChange(clamp(Number(snapped.toFixed(4)), min, max));
    },
    [min, max, step, onChange],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerOriginXRef.current = event.clientX;
    setPressed(true);
    setScrubbing(false);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pressed) return;
    if (!scrubbing && pointerOriginXRef.current !== null) {
      if (Math.abs(event.clientX - pointerOriginXRef.current) >= 3) {
        setScrubbing(true);
      }
    }
    updateFromClientX(event.clientX);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pressed) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerOriginXRef.current = null;
    setPressed(false);
    setScrubbing(false);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const delta = event.shiftKey ? step * 10 : step;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      onChange(clamp(Number((value + delta).toFixed(4)), min, max));
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      onChange(clamp(Number((value - delta).toFixed(4)), min, max));
    } else if (event.key === "Home") {
      event.preventDefault();
      onChange(min);
    } else if (event.key === "End") {
      event.preventDefault();
      onChange(max);
    }
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      style={checkerboard ? CHECKERBOARD_STYLE : undefined}
      className="relative h-3.5 w-full cursor-pointer touch-none select-none rounded-full bg-[var(--surface)] ring-1 ring-inset ring-black/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] dark:ring-white/12"
    >
      <div
        aria-hidden="true"
        style={{ background: trackBackground }}
        className="pointer-events-none absolute inset-0 rounded-full"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-2 left-2">
        <motion.span
          style={{
            left: thumbLeft,
            backgroundColor: thumbColor,
          }}
          animate={{ scale: pressed ? 1.18 : 1 }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", visualDuration: 0.2, bounce: 0.2 }}
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgb(0_0_0/0.4)]"
        />
      </div>
    </div>
  );
}

export function ColorPicker({
  value,
  defaultValue = "#3B82F6",
  onValueChange,
  variant = "full",
  compactSize = COMPACT_SIZE,
  pickerMode = "area",
  format: controlledFormat,
  defaultFormat = "hex",
  onFormatChange,
  formats = DEFAULT_FORMATS,
  label,
  showAlpha = true,
  showFormatSelector = true,
  showInput = true,
  showCopy = true,
  showEyeDropper = true,
  showSwatches = true,
  swatches = DEFAULT_SWATCHES,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  name,
  ariaLabel,
  className,
}: ColorPickerProps) {
  const safeFormats = formats.length > 0 ? formats : DEFAULT_FORMATS;
  const initialFormat = safeFormats.includes(defaultFormat) ? defaultFormat : safeFormats[0];
  const [internalFormat, setInternalFormat] = useState<ColorFormat>(initialFormat);
  const activeFormat =
    controlledFormat && safeFormats.includes(controlledFormat) ? controlledFormat : internalFormat;

  const [colorState, setColorState] = useState<{ hsva: HsvaColor; emitted: string | null }>(() => ({
    hsva: parseColor(value ?? defaultValue) ?? DEFAULT_HSVA,
    emitted: null,
  }));
  const [prevFormat, setPrevFormat] = useState<ColorFormat>(activeFormat);
  const [prevValue, setPrevValue] = useState(value);
  const [changeSource, setChangeSource] = useState<ChangeSource>("value");
  if (prevFormat !== activeFormat) {
    setPrevFormat(activeFormat);
    setPrevValue(value);
    setChangeSource("format");
  } else if (value !== prevValue) {
    setPrevValue(value);
    if (value !== colorState.emitted) {
      setChangeSource("value");
    }
  }
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [direction, setDirection] = useState<"down" | "up">("down");
  const [align, setAlign] = useState<"left" | "right">("left");
  const [draftInput, setDraftInput] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [copied, setCopied] = useState(false);

  const eyeDropperSupported = useSyncExternalStore(
    () => () => {},
    () => getEyeDropper() !== null,
    () => false,
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelBodyRef = useRef<HTMLDivElement>(null);
  const formatTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const panelId = useId();
  const formatHighlightId = useId();
  const swatchRingId = useId();
  const { preset, tokens: motionTokens } = useMotionSnapshot();
  const reduceMotion = (useReducedMotion() ?? false) || preset === "none";

  const isOpen = controlledOpen ?? internalOpen;
  const isFull = variant === "full";
  const compactDiameter = Math.max(12, compactSize);
  const showHeaderValue = isOpen || isFull;
  const triggerHeight = label ? 58 : 50;
  const targetHeaderHeight = isOpen || isFull ? triggerHeight : compactDiameter;

  const [bodyMounted, setBodyMounted] = useState(isOpen);
  if (isOpen && !bodyMounted) {
    setBodyMounted(true);
  }
  const [measuredBodyHeight, setMeasuredBodyHeight] = useState(0);

  const directionRef = useRef<"down" | "up">(direction);
  const isOpenRef = useRef(isOpen);
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const headerHeightMV = useMotionValue(targetHeaderHeight);
  const bodyHeightMV = useMotionValue(0);
  const upProgressMV = useMotionValue(direction === "up" ? 1 : 0);

  const shellHeight = useTransform([headerHeightMV, bodyHeightMV], (values: number[]) => values[0] + values[1]);
  const shellY = useTransform([upProgressMV, bodyHeightMV], (values: number[]) => -values[0] * values[1]);
  const headerY = useTransform([upProgressMV, bodyHeightMV], (values: number[]) => values[0] * values[1]);
  const bodyY = useTransform([upProgressMV, headerHeightMV], (values: number[]) => (1 - values[0]) * values[1]);

  // Preserve exact HSVA hue/saturation when controlled `value` echoes our own latest emission.
  const currentHsva = (() => {
    if (value === undefined) return colorState.hsva;
    if (value === colorState.emitted) return colorState.hsva;
    return parseColor(value) ?? colorState.hsva;
  })();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const formattedValue = formatColor(currentHsva, activeFormat, showAlpha);
  const cssPreviewColor = hsvaToCssRgba({ ...currentHsva, a: showAlpha ? currentHsva.a : 1 });

  const setOpenState = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange],
  );

  const resolvePlacement = useCallback(
    (initialOpen = false) => {
      const el = rootRef.current;
      if (!el || typeof window === "undefined") return;
      const rect = el.getBoundingClientRect();
      const measured = panelBodyRef.current ? Math.ceil(panelBodyRef.current.offsetHeight) : 0;
      const neededHeight =
        measured > 0
          ? measured
          : estimatePanelHeight({
              pickerMode,
              showAlpha,
              showFormatSelector: showFormatSelector && safeFormats.length > 1,
              showInput,
              showSwatches,
              swatchCount: swatches.length,
            });

      const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING;
      const spaceAbove = rect.top - VIEWPORT_PADDING;

      let nextDir: "down" | "up" = directionRef.current;
      if (initialOpen || !isOpenRef.current) {
        nextDir = spaceBelow < neededHeight && spaceAbove > spaceBelow ? "up" : "down";
        upProgressMV.jump(nextDir === "up" ? 1 : 0);
      } else if (directionRef.current === "down") {
        if (spaceBelow < neededHeight - 8 && spaceAbove > spaceBelow + 16) {
          nextDir = "up";
        }
      } else if (spaceBelow >= neededHeight + 16 || spaceAbove < spaceBelow - 16) {
        nextDir = "down";
      }

      if (nextDir !== directionRef.current) {
        directionRef.current = nextDir;
        setDirection(nextDir);
      }

      const panelW = isFull ? Math.max(rect.width, PANEL_WIDTH) : PANEL_WIDTH;
      const spaceRight = window.innerWidth - rect.left - VIEWPORT_PADDING;
      const spaceLeft = rect.right - VIEWPORT_PADDING;
      setAlign(spaceRight < panelW && spaceLeft > spaceRight ? "right" : "left");
    },
    [
      isFull,
      pickerMode,
      safeFormats.length,
      showAlpha,
      showFormatSelector,
      showInput,
      showSwatches,
      swatches.length,
      upProgressMV,
    ],
  );

  useLayoutEffect(() => {
    if (!bodyMounted) return;
    const el = panelBodyRef.current;
    if (!el) return;
    const measure = () => {
      const next = Math.ceil(el.offsetHeight);
      if (next > 0) setMeasuredBodyHeight(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [bodyMounted]);

  useEffect(() => {
    if (reduceMotion) {
      headerHeightMV.jump(targetHeaderHeight);
      return;
    }
    const controls = animate(
      headerHeightMV,
      targetHeaderHeight,
      isOpen ? motionTokens.spring.morph : motionTokens.spring.smooth,
    );
    return () => controls.stop();
  }, [headerHeightMV, isOpen, motionTokens.spring.morph, motionTokens.spring.smooth, reduceMotion, targetHeaderHeight]);

  useEffect(() => {
    let cancelled = false;
    if (isOpen) {
      if (measuredBodyHeight <= 0) return;
      if (reduceMotion) {
        bodyHeightMV.jump(measuredBodyHeight);
        return;
      }
      const controls = animate(bodyHeightMV, measuredBodyHeight, motionTokens.spring.morph);
      return () => {
        cancelled = true;
        controls.stop();
      };
    }

    if (!bodyMounted) {
      bodyHeightMV.jump(0);
      return;
    }

    if (reduceMotion) {
      bodyHeightMV.jump(0);
      const raf = window.requestAnimationFrame(() => {
        if (!cancelled) setBodyMounted(false);
      });
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(raf);
      };
    }

    const controls = animate(bodyHeightMV, 0, {
      ...motionTokens.spring.smooth,
      onComplete: () => {
        if (!cancelled) setBodyMounted(false);
      },
    });
    return () => {
      cancelled = true;
      controls.stop();
    };
  }, [
    bodyHeightMV,
    bodyMounted,
    isOpen,
    measuredBodyHeight,
    motionTokens.spring.morph,
    motionTokens.spring.smooth,
    reduceMotion,
  ]);

  useEffect(() => {
    const targetUp = direction === "up" ? 1 : 0;
    if (reduceMotion || !isOpen) {
      upProgressMV.jump(targetUp);
      return;
    }
    const controls = animate(upProgressMV, targetUp, motionTokens.spring.morph);
    return () => controls.stop();
  }, [direction, isOpen, motionTokens.spring.morph, reduceMotion, upProgressMV]);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => resolvePlacement(false));
    const onWindowUpdate = () => resolvePlacement(false);
    window.addEventListener("resize", onWindowUpdate, { passive: true });
    window.addEventListener("scroll", onWindowUpdate, { passive: true, capture: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onWindowUpdate);
      window.removeEventListener("scroll", onWindowUpdate, true);
    };
  }, [isOpen, resolvePlacement]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpenState(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenState(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, setOpenState]);

  const commitHsva = useCallback(
    (patch: Partial<HsvaColor>) => {
      const next: HsvaColor = {
        ...currentHsva,
        ...patch,
        a: showAlpha ? clamp(patch.a ?? currentHsva.a, 0, 1) : 1,
      };
      const nextFormatted = formatColor(next, activeFormat, showAlpha);
      setChangeSource("value");
      setColorState({ hsva: next, emitted: nextFormatted });
      setDraftInput(null);
      onValueChange?.(nextFormatted);
    },
    [activeFormat, currentHsva, onValueChange, showAlpha],
  );

  const handleFormatChange = (nextFormat: ColorFormat) => {
    if (nextFormat === activeFormat) return;
    setChangeSource("format");
    setPrevFormat(nextFormat);
    if (controlledFormat === undefined) setInternalFormat(nextFormat);
    onFormatChange?.(nextFormat);
    setDraftInput(null);
    const nextFormatted = formatColor(currentHsva, nextFormat, showAlpha);
    setColorState({ hsva: currentHsva, emitted: nextFormatted });
    onValueChange?.(nextFormatted);
  };

  const commitDraftInput = () => {
    if (draftInput === null) return;
    const parsed = parseColor(draftInput);
    if (parsed) {
      commitHsva(parsed);
    } else {
      setDraftInput(null);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedValue);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable in non-secure contexts.
    }
  };

  const handleEyeDropper = async () => {
    const EyeDropperApi = getEyeDropper();
    if (!EyeDropperApi || disabled) return;
    try {
      const result = await new EyeDropperApi().open();
      const parsed = parseColor(result.sRGBHex);
      if (parsed) commitHsva({ ...parsed, a: showAlpha ? currentHsva.a : 1 });
    } catch {
      // User dismissed the eyedropper.
    }
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) resolvePlacement(true);
    setOpenState(!isOpen);
  };

  const morphTransition = reduceMotion
    ? { duration: 0 }
    : isOpen
      ? motionTokens.spring.morph
      : motionTokens.spring.smooth;
  const snappyTransition = reduceMotion ? { duration: 0 } : motionTokens.spring.snappy;

  const solidRgba = hsvaToRgba({ ...currentHsva, a: 1 });
  const solidCss = rgbCss(solidRgba.r, solidRgba.g, solidRgba.b);
  const huePureCss = `hsl(${currentHsva.h}, 100%, 50%)`;

  const channelSliders: ChannelSliderConfig[] = (() => {
    if (pickerMode !== "sliders") return [];

    if (activeFormat === "hsl") {
      const hsla = hsvaToHsla(currentHsva);
      const h = Math.round(hsla.h);
      const s = Math.round(hsla.s);
      const l = Math.round(hsla.l);
      return [
        {
          id: "ch-1",
          label: "Hue",
          displayValue: `${h}°`,
          value: h,
          unit: "°",
          numberFormat: INT_FORMAT,
          min: 0,
          max: 360,
          step: 1,
          valueText: `${h} degrees`,
          trackBackground: HUE_GRADIENT,
          thumbColor: `hsl(${h}, 100%, 50%)`,
          onChange: (nextH) => commitHsva(hslaToHsva({ ...hsla, h: nextH })),
        },
        {
          id: "ch-2",
          label: "Saturation",
          displayValue: `${s}%`,
          value: s,
          unit: "%",
          numberFormat: INT_FORMAT,
          min: 0,
          max: 100,
          step: 1,
          valueText: `${s}%`,
          trackBackground: `linear-gradient(to right, hsl(${h}, 0%, ${l}%) 0%, hsl(${h}, 100%, ${l}%) 100%)`,
          thumbColor: solidCss,
          onChange: (nextS) => commitHsva(hslaToHsva({ ...hsla, s: nextS })),
        },
        {
          id: "ch-3",
          label: "Lightness",
          displayValue: `${l}%`,
          value: l,
          unit: "%",
          numberFormat: INT_FORMAT,
          min: 0,
          max: 100,
          step: 1,
          valueText: `${l}%`,
          trackBackground: `linear-gradient(to right, hsl(${h}, ${s}%, 0%) 0%, hsl(${h}, ${s}%, 50%) 50%, hsl(${h}, ${s}%, 100%) 100%)`,
          thumbColor: solidCss,
          onChange: (nextL) => commitHsva(hslaToHsva({ ...hsla, l: nextL })),
        },
      ];
    }

    if (activeFormat === "oklch") {
      const oklch = rgbaToOklcha({ ...solidRgba, a: currentHsva.a });
      const lPct = Number((oklch.l * 100).toFixed(1));
      const cVal = Number(oklch.c.toFixed(3));
      const hVal = Number(oklch.h.toFixed(1));
      const maxChroma = 0.37;
      return [
        {
          id: "ch-1",
          label: "Lightness",
          displayValue: `${lPct}%`,
          value: lPct,
          unit: "%",
          numberFormat: DEC1_FORMAT,
          min: 0,
          max: 100,
          step: 0.5,
          valueText: `${lPct}%`,
          trackBackground: buildOklchGradient(8, (t) => ({ ...oklch, l: t, a: 1 })),
          thumbColor: solidCss,
          onChange: (nextL) =>
            commitHsva(rgbaToHsva(oklchaToRgba({ ...oklch, l: nextL / 100 }))),
        },
        {
          id: "ch-2",
          label: "Chroma",
          displayValue: cVal.toFixed(3),
          value: cVal,
          unit: "",
          numberFormat: DEC3_FIXED_FORMAT,
          min: 0,
          max: maxChroma,
          step: 0.002,
          valueText: cVal.toFixed(3),
          trackBackground: buildOklchGradient(8, (t) => ({ ...oklch, c: t * maxChroma, a: 1 })),
          thumbColor: solidCss,
          onChange: (nextC) =>
            commitHsva(rgbaToHsva(oklchaToRgba({ ...oklch, c: nextC }))),
        },
        {
          id: "ch-3",
          label: "Hue",
          displayValue: `${hVal}°`,
          value: hVal,
          unit: "°",
          numberFormat: DEC1_FORMAT,
          min: 0,
          max: 360,
          step: 1,
          valueText: `${hVal} degrees`,
          trackBackground: buildOklchGradient(10, (t) => ({
            l: clamp(oklch.l, 0.45, 0.8),
            c: Math.max(oklch.c, 0.16),
            h: t * 360,
            a: 1,
          })),
          thumbColor: solidCss,
          onChange: (nextH) =>
            commitHsva(rgbaToHsva(oklchaToRgba({ ...oklch, h: nextH }))),
        },
      ];
    }

    // HEX and RGB both expose Red, Green, Blue channels.
    return [
      {
        id: "ch-1",
        label: "Red",
        displayValue: String(solidRgba.r),
        value: solidRgba.r,
        unit: "",
        numberFormat: INT_FORMAT,
        min: 0,
        max: 255,
        step: 1,
        valueText: `${solidRgba.r} of 255`,
        trackBackground: `linear-gradient(to right, ${rgbCss(0, solidRgba.g, solidRgba.b)} 0%, ${rgbCss(255, solidRgba.g, solidRgba.b)} 100%)`,
        thumbColor: solidCss,
        onChange: (r) => commitHsva(rgbaToHsva({ ...solidRgba, r, a: currentHsva.a })),
      },
      {
        id: "ch-2",
        label: "Green",
        displayValue: String(solidRgba.g),
        value: solidRgba.g,
        unit: "",
        numberFormat: INT_FORMAT,
        min: 0,
        max: 255,
        step: 1,
        valueText: `${solidRgba.g} of 255`,
        trackBackground: `linear-gradient(to right, ${rgbCss(solidRgba.r, 0, solidRgba.b)} 0%, ${rgbCss(solidRgba.r, 255, solidRgba.b)} 100%)`,
        thumbColor: solidCss,
        onChange: (g) => commitHsva(rgbaToHsva({ ...solidRgba, g, a: currentHsva.a })),
      },
      {
        id: "ch-3",
        label: "Blue",
        displayValue: String(solidRgba.b),
        value: solidRgba.b,
        unit: "",
        numberFormat: INT_FORMAT,
        min: 0,
        max: 255,
        step: 1,
        valueText: `${solidRgba.b} of 255`,
        trackBackground: `linear-gradient(to right, ${rgbCss(solidRgba.r, solidRgba.g, 0)} 0%, ${rgbCss(solidRgba.r, solidRgba.g, 255)} 100%)`,
        thumbColor: solidCss,
        onChange: (b) => commitHsva(rgbaToHsva({ ...solidRgba, b, a: currentHsva.a })),
      },
    ];
  })();

  const alphaPercent = Math.round(currentHsva.a * 100);

  return (
    <div
      ref={rootRef}
      className={[
        "relative inline-block shrink-0",
        isFull ? "w-[296px] max-w-full" : "",
        isOpen || bodyMounted ? "z-[120]" : "z-0",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={isFull ? { height: triggerHeight } : { width: compactDiameter, height: compactDiameter }}
    >
      {name ? <input type="hidden" name={name} value={formattedValue} /> : null}

      <motion.div
        style={{ height: shellHeight, y: shellY }}
        className={[
          "absolute top-0 overflow-hidden rounded-[23px] transition-colors",
          align === "right" ? "right-0" : "left-0",
          isOpen || bodyMounted
            ? "bg-[var(--surface)] shadow-[var(--shadow-floating)] ring-1 ring-[color-mix(in_srgb,var(--border)_78%,transparent)]"
            : isFull
              ? "bg-[var(--surface)] ring-1 ring-[color-mix(in_srgb,var(--border)_78%,transparent)]"
              : "bg-transparent",
        ]
          .filter(Boolean)
          .join(" ")}
        initial={false}
        animate={{ width: isFull ? "100%" : isOpen ? PANEL_WIDTH : compactDiameter }}
        transition={morphTransition}
      >
        {/* Trigger header (stays locked at the trigger anchor during down/up flips) */}
        <motion.button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={
            ariaLabel ??
            (typeof label === "string"
              ? `${label}, selected color ${formattedValue}`
              : `Choose color, current value ${formattedValue}`)
          }
          onClick={handleToggle}
          initial={false}
          style={{ y: headerY, height: headerHeightMV }}
          animate={{
            paddingLeft: isOpen || isFull ? 10 : 0,
            paddingRight: isOpen || isFull ? 12 : 0,
          }}
          transition={morphTransition}
          className={[
            "absolute top-0 right-0 left-0 z-20 flex w-full cursor-pointer items-center gap-3 rounded-[23px] border-0 text-left focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-50",
            isOpen || bodyMounted || isFull ? "bg-[var(--surface)]" : "bg-transparent",
          ].join(" ")}
        >
          <motion.span
            initial={false}
            animate={{
              width: isOpen || isFull ? 32 : compactDiameter,
              height: isOpen || isFull ? 32 : compactDiameter,
            }}
            transition={morphTransition}
            style={CHECKERBOARD_STYLE}
            className="relative inline-block shrink-0 overflow-hidden rounded-full bg-[var(--surface)]"
          >
            <span
              style={{ backgroundColor: cssPreviewColor }}
              className="absolute inset-0 rounded-full ring-1 ring-inset ring-black/14 dark:ring-white/16"
            />
          </motion.span>

          <motion.span
            className="flex min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden whitespace-nowrap"
            initial={false}
            animate={{ opacity: showHeaderValue ? 1 : 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    duration: motionTokens.duration.fast,
                    delay: isOpen && !isFull ? motionTokens.duration.instant : 0,
                  }
            }
          >
            <span className="min-w-0 flex-1">
              {label ? (
                <span className="block truncate text-[11px] font-medium text-[var(--text-secondary)]">
                  {typeof label === "string" ? <MorphingText value={label} /> : label}
                </span>
              ) : null}
              <span className="block truncate font-mono text-[13px] font-medium tabular-nums text-[var(--text)]">
                <AnimatedColorValue
                  hsva={currentHsva}
                  format={activeFormat}
                  showAlpha={showAlpha}
                  formattedValue={formattedValue}
                  changeSource={changeSource}
                />
              </span>
            </span>

            <span className="shrink-0 rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium tracking-[0.06em] text-[var(--text-secondary)] uppercase">
              <MorphingText value={activeFormat.toUpperCase()} />
            </span>
          </motion.span>
        </motion.button>

        {/* Expandable picker body (glides smoothly behind header during down/up flips) */}
        {bodyMounted ? (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label={typeof label === "string" ? `${label} color picker` : "Color picker"}
            aria-hidden={!isOpen || undefined}
            inert={!isOpen}
            style={{ y: bodyY }}
            initial={{ opacity: 0 }}
            animate={{
              opacity: isOpen ? 1 : 0,
              transition: reduceMotion
                ? { duration: 0 }
                : isOpen
                  ? {
                      duration: motionTokens.duration.standard,
                      delay: motionTokens.duration.instant,
                      ease: motionTokens.ease.enter,
                    }
                  : {
                      duration: motionTokens.duration.instant,
                      ease: motionTokens.ease.standard,
                    },
            }}
            className={[
              "absolute top-0 right-0 left-0 z-10",
              !isOpen ? "pointer-events-none" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div
              ref={panelBodyRef}
              className={[
                "flex flex-col gap-3 px-3 pt-2 pb-3",
                isFull ? "w-full min-w-[260px]" : "w-[296px]",
              ].join(" ")}
            >
                {pickerMode === "area" ? (
                  <>
                    {/* 2D Saturation–Brightness surface */}
                    <SaturationArea
                      hsva={currentHsva}
                      disabled={disabled}
                      reduceMotion={reduceMotion}
                      springTransition={motionTokens.spring.snappy}
                      onChange={commitHsva}
                    />

                    {/* Hue & optional Alpha sliders */}
                    <div className="flex flex-col gap-2.5">
                      <ChannelTrack
                        label="Hue"
                        value={Math.round(currentHsva.h)}
                        min={0}
                        max={360}
                        valueText={`${Math.round(currentHsva.h)} degrees`}
                        trackBackground={HUE_GRADIENT}
                        thumbColor={huePureCss}
                        disabled={disabled}
                        reduceMotion={reduceMotion}
                        springTransition={motionTokens.spring.snappy}
                        onChange={(h) => commitHsva({ h })}
                      />

                      {showAlpha ? (
                        <ChannelTrack
                          label="Alpha"
                          value={alphaPercent}
                          min={0}
                          max={100}
                          valueText={`${alphaPercent}%`}
                          checkerboard
                          trackBackground={`linear-gradient(to right, transparent 0%, ${solidCss} 100%)`}
                          thumbColor={cssPreviewColor}
                          disabled={disabled}
                          reduceMotion={reduceMotion}
                          springTransition={motionTokens.spring.snappy}
                          onChange={(pct) => commitHsva({ a: pct / 100 })}
                        />
                      ) : null}
                    </div>
                  </>
                ) : (
                  /* Channel sliders mode (RGB / HSL / OKLCH + optional Alpha) */
                  <div className="flex flex-col gap-2.5 pt-0.5">
                    {channelSliders.map((channel) => (
                      <div key={channel.id} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[11px] leading-none">
                          <span className="font-medium text-[var(--text-secondary)]">
                            <MorphingText value={channel.label} />
                          </span>
                          <span className="font-mono font-medium tabular-nums text-[var(--text)]">
                            <AnimatedChannelValue
                              value={channel.value}
                              unit={channel.unit}
                              numberFormat={channel.numberFormat}
                              displayValue={channel.displayValue}
                              changeSource={changeSource}
                            />
                          </span>
                        </div>
                        <ChannelTrack
                          label={channel.label}
                          value={channel.value}
                          min={channel.min}
                          max={channel.max}
                          step={channel.step}
                          valueText={channel.valueText}
                          trackBackground={channel.trackBackground}
                          thumbColor={channel.thumbColor}
                          disabled={disabled}
                          reduceMotion={reduceMotion}
                          springTransition={motionTokens.spring.snappy}
                          onChange={channel.onChange}
                        />
                      </div>
                    ))}

                    {showAlpha ? (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[11px] leading-none">
                          <span className="font-medium text-[var(--text-secondary)]">Alpha</span>
                          <span className="inline-flex items-center font-mono font-medium tabular-nums text-[var(--text)]">
                            <RollingNumber value={alphaPercent} locale="en-US" format={INT_FORMAT} />
                            <span>%</span>
                          </span>
                        </div>
                        <ChannelTrack
                          label="Alpha"
                          value={alphaPercent}
                          min={0}
                          max={100}
                          valueText={`${alphaPercent}%`}
                          checkerboard
                          trackBackground={`linear-gradient(to right, transparent 0%, ${solidCss} 100%)`}
                          thumbColor={cssPreviewColor}
                          disabled={disabled}
                          reduceMotion={reduceMotion}
                          springTransition={motionTokens.spring.snappy}
                          onChange={(pct) => commitHsva({ a: pct / 100 })}
                        />
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Format selector */}
                {showFormatSelector && safeFormats.length > 1 ? (
                  <div
                    role="tablist"
                    aria-label="Color format"
                    className="grid gap-1 rounded-[12px] bg-[var(--surface-muted)] p-1"
                    style={{ gridTemplateColumns: `repeat(${safeFormats.length}, minmax(0, 1fr))` }}
                  >
                    {safeFormats.map((fmt, index) => {
                      const selected = fmt === activeFormat;
                      return (
                        <button
                          key={fmt}
                          ref={(node) => {
                            formatTabRefs.current[index] = node;
                          }}
                          type="button"
                          role="tab"
                          disabled={disabled}
                          aria-selected={selected}
                          tabIndex={disabled ? -1 : selected ? 0 : -1}
                          onClick={() => handleFormatChange(fmt)}
                          onKeyDown={(event) => {
                            if (disabled) return;
                            let nextIndex: number | null = null;
                            if (event.key === "ArrowRight") {
                              nextIndex = (index + 1) % safeFormats.length;
                            } else if (event.key === "ArrowLeft") {
                              nextIndex = (index - 1 + safeFormats.length) % safeFormats.length;
                            } else if (event.key === "Home") {
                              nextIndex = 0;
                            } else if (event.key === "End") {
                              nextIndex = safeFormats.length - 1;
                            }
                            if (nextIndex !== null) {
                              event.preventDefault();
                              handleFormatChange(safeFormats[nextIndex]);
                              formatTabRefs.current[nextIndex]?.focus();
                            }
                          }}
                          className={`relative h-7 cursor-pointer rounded-[8px] border-0 bg-transparent text-[11px] font-medium tracking-[0.04em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-50 ${
                            selected ? "text-[var(--text)]" : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                          }`}
                        >
                          {selected ? (
                            <motion.span
                              layoutId={formatHighlightId}
                              aria-hidden="true"
                              transition={snappyTransition}
                              className="absolute inset-0 rounded-[8px] bg-[var(--surface)] shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
                            />
                          ) : null}
                          <span className="relative z-10">{fmt}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {/* Editable color input + Copy / EyeDropper actions */}
                {showInput || showCopy || (showEyeDropper && eyeDropperSupported) ? (
                  <div className="flex items-center gap-1.5">
                    {showInput ? (
                      <div className="relative min-w-0 flex-1">
                        <input
                          type="text"
                          aria-label={`${activeFormat.toUpperCase()} color value`}
                          spellCheck={false}
                          autoComplete="off"
                          value={draftInput ?? formattedValue}
                          disabled={disabled}
                          onFocus={() => setInputFocused(true)}
                          onChange={(event) => setDraftInput(event.target.value)}
                          onBlur={() => {
                            setInputFocused(false);
                            commitDraftInput();
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              commitDraftInput();
                            } else if (event.key === "Escape") {
                              event.stopPropagation();
                              setDraftInput(null);
                            }
                          }}
                          className={`h-9 w-full rounded-[12px] border border-[color-mix(in_srgb,var(--border)_80%,transparent)] bg-[var(--surface-muted)] px-2.5 font-mono text-xs tabular-nums transition-colors focus:border-[var(--focus)] focus:bg-[var(--surface)] focus:outline-none ${
                            inputFocused ? "text-[var(--text)]" : "text-transparent selection:bg-transparent"
                          }`}
                        />
                        {!inputFocused ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 right-2.5 left-2.5 flex items-center overflow-hidden font-mono text-xs tabular-nums text-[var(--text)]"
                          >
                            <AnimatedColorValue
                              hsva={currentHsva}
                              format={activeFormat}
                              showAlpha={showAlpha}
                              formattedValue={formattedValue}
                              changeSource={changeSource}
                            />
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    {showEyeDropper && eyeDropperSupported ? (
                      <Button
                        size="small"
                        variant="text"
                        tone="secondary"
                        disabled={disabled}
                        className="!size-9 !min-h-0 !rounded-[12px] !p-0"
                        aria-label="Pick color from screen"
                        icon={<Pipette size={15} aria-hidden="true" />}
                        onClick={handleEyeDropper}
                      />
                    ) : null}

                    {showCopy ? (
                      <Button
                        size="small"
                        variant="text"
                        tone={copied ? "success" : "secondary"}
                        disabled={disabled}
                        className="!size-9 !min-h-0 !rounded-[12px] !p-0"
                        aria-label={copied ? "Color copied" : "Copy color value"}
                        icon={[
                          <Copy key="copy" size={15} aria-hidden="true" />,
                          <Check key="check" size={15} aria-hidden="true" />,
                        ]}
                        state={copied ? 1 : 0}
                        onClick={handleCopy}
                      />
                    ) : null}
                  </div>
                ) : null}

                {/* Preset swatches */}
                {showSwatches && swatches.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5" role="group" aria-label="Preset colors">
                    {swatches.map((swatch) => {
                      const parsed = parseColor(swatch);
                      const active = parsed ? colorsMatch(currentHsva, parsed) : false;
                      return (
                        <button
                          key={swatch}
                          type="button"
                          disabled={disabled}
                          aria-label={`Select color ${swatch}`}
                          aria-pressed={active}
                          onClick={() => {
                            if (parsed) commitHsva({ ...parsed, a: showAlpha ? parsed.a : 1 });
                          }}
                          className="relative flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {active ? (
                            <motion.span
                              layoutId={swatchRingId}
                              aria-hidden="true"
                              transition={snappyTransition}
                              className="pointer-events-none absolute -inset-[3px] rounded-full ring-2 ring-[var(--focus)]"
                            />
                          ) : null}
                          <ColorSwatchCircle color={swatch} size={22} />
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <span role="status" aria-live="polite" className="sr-only">
                  {copied ? `Copied ${formattedValue}` : ""}
                </span>
            </div>
          </motion.div>
        ) : null}
      </motion.div>
    </div>
  );
}
