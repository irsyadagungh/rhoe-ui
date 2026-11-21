"use client";

import { useSyncExternalStore } from "react";

export const MOTION_PRESETS = ["spring", "bounce", "snappy", "smooth", "none"] as const;
export type MotionPreset = (typeof MOTION_PRESETS)[number];

export type CubicBezier = readonly [number, number, number, number];

export interface MotionSpringSpec {
  readonly type: "spring";
  readonly visualDuration: number;
  readonly bounce: number;
}

export interface MotionSettleSpec {
  readonly type: "spring";
  readonly stiffness: number;
  readonly damping: number;
}

export interface MotionTokens {
  readonly duration: {
    readonly instant: number;
    readonly fast: number;
    readonly standard: number;
    readonly considered: number;
    readonly reveal: number;
    readonly expand: number;
    readonly lineReveal: number;
  };
  readonly ease: {
    readonly enter: CubicBezier;
    readonly standard: CubicBezier;
    readonly overlay: CubicBezier;
    readonly emphasized: CubicBezier;
    readonly bounce: CubicBezier;
  };
  readonly bounce: {
    readonly none: number;
    readonly subtle: number;
    readonly crisp: number;
    readonly expressive: number;
    readonly playful: number;
  };
  readonly spring: {
    readonly taut: MotionSpringSpec;
    readonly snappy: MotionSpringSpec;
    readonly smooth: MotionSpringSpec;
    readonly morph: MotionSpringSpec;
    readonly gentle: MotionSpringSpec;
    readonly bouncy: MotionSpringSpec;
    readonly settle: MotionSettleSpec;
  };
  readonly stagger: {
    readonly item: number;
    readonly character: number;
    readonly word: number;
    readonly line: number;
  };
  readonly blur: {
    readonly subtle: number;
    readonly soft: number;
    readonly medium: number;
    readonly reveal: number;
  };
}

export interface MotionTokenOverrides {
  duration?: Partial<MotionTokens["duration"]>;
  ease?: Partial<MotionTokens["ease"]>;
  bounce?: Partial<MotionTokens["bounce"]>;
  spring?: Partial<MotionTokens["spring"]>;
  stagger?: Partial<MotionTokens["stagger"]>;
  blur?: Partial<MotionTokens["blur"]>;
}

export interface MotionSnapshot {
  readonly preset: MotionPreset;
  readonly tokens: MotionTokens;
}

export const MOTION_STORAGE_KEY = "rhoe-ui-motion";
export const MOTION_CHANGE_EVENT = "rhoe-ui-motion-change";

const DEFAULT_PRESET: MotionPreset = "spring";

export const motionTokens: MotionTokens = {
  duration: {
    instant: 0.12,
    fast: 0.16,
    standard: 0.24,
    considered: 0.48,
    reveal: 0.6,
    expand: 0.72,
    lineReveal: 0.86,
  },
  ease: {
    enter: [0.16, 1, 0.3, 1],
    standard: [0.22, 1, 0.36, 1],
    overlay: [0.32, 0.72, 0, 1],
    emphasized: [0.2, 0, 0, 1],
    bounce: [0.34, 1.56, 0.64, 1],
  },
  bounce: {
    none: 0,
    subtle: 0.06,
    crisp: 0.12,
    expressive: 0.2,
    playful: 0.32,
  },
  spring: {
    taut: { type: "spring", visualDuration: 0.22, bounce: 0.08 },
    snappy: { type: "spring", visualDuration: 0.26, bounce: 0.12 },
    smooth: { type: "spring", visualDuration: 0.4, bounce: 0 },
    morph: { type: "spring", visualDuration: 0.42, bounce: 0.16 },
    gentle: { type: "spring", visualDuration: 0.5, bounce: 0.05 },
    bouncy: { type: "spring", visualDuration: 0.38, bounce: 0.28 },
    settle: { type: "spring", stiffness: 420, damping: 38 },
  },
  stagger: { item: 0.035, character: 0.025, word: 0.075, line: 0.08 },
  blur: { subtle: 2, soft: 3, medium: 4, reveal: 6 },
} as const;

export const motionPresets: Record<MotionPreset, MotionTokens> = {
  spring: motionTokens,
  bounce: {
    duration: {
      instant: 0.12,
      fast: 0.18,
      standard: 0.28,
      considered: 0.5,
      reveal: 0.62,
      expand: 0.74,
      lineReveal: 0.88,
    },
    ease: {
      enter: [0.22, 1.18, 0.36, 1],
      standard: [0.22, 1, 0.36, 1],
      overlay: [0.32, 0.72, 0, 1],
      emphasized: [0.34, 1.56, 0.64, 1],
      bounce: [0.34, 1.85, 0.64, 1],
    },
    bounce: {
      none: 0,
      subtle: 0.32,
      crisp: 0.42,
      expressive: 0.52,
      playful: 0.62,
    },
    spring: {
      taut: { type: "spring", visualDuration: 0.28, bounce: 0.4 },
      snappy: { type: "spring", visualDuration: 0.34, bounce: 0.48 },
      smooth: { type: "spring", visualDuration: 0.42, bounce: 0 },
      morph: { type: "spring", visualDuration: 0.48, bounce: 0.46 },
      gentle: { type: "spring", visualDuration: 0.56, bounce: 0.34 },
      bouncy: { type: "spring", visualDuration: 0.48, bounce: 0.58 },
      settle: { type: "spring", stiffness: 360, damping: 16 },
    },
    stagger: { item: 0.04, character: 0.03, word: 0.08, line: 0.09 },
    blur: { subtle: 2, soft: 3, medium: 4, reveal: 6 },
  },
  snappy: {
    duration: {
      instant: 0.08,
      fast: 0.11,
      standard: 0.16,
      considered: 0.3,
      reveal: 0.38,
      expand: 0.44,
      lineReveal: 0.54,
    },
    ease: {
      enter: [0.14, 1, 0.28, 1],
      standard: [0.2, 1, 0.32, 1],
      overlay: [0.26, 0.82, 0, 1],
      emphasized: [0.18, 0, 0, 1],
      bounce: [0.3, 1.35, 0.6, 1],
    },
    bounce: {
      none: 0,
      subtle: 0.03,
      crisp: 0.06,
      expressive: 0.1,
      playful: 0.16,
    },
    spring: {
      taut: { type: "spring", visualDuration: 0.14, bounce: 0.04 },
      snappy: { type: "spring", visualDuration: 0.17, bounce: 0.06 },
      smooth: { type: "spring", visualDuration: 0.24, bounce: 0 },
      morph: { type: "spring", visualDuration: 0.26, bounce: 0.06 },
      gentle: { type: "spring", visualDuration: 0.32, bounce: 0 },
      bouncy: { type: "spring", visualDuration: 0.24, bounce: 0.14 },
      settle: { type: "spring", stiffness: 580, damping: 46 },
    },
    stagger: { item: 0.02, character: 0.015, word: 0.045, line: 0.05 },
    blur: { subtle: 1, soft: 2, medium: 3, reveal: 4 },
  },
  smooth: {
    duration: {
      instant: 0.14,
      fast: 0.2,
      standard: 0.3,
      considered: 0.54,
      reveal: 0.68,
      expand: 0.8,
      lineReveal: 0.94,
    },
    ease: {
      enter: [0.22, 1, 0.36, 1],
      standard: [0.25, 1, 0.5, 1],
      overlay: [0.32, 0.72, 0, 1],
      emphasized: [0.2, 0, 0, 1],
      bounce: [0.22, 1, 0.36, 1],
    },
    bounce: {
      none: 0,
      subtle: 0,
      crisp: 0,
      expressive: 0,
      playful: 0,
    },
    spring: {
      taut: { type: "spring", visualDuration: 0.26, bounce: 0 },
      snappy: { type: "spring", visualDuration: 0.3, bounce: 0 },
      smooth: { type: "spring", visualDuration: 0.46, bounce: 0 },
      morph: { type: "spring", visualDuration: 0.48, bounce: 0 },
      gentle: { type: "spring", visualDuration: 0.58, bounce: 0 },
      bouncy: { type: "spring", visualDuration: 0.44, bounce: 0 },
      settle: { type: "spring", stiffness: 320, damping: 36 },
    },
    stagger: { item: 0.04, character: 0.03, word: 0.085, line: 0.09 },
    blur: { subtle: 2, soft: 4, medium: 5, reveal: 7 },
  },
  none: {
    duration: {
      instant: 0,
      fast: 0,
      standard: 0,
      considered: 0,
      reveal: 0,
      expand: 0,
      lineReveal: 0,
    },
    ease: {
      enter: [0, 0, 1, 1],
      standard: [0, 0, 1, 1],
      overlay: [0, 0, 1, 1],
      emphasized: [0, 0, 1, 1],
      bounce: [0, 0, 1, 1],
    },
    bounce: {
      none: 0,
      subtle: 0,
      crisp: 0,
      expressive: 0,
      playful: 0,
    },
    spring: {
      // Keep minimum valid positive duration (springDefaults.minDuration = 0.01) so callers
      // forwarding spring objects without a reduced-motion branch do not fall back to 0.3s.
      taut: { type: "spring", visualDuration: 0.01, bounce: 0 },
      snappy: { type: "spring", visualDuration: 0.01, bounce: 0 },
      smooth: { type: "spring", visualDuration: 0.01, bounce: 0 },
      morph: { type: "spring", visualDuration: 0.01, bounce: 0 },
      gentle: { type: "spring", visualDuration: 0.01, bounce: 0 },
      bouncy: { type: "spring", visualDuration: 0.01, bounce: 0 },
      settle: { type: "spring", stiffness: 2000, damping: 200 },
    },
    stagger: { item: 0, character: 0, word: 0, line: 0 },
    blur: { subtle: 0, soft: 0, medium: 0, reveal: 0 },
  },
};

const CSS_DURATION_KEYS = ["instant", "fast", "standard", "considered", "reveal", "expand"] as const;
const CSS_EASE_KEYS = ["enter", "standard", "overlay", "emphasized", "bounce"] as const;

const SERVER_SNAPSHOT: MotionSnapshot = { preset: DEFAULT_PRESET, tokens: motionTokens };

let currentOverrides: MotionTokenOverrides = {};
let overridesVersion = 0;
let cachedKey = "";
let cachedSnapshot: MotionSnapshot = SERVER_SNAPSHOT;

const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
let windowListening = false;

export function isMotionPreset(value: string | null | undefined): value is MotionPreset {
  return value === "spring" || value === "bounce" || value === "snappy" || value === "smooth" || value === "none";
}

function mergeMotionTokens(base: MotionTokens, overrides: MotionTokenOverrides): MotionTokens {
  if (
    !overrides.duration &&
    !overrides.ease &&
    !overrides.bounce &&
    !overrides.spring &&
    !overrides.stagger &&
    !overrides.blur
  ) {
    return base;
  }

  return {
    duration: overrides.duration ? { ...base.duration, ...overrides.duration } : base.duration,
    ease: overrides.ease ? { ...base.ease, ...overrides.ease } : base.ease,
    bounce: overrides.bounce ? { ...base.bounce, ...overrides.bounce } : base.bounce,
    spring: overrides.spring ? { ...base.spring, ...overrides.spring } : base.spring,
    stagger: overrides.stagger ? { ...base.stagger, ...overrides.stagger } : base.stagger,
    blur: overrides.blur ? { ...base.blur, ...overrides.blur } : base.blur,
  };
}

function readDomPreset(): MotionPreset {
  if (typeof document === "undefined") return DEFAULT_PRESET;
  const attr = document.documentElement.dataset.motion;
  return isMotionPreset(attr) ? attr : DEFAULT_PRESET;
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function onStorage(event: StorageEvent) {
  if (event.key !== MOTION_STORAGE_KEY || typeof document === "undefined") return;
  const next = isMotionPreset(event.newValue) ? event.newValue : DEFAULT_PRESET;
  const root = document.documentElement;
  if (next === DEFAULT_PRESET) root.removeAttribute("data-motion");
  else root.dataset.motion = next;
  notifyListeners();
}

function attachGlobalWatchers() {
  if (typeof document === "undefined") return;
  if (!observer) {
    observer = new MutationObserver(() => {
      notifyListeners();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-motion"],
    });
  }
  if (!windowListening && typeof window !== "undefined") {
    window.addEventListener(MOTION_CHANGE_EVENT, notifyListeners);
    window.addEventListener("storage", onStorage);
    windowListening = true;
  }
}

function detachGlobalWatchers() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  if (windowListening && typeof window !== "undefined") {
    window.removeEventListener(MOTION_CHANGE_EVENT, notifyListeners);
    window.removeEventListener("storage", onStorage);
    windowListening = false;
  }
}

function subscribeMotion(callback: () => void) {
  listeners.add(callback);
  if (listeners.size === 1) attachGlobalWatchers();
  return () => {
    listeners.delete(callback);
    if (listeners.size === 0) detachGlobalWatchers();
  };
}

function syncCssOverrides(overrides: MotionTokenOverrides) {
  if (typeof document === "undefined") return;
  const style = document.documentElement.style;

  for (const key of CSS_DURATION_KEYS) {
    const val = overrides.duration?.[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      style.setProperty(`--rhoe-duration-${key}`, `${val === 0 ? 0.01 : Math.round(val * 10000) / 10}ms`);
    } else {
      style.removeProperty(`--rhoe-duration-${key}`);
    }
  }

  for (const key of CSS_EASE_KEYS) {
    const curve = overrides.ease?.[key];
    if (curve) {
      style.setProperty(`--rhoe-ease-${key}`, `cubic-bezier(${curve.join(", ")})`);
    } else {
      style.removeProperty(`--rhoe-ease-${key}`);
    }
  }
}

export function getMotionPreset(): MotionPreset {
  return readDomPreset();
}

export function getMotionSnapshot(): MotionSnapshot {
  const preset = readDomPreset();
  const key = `${preset}:${overridesVersion}`;
  if (key === cachedKey) return cachedSnapshot;
  cachedKey = key;
  cachedSnapshot = {
    preset,
    tokens: mergeMotionTokens(motionPresets[preset], currentOverrides),
  };
  return cachedSnapshot;
}

function getServerSnapshot(): MotionSnapshot {
  return SERVER_SNAPSHOT;
}

export function setMotionPreset(preset: MotionPreset, options?: { persist?: boolean }): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (preset === DEFAULT_PRESET) root.removeAttribute("data-motion");
  else root.dataset.motion = preset;

  if (options?.persist !== false && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(MOTION_STORAGE_KEY, preset);
    } catch {
      /* Ignore storage access errors in restricted contexts */
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(MOTION_CHANGE_EVENT));
  } else {
    notifyListeners();
  }
}

export function setMotionOverrides(overrides: MotionTokenOverrides): void {
  currentOverrides = {
    duration: overrides.duration ? { ...currentOverrides.duration, ...overrides.duration } : currentOverrides.duration,
    ease: overrides.ease ? { ...currentOverrides.ease, ...overrides.ease } : currentOverrides.ease,
    bounce: overrides.bounce ? { ...currentOverrides.bounce, ...overrides.bounce } : currentOverrides.bounce,
    spring: overrides.spring ? { ...currentOverrides.spring, ...overrides.spring } : currentOverrides.spring,
    stagger: overrides.stagger ? { ...currentOverrides.stagger, ...overrides.stagger } : currentOverrides.stagger,
    blur: overrides.blur ? { ...currentOverrides.blur, ...overrides.blur } : currentOverrides.blur,
  };
  overridesVersion += 1;
  syncCssOverrides(currentOverrides);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(MOTION_CHANGE_EVENT));
  } else {
    notifyListeners();
  }
}

export function resetMotion(options?: { persist?: boolean }): void {
  currentOverrides = {};
  overridesVersion += 1;
  syncCssOverrides(currentOverrides);
  setMotionPreset(DEFAULT_PRESET, options);
}

export function useMotionSnapshot(): MotionSnapshot {
  return useSyncExternalStore(subscribeMotion, getMotionSnapshot, getServerSnapshot);
}

export function useMotionPreset(): MotionPreset {
  return useMotionSnapshot().preset;
}

export function useMotionTokens(): MotionTokens {
  return useMotionSnapshot().tokens;
}
