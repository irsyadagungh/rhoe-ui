"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

export interface GlowingButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Text or content rendered inside the button. */
  text?: ReactNode;
  /** Optional children content (takes precedence if provided alongside `text`). */
  children?: ReactNode;
  /** Solid fill color of the button surface. @default "#ffffff" */
  buttonColor?: string;
  /** Text and icon color inside the button. @default "#000000" */
  textColor?: string;
  /** Spread radius in pixels when the button is pressed or held. @default 460 */
  lightRadius?: number;
  /** RGB spectrum stops used for the glow and radial light emission. */
  colors?: readonly string[];
  /** Rotation speed multiplier for the RGB spectrum. @default 1 */
  speed?: number;
  /** Cast physical 2D shadows behind nearby DOM elements within `lightRadius`. @default true */
  castShadows?: boolean;
  /**
   * Optional CSS selector for elements that block light.
   * When omitted, nearby visible elements and `[data-glow-obstacle]` elements are detected automatically.
   */
  obstacleSelector?: string;
}

interface ObstacleBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  radius: number;
  isText?: boolean;
}

interface Vec2 {
  x: number;
  y: number;
}

const DEFAULT_RGB_COLORS = [
  "#ff2975",
  "#ff8a00",
  "#ffe600",
  "#00f59b",
  "#00d2ff",
  "#7b2ff7",
  "#ff2975",
] as const;

function parseHexOrRgb(color: string): [number, number, number] {
  const trimmed = color.trim();
  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return [
        Number.parseInt(hex[0] + hex[0], 16) || 0,
        Number.parseInt(hex[1] + hex[1], 16) || 0,
        Number.parseInt(hex[2] + hex[2], 16) || 0,
      ];
    }
    if (hex.length >= 6) {
      return [
        Number.parseInt(hex.slice(0, 2), 16) || 0,
        Number.parseInt(hex.slice(2, 4), 16) || 0,
        Number.parseInt(hex.slice(4, 6), 16) || 0,
      ];
    }
  }
  const match = trimmed.match(/rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/i);
  if (match) {
    return [Number(match[1]) || 0, Number(match[2]) || 0, Number(match[3]) || 0];
  }
  return [255, 255, 255];
}

function sampleSpectrum(
  rgbStops: readonly [number, number, number][],
  normalizedAngle: number,
): [number, number, number] {
  if (rgbStops.length === 0) return [255, 255, 255];
  if (rgbStops.length === 1) return rgbStops[0];
  const wrapped = ((normalizedAngle % 1) + 1) % 1;
  const scaled = wrapped * (rgbStops.length - 1);
  const idx = Math.min(rgbStops.length - 2, Math.floor(scaled));
  const t = scaled - idx;
  const a = rgbStops[idx];
  const b = rgbStops[idx + 1];
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, radius);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function buildRoundedPolygon(box: ObstacleBox): Vec2[] {
  const r = Math.max(0, Math.min(box.radius, box.width * 0.5, box.height * 0.5));
  if (r < 2) {
    return [
      { x: box.left, y: box.top },
      { x: box.right, y: box.top },
      { x: box.right, y: box.bottom },
      { x: box.left, y: box.bottom },
    ];
  }

  const pts: Vec2[] = [];
  const corners = [
    { cx: box.right - r, cy: box.top + r, start: -Math.PI * 0.5, end: 0 },
    { cx: box.right - r, cy: box.bottom - r, start: 0, end: Math.PI * 0.5 },
    { cx: box.left + r, cy: box.bottom - r, start: Math.PI * 0.5, end: Math.PI },
    { cx: box.left + r, cy: box.top + r, start: Math.PI, end: Math.PI * 1.5 },
  ];

  const steps = 3;
  for (const c of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = c.start + ((c.end - c.start) * i) / steps;
      pts.push({
        x: c.cx + Math.cos(a) * r,
        y: c.cy + Math.sin(a) * r,
      });
    }
  }
  return pts;
}

function collectObstacles(
  buttonEl: HTMLElement,
  originX: number,
  originY: number,
  maxRadius: number,
  obstacleSelector?: string,
): ObstacleBox[] {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const buttonRect = buttonEl.getBoundingClientRect();
  const results: ObstacleBox[] = [];
  const seen = new Set<Element>();

  const tryAddElement = (el: Element) => {
    if (seen.has(el)) return;
    if (!(el instanceof HTMLElement) && !(el instanceof SVGElement)) return;
    if (el === buttonEl || buttonEl.contains(el) || el.contains(buttonEl)) return;
    if (el.closest("[data-glow-ignore]")) return;

    const rect = el.getBoundingClientRect();
    if (rect.width < 14 || rect.height < 14) return;
    if (rect.width > vw * 0.88 && rect.height > vh * 0.88) return;

    // Closest point on rect to light origin
    const nearestX = Math.max(rect.left, Math.min(originX, rect.right));
    const nearestY = Math.max(rect.top, Math.min(originY, rect.bottom));
    const dist = Math.hypot(nearestX - originX, nearestY - originY);
    if (dist > maxRadius) return;

    const style = window.getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number.parseFloat(style.opacity || "1") < 0.08
    ) {
      return;
    }

    const explicitObstacle = el.hasAttribute("data-glow-obstacle") || Boolean(obstacleSelector);
    const bg = style.backgroundColor;
    const hasBg =
      bg !== "transparent" &&
      bg !== "rgba(0, 0, 0, 0)" &&
      !bg.endsWith(", 0)");
    const hasBorder =
      Number.parseFloat(style.borderTopWidth || "0") > 0 &&
      style.borderTopColor !== "rgba(0, 0, 0, 0)" &&
      style.borderTopStyle !== "none";
    const hasBackdrop =
      style.backdropFilter !== "none" && style.backdropFilter !== "";
    const isSolidSurface = hasBg || hasBorder || hasBackdrop;

    if (!explicitObstacle) {
      const isInteractiveTag =
        el.tagName === "BUTTON" ||
        el.tagName === "A" ||
        el.tagName === "INPUT" ||
        el.tagName === "IMG" ||
        el.tagName === "VIDEO";

      if (!isSolidSurface && !isInteractiveTag) {
        return;
      }
    } else if (!isSolidSurface) {
      // Transparent text container marked as obstacle: extract tight glyph/word boxes instead
      collectTextBoxesFromElement(el);
      seen.add(el);
      return;
    }

    // Skip ancestor boxes if a child or ancestor already covers almost the exact rect
    if (
      Math.abs(rect.left - buttonRect.left) < 2 &&
      Math.abs(rect.top - buttonRect.top) < 2 &&
      Math.abs(rect.width - buttonRect.width) < 4
    ) {
      return;
    }

    seen.add(el);
    const parsedRadius = Number.parseFloat(style.borderTopLeftRadius || "0") || 0;
    results.push({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
      radius: parsedRadius,
      isText: false,
    });
  };

  const collectTextBoxesFromElement = (rootEl: Element) => {
    if (typeof document.createRange !== "function") return;
    const range = document.createRange();

    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current && results.length < 48) {
      const textNode = current as Text;
      const parent = textNode.parentElement;
      current = walker.nextNode();
      if (!parent || buttonEl.contains(parent) || parent.closest("[data-glow-ignore]")) continue;
      const content = textNode.nodeValue ?? "";
      if (!content.trim()) continue;

      const pattern = /\S+/g;
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(content)) !== null && results.length < 48) {
        range.setStart(textNode, match.index);
        range.setEnd(textNode, match.index + match[0].length);
        const r = range.getBoundingClientRect();
        if (r.width < 6 || r.height < 6) continue;

        const trimX = Math.min(4, r.width * 0.08);
        const trimY = r.height * 0.22;
        const left = r.left + trimX;
        const right = r.right - trimX;
        const top = r.top + trimY;
        const bottom = r.bottom - trimY;
        const width = Math.max(4, right - left);
        const height = Math.max(4, bottom - top);
        const nearestX = Math.max(left, Math.min(originX, right));
        const nearestY = Math.max(top, Math.min(originY, bottom));
        if (Math.hypot(nearestX - originX, nearestY - originY) > maxRadius) continue;

        results.push({
          left,
          top,
          right,
          bottom,
          width,
          height,
          radius: 3,
          isText: true,
        });
      }
    }
  };

  if (obstacleSelector) {
    document.querySelectorAll(obstacleSelector).forEach(tryAddElement);
    return results;
  }

  document.querySelectorAll("[data-glow-obstacle]").forEach(tryAddElement);

  // Also scan nearby siblings and cousins within ancestor containers (both solid boxes & standalone text)
  let scope: HTMLElement | null = buttonEl.parentElement;
  let depth = 0;
  while (scope && scope !== document.body && depth < 4) {
    const scopeRect = scope.getBoundingClientRect();
    scope.querySelectorAll("*").forEach((node) => {
      if (results.length >= 48) return;
      tryAddElement(node);
    });
    // Collect standalone nearby text nodes that are not inside an already-captured solid obstacle
    const textWalker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let tNode = textWalker.nextNode();
    while (tNode && results.length < 56) {
      const parent = (tNode as Text).parentElement;
      tNode = textWalker.nextNode();
      if (!parent || seen.has(parent) || buttonEl.contains(parent)) continue;
      if (parent.closest("[data-glow-ignore]")) continue;
      const pRect = parent.getBoundingClientRect();
      const nearX = Math.max(pRect.left, Math.min(originX, pRect.right));
      const nearY = Math.max(pRect.top, Math.min(originY, pRect.bottom));
      if (Math.hypot(nearX - originX, nearY - originY) > maxRadius) continue;
      const insideSolid = results.some(
        (b) =>
          !b.isText &&
          pRect.left >= b.left - 1 &&
          pRect.top >= b.top - 1 &&
          pRect.right <= b.right + 1 &&
          pRect.bottom <= b.bottom + 1,
      );
      if (!insideSolid) {
        seen.add(parent);
        collectTextBoxesFromElement(parent);
      }
    }
    if (scopeRect.width >= Math.min(vw * 0.75, maxRadius * 2.1)) {
      break;
    }
    scope = scope.parentElement;
    depth++;
  }

  // Deduplicate nested elements where parent already represents the solid card
  return results.filter((box, i) => {
    for (let j = 0; j < results.length; j++) {
      if (i === j) continue;
      const other = results[j];
      const strictlyInside =
        box.left >= other.left - 1 &&
        box.top >= other.top - 1 &&
        box.right <= other.right + 1 &&
        box.bottom <= other.bottom + 1 &&
        box.width * box.height < other.width * other.height * 0.96;
      if (strictlyInside) return false;
    }
    return true;
  });
}

function drawObstacleShadowVolume(
  ctx: CanvasRenderingContext2D,
  poly: readonly Vec2[],
  originX: number,
  originY: number,
  extrudeDist: number,
) {
  if (poly.length < 3) return;

  // Compute centroid of obstacle to disambiguate winding and silhouette tangents
  let cx = 0;
  let cy = 0;
  for (const p of poly) {
    cx += p.x;
    cy += p.y;
  }
  cx /= poly.length;
  cy /= poly.length;

  const baseAngle = Math.atan2(cy - originY, cx - originX);
  let minDelta = Number.POSITIVE_INFINITY;
  let maxDelta = Number.NEGATIVE_INFINITY;
  let minIdx = 0;
  let maxIdx = 0;

  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    let delta = Math.atan2(p.y - originY, p.x - originX) - baseAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    if (delta < minDelta) {
      minDelta = delta;
      minIdx = i;
    }
    if (delta > maxDelta) {
      maxDelta = delta;
      maxIdx = i;
    }
  }

  const pMin = poly[minIdx];
  const pMax = poly[maxIdx];

  // Choose the back-facing chain between minIdx and maxIdx (further from origin)
  const chainA: Vec2[] = [];
  for (let idx = minIdx; ; idx = (idx + 1) % poly.length) {
    chainA.push(poly[idx]);
    if (idx === maxIdx || chainA.length > poly.length) break;
  }
  const chainB: Vec2[] = [];
  for (let idx = minIdx; ; idx = (idx - 1 + poly.length) % poly.length) {
    chainB.push(poly[idx]);
    if (idx === maxIdx || chainB.length > poly.length) break;
  }

  const avgDist = (chain: readonly Vec2[]) => {
    let sum = 0;
    for (const pt of chain) {
      sum += Math.hypot(pt.x - originX, pt.y - originY);
    }
    return sum / Math.max(1, chain.length);
  };

  // Use front-facing chain so the shadow starts right behind the lit front silhouette
  const frontChain = avgDist(chainA) <= avgDist(chainB) ? chainA : chainB;

  const dirMinX = pMin.x - originX;
  const dirMinY = pMin.y - originY;
  const lenMin = Math.hypot(dirMinX, dirMinY) || 1;

  const dirMaxX = pMax.x - originX;
  const dirMaxY = pMax.y - originY;
  const lenMax = Math.hypot(dirMaxX, dirMaxY) || 1;

  const farMinX = pMin.x + (dirMinX / lenMin) * extrudeDist;
  const farMinY = pMin.y + (dirMinY / lenMin) * extrudeDist;
  const farMaxX = pMax.x + (dirMaxX / lenMax) * extrudeDist;
  const farMaxY = pMax.y + (dirMaxY / lenMax) * extrudeDist;

  // Mid far point ensures wide-angle obstacles still cover the full arc
  const midAngle = baseAngle + (minDelta + maxDelta) * 0.5;
  const farMidX = originX + Math.cos(midAngle) * (extrudeDist * 1.35);
  const farMidY = originY + Math.sin(midAngle) * (extrudeDist * 1.35);

  ctx.beginPath();
  for (let i = 0; i < frontChain.length; i++) {
    const pt = frontChain[i];
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.lineTo(farMaxX, farMaxY);
  ctx.lineTo(farMidX, farMidY);
  ctx.lineTo(farMinX, farMinY);
  ctx.closePath();
  ctx.fill();
}

export function GlowingButton({
  text = "Hold to Illuminate",
  children,
  buttonColor = "#ffffff",
  textColor = "#000000",
  lightRadius = 460,
  colors = DEFAULT_RGB_COLORS,
  speed = 1,
  castShadows = true,
  obstacleSelector,
  className = "",
  disabled = false,
  type = "button",
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  style,
  ...rest
}: GlowingButtonProps) {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const auraRef = useRef<HTMLSpanElement | null>(null);
  const rimRef = useRef<HTMLSpanElement | null>(null);
  const surfaceLightRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightBufferRef = useRef<HTMLCanvasElement | null>(null);
  const shadowMaskRef = useRef<HTMLCanvasElement | null>(null);

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const rgbStops = useMemo(
    () => (colors.length >= 2 ? colors : DEFAULT_RGB_COLORS).map(parseHexOrRgb),
    [colors],
  );
  const conicGradientStops = useMemo(() => {
    const list = colors.length >= 2 ? colors : DEFAULT_RGB_COLORS;
    return list.join(", ");
  }, [colors]);

  const stateRef = useRef({
    hovered: false,
    pressed: false,
    burstUntil: 0,
    hoverProgress: 0,
    pressProgress: 0,
    angleDeg: 0,
    localX: 0.5,
    localY: 0.5,
    targetLocalX: 0.5,
    targetLocalY: 0.5,
    reducedMotion: false,
    obstacles: [] as ObstacleBox[],
    lastObstacleScan: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    stateRef.current.reducedMotion = mq.matches;
    const onChange = () => {
      stateRef.current.reducedMotion = mq.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const updatePointerLocal = useCallback((clientX: number, clientY: number) => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    stateRef.current.targetLocalX = nx;
    stateRef.current.targetLocalY = ny;
  }, []);

  useEffect(() => {
    if (!mounted) return;

    let rafId = 0;
    let lastTime = performance.now();

    const releaseGlobal = () => {
      stateRef.current.pressed = false;
    };
    window.addEventListener("pointerup", releaseGlobal);
    window.addEventListener("pointercancel", releaseGlobal);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const isBursting = now < s.burstUntil;
      const wantPress = !disabled && (s.pressed || isBursting) ? 1 : 0;
      const wantHover = !disabled && (s.hovered || wantPress > 0) ? 1 : 0;

      const hoverRate = wantHover > s.hoverProgress ? 12 : 7;
      const pressRate = wantPress > s.pressProgress ? 11 : 5.5;

      s.hoverProgress += (wantHover - s.hoverProgress) * (1 - Math.exp(-hoverRate * dt));
      s.pressProgress += (wantPress - s.pressProgress) * (1 - Math.exp(-pressRate * dt));
      if (s.hoverProgress < 0.001) s.hoverProgress = 0;
      if (s.pressProgress < 0.001) s.pressProgress = 0;

      const pointerRate = 18;
      s.localX += (s.targetLocalX - s.localX) * (1 - Math.exp(-pointerRate * dt));
      s.localY += (s.targetLocalY - s.localY) * (1 - Math.exp(-pointerRate * dt));

      const rotSpeed = s.reducedMotion ? 0 : 72 * speed * (1 + s.hoverProgress * 0.45 + s.pressProgress * 0.65);
      s.angleDeg = (s.angleDeg + rotSpeed * dt) % 360;

      const btn = buttonRef.current;
      const aura = auraRef.current;
      const rim = rimRef.current;
      const surfaceLight = surfaceLightRef.current;

      if (btn && aura && rim && surfaceLight) {
        const rect = btn.getBoundingClientRect();
        const px = s.localX * rect.width;
        const py = s.localY * rect.height;

        // 1. Idle dim RGB -> Hover boosted RGB -> Press blazing RGB
        const auraOpacity = disabled
          ? 0.12
          : Math.min(1, 0.34 + s.hoverProgress * 0.46 + s.pressProgress * 0.2);
        const auraBlur = 12 + s.hoverProgress * 10 + s.pressProgress * 16;
        const auraScaleX = 1 + s.hoverProgress * 0.04 + s.pressProgress * 0.1;
        const auraScaleY = 1 + s.hoverProgress * 0.08 + s.pressProgress * 0.18;

        aura.style.opacity = auraOpacity.toFixed(3);
        aura.style.filter = `blur(${auraBlur.toFixed(1)}px)`;
        aura.style.transform = `scale(${auraScaleX.toFixed(3)}, ${auraScaleY.toFixed(3)})`;
        aura.style.background = `conic-gradient(from ${s.angleDeg.toFixed(1)}deg at ${(s.localX * 100).toFixed(1)}% ${(s.localY * 100).toFixed(1)}%, ${conicGradientStops})`;

        // 2. Crisp RGB perimeter rim (dim at idle, bright & cursor-focused on hover/press)
        const rimOpacity = disabled
          ? 0.18
          : Math.min(1, 0.46 + s.hoverProgress * 0.48 + s.pressProgress * 0.06);
        rim.style.opacity = rimOpacity.toFixed(3);
        rim.style.background = `conic-gradient(from ${s.angleDeg.toFixed(1)}deg at ${(s.localX * 100).toFixed(1)}% ${(s.localY * 100).toFixed(1)}%, ${conicGradientStops})`;

        // 3. Solid button surface cursor illumination (spotlight + prismatic sheen + subtle falloff)
        const cursorAngleNorm =
          (Math.atan2(s.localY - 0.5, s.localX - 0.5) / (Math.PI * 2) + 1 - s.angleDeg / 360) % 1;
        const [cr, cg, cb] = sampleSpectrum(rgbStops, cursorAngleNorm);
        const spotRadius = Math.max(rect.width, rect.height) * 0.92;

        surfaceLight.style.opacity = s.hoverProgress.toFixed(3);
        surfaceLight.style.background = [
          `radial-gradient(${(spotRadius * 0.58).toFixed(0)}px circle at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(255,255,255,0.68) 0%, rgba(${cr},${cg},${cb},0.28) 38%, rgba(${cr},${cg},${cb},0) 76%)`,
          `radial-gradient(${(spotRadius * 1.15).toFixed(0)}px circle at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(0,0,0,0) 24%, rgba(0,0,0,0.16) 100%)`,
        ].join(", ");
      }

      // 4. Full-page radial RGB light emission + 2D obstacle shadow casting when pressed/held
      const canvas = canvasRef.current;
      if (canvas && btn) {
        if (s.pressProgress <= 0.002 || lightRadius <= 0) {
          if (canvas.style.opacity !== "0") {
            canvas.style.opacity = "0";
            const clearCtx = canvas.getContext("2d");
            if (clearCtx) clearCtx.clearRect(0, 0, canvas.width, canvas.height);
          }
        } else {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const cw = Math.max(1, Math.round(vw * dpr));
          const ch = Math.max(1, Math.round(vh * dpr));

          if (canvas.width !== cw || canvas.height !== ch) {
            canvas.width = cw;
            canvas.height = ch;
          }
          if (!lightBufferRef.current) {
            lightBufferRef.current = document.createElement("canvas");
          }
          if (!shadowMaskRef.current) {
            shadowMaskRef.current = document.createElement("canvas");
          }

          const lightBuf = lightBufferRef.current;
          const shadowBuf = shadowMaskRef.current;
          if (lightBuf.width !== cw || lightBuf.height !== ch) {
            lightBuf.width = cw;
            lightBuf.height = ch;
          }
          if (shadowBuf.width !== cw || shadowBuf.height !== ch) {
            shadowBuf.width = cw;
            shadowBuf.height = ch;
          }

          const mainCtx = canvas.getContext("2d");
          const lCtx = lightBuf.getContext("2d");
          const sCtx = shadowBuf.getContext("2d");

          if (mainCtx && lCtx && sCtx) {
            const btnRect = btn.getBoundingClientRect();
            // Light origin tracks the pressed cursor point inside the button
            const originX = btnRect.left + btnRect.width * (0.2 + s.localX * 0.6);
            const originY = btnRect.top + btnRect.height * (0.2 + s.localY * 0.6);

            const easedSpread = 1 - Math.pow(1 - s.pressProgress, 2.4);
            const minRadius = Math.hypot(btnRect.width, btnRect.height) * 0.5;
            const activeRadius = minRadius + easedSpread * Math.max(40, lightRadius);

            if (castShadows && now - s.lastObstacleScan > 48) {
              s.obstacles = collectObstacles(
                btn,
                originX,
                originY,
                activeRadius,
                obstacleSelector,
              );
              s.lastObstacleScan = now;
            }

            lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            lCtx.clearRect(0, 0, vw, vh);

            // Render angular RGB sectors with smooth radial falloff
            const angleRad = (s.angleDeg * Math.PI) / 180;
            lCtx.save();
            if (typeof lCtx.createConicGradient === "function") {
              const conic = lCtx.createConicGradient(angleRad, originX, originY);
              const stopList = colors.length >= 2 ? colors : DEFAULT_RGB_COLORS;
              stopList.forEach((col, i) => {
                conic.addColorStop(i / (stopList.length - 1), col);
              });
              lCtx.fillStyle = conic;
              lCtx.beginPath();
              lCtx.arc(originX, originY, activeRadius, 0, Math.PI * 2);
              lCtx.fill();
            } else {
              const [r0, g0, b0] = sampleSpectrum(rgbStops, 0);
              lCtx.fillStyle = `rgb(${r0}, ${g0}, ${b0})`;
              lCtx.beginPath();
              lCtx.arc(originX, originY, activeRadius, 0, Math.PI * 2);
              lCtx.fill();
            }

            // Subtle core lift right around the button (kept gentle so spread is not overly bright)
            lCtx.globalCompositeOperation = "lighter";
            const coreGrad = lCtx.createRadialGradient(
              originX,
              originY,
              minRadius * 0.15,
              originX,
              originY,
              activeRadius * 0.28,
            );
            coreGrad.addColorStop(0, "rgba(255,255,255,0.16)");
            coreGrad.addColorStop(0.5, "rgba(255,255,255,0.05)");
            coreGrad.addColorStop(1, "rgba(255,255,255,0)");
            lCtx.fillStyle = coreGrad;
            lCtx.beginPath();
            lCtx.arc(originX, originY, activeRadius * 0.28, 0, Math.PI * 2);
            lCtx.fill();

            // Mask radial attenuation to `activeRadius` with softer, dimmed intensity
            lCtx.globalCompositeOperation = "destination-in";
            const falloff = lCtx.createRadialGradient(
              originX,
              originY,
              Math.max(4, minRadius * 0.35),
              originX,
              originY,
              activeRadius,
            );
            falloff.addColorStop(0, `rgba(0,0,0,${(0.28 * s.pressProgress).toFixed(3)})`);
            falloff.addColorStop(0.3, `rgba(0,0,0,${(0.17 * s.pressProgress).toFixed(3)})`);
            falloff.addColorStop(0.65, `rgba(0,0,0,${(0.065 * s.pressProgress).toFixed(3)})`);
            falloff.addColorStop(1, "rgba(0,0,0,0)");
            lCtx.fillStyle = falloff;
            lCtx.beginPath();
            lCtx.arc(originX, originY, activeRadius, 0, Math.PI * 2);
            lCtx.fill();
            lCtx.restore();

            // Cast soft-penumbra shadows behind obstacles + rim illumination on facing obstacle edges
            const obstaclePolys =
              castShadows && s.obstacles.length > 0
                ? s.obstacles.map((box) => ({ box, poly: buildRoundedPolygon(box) }))
                : [];

            if (obstaclePolys.length > 0) {
              sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
              sCtx.clearRect(0, 0, vw, vh);
              const extrudeDist = activeRadius * 1.45;

              // Soft penumbra outer pass + solid umbra core pass
              sCtx.save();
              sCtx.filter = "blur(5px)";
              sCtx.fillStyle = "rgba(0,0,0,1)";
              for (const { poly } of obstaclePolys) {
                drawObstacleShadowVolume(sCtx, poly, originX, originY, extrudeDist);
              }
              sCtx.filter = "blur(1.5px)";
              for (const { poly } of obstaclePolys) {
                drawObstacleShadowVolume(sCtx, poly, originX, originY, extrudeDist);
              }
              sCtx.restore();

              // Subtract soft shadow frustums from the light field
              lCtx.save();
              lCtx.setTransform(1, 0, 0, 1, 0, 0);
              lCtx.globalCompositeOperation = "destination-out";
              lCtx.drawImage(shadowBuf, 0, 0);
              lCtx.restore();

              // Keep solid obstacle interiors mostly unwashed while leaving text glyphs naturally lit
              lCtx.save();
              lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
              lCtx.globalCompositeOperation = "destination-out";
              lCtx.fillStyle = "rgba(0,0,0,0.82)";
              for (const { box } of obstaclePolys) {
                if (box.isText) continue;
                traceRoundedRect(lCtx, box.left, box.top, box.width, box.height, box.radius);
                lCtx.fill();
              }
              lCtx.restore();
            }

            // Cut out the button's own solid interior so buttonColor & textColor remain crisp
            lCtx.save();
            lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            lCtx.globalCompositeOperation = "destination-out";
            lCtx.fillStyle = "rgba(0,0,0,1)";
            traceRoundedRect(
              lCtx,
              btnRect.left + 1,
              btnRect.top + 1,
              Math.max(0, btnRect.width - 2),
              Math.max(0, btnRect.height - 2),
              17,
            );
            lCtx.fill();
            lCtx.restore();

            // Composite onto the viewport canvas + draw physical shadows & facing RGB rims
            mainCtx.setTransform(1, 0, 0, 1, 0, 0);
            mainCtx.clearRect(0, 0, cw, ch);

            // Subtle dark shadow cast behind obstacles so shadows also read over non-black surfaces
            if (obstaclePolys.length > 0) {
              mainCtx.save();
              mainCtx.globalAlpha = 0.28 * s.pressProgress;
              mainCtx.drawImage(shadowBuf, 0, 0);
              // Mask dark shadow to activeRadius and outside obstacle interior
              mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
              mainCtx.globalCompositeOperation = "destination-in";
              const shadowRange = mainCtx.createRadialGradient(
                originX,
                originY,
                minRadius * 0.5,
                originX,
                originY,
                activeRadius,
              );
              shadowRange.addColorStop(0, "rgba(0,0,0,0.95)");
              shadowRange.addColorStop(0.75, "rgba(0,0,0,0.55)");
              shadowRange.addColorStop(1, "rgba(0,0,0,0)");
              mainCtx.fillStyle = shadowRange;
              mainCtx.beginPath();
              mainCtx.arc(originX, originY, activeRadius, 0, Math.PI * 2);
              mainCtx.fill();

              mainCtx.globalCompositeOperation = "destination-out";
              mainCtx.fillStyle = "rgba(0,0,0,1)";
              for (const { box } of obstaclePolys) {
                traceRoundedRect(mainCtx, box.left, box.top, box.width, box.height, box.radius);
                mainCtx.fill();
              }
              mainCtx.restore();
            }

            // Draw the occluded RGB light buffer
            mainCtx.save();
            mainCtx.setTransform(1, 0, 0, 1, 0, 0);
            mainCtx.globalCompositeOperation = "lighter";
            mainCtx.drawImage(lightBuf, 0, 0);
            mainCtx.restore();

            // Draw subtle RGB rim highlights on solid obstacle edges facing the button
            if (obstaclePolys.length > 0) {
              mainCtx.save();
              mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
              mainCtx.globalCompositeOperation = "lighter";
              mainCtx.lineCap = "round";
              mainCtx.lineJoin = "round";

              for (const { box, poly } of obstaclePolys) {
                if (box.isText) continue;
                for (let i = 0; i < poly.length; i++) {
                  const a = poly[i];
                  const b = poly[(i + 1) % poly.length];
                  const mx = (a.x + b.x) * 0.5;
                  const my = (a.y + b.y) * 0.5;
                  const dist = Math.hypot(mx - originX, my - originY);
                  if (dist >= activeRadius || dist < 2) continue;

                  // Outward normal for clockwise polygon
                  const ex = b.x - a.x;
                  const ey = b.y - a.y;
                  const eLen = Math.hypot(ex, ey);
                  if (eLen < 0.5) continue;
                  const nx = ey / eLen;
                  const ny = -ex / eLen;

                  const toLightX = (originX - mx) / dist;
                  const toLightY = (originY - my) / dist;
                  const facing = nx * toLightX + ny * toLightY;
                  if (facing <= 0.05) continue;

                  const falloffT = Math.pow(1 - dist / activeRadius, 1.65);
                  const alpha = Math.min(0.42, facing * falloffT * s.pressProgress * 0.55);
                  if (alpha < 0.015) continue;

                  const hueAngle =
                    (Math.atan2(my - originY, mx - originX) - angleRad) / (Math.PI * 2);
                  const [rr, rg, rb] = sampleSpectrum(rgbStops, hueAngle);

                  mainCtx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${alpha.toFixed(3)})`;
                  mainCtx.lineWidth = 1.5;
                  mainCtx.beginPath();
                  mainCtx.moveTo(a.x, a.y);
                  mainCtx.lineTo(b.x, b.y);
                  mainCtx.stroke();
                }
              }
              mainCtx.restore();
            }

            canvas.style.opacity = "1";
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointerup", releaseGlobal);
      window.removeEventListener("pointercancel", releaseGlobal);
    };
  }, [mounted, disabled, speed, conicGradientStops, rgbStops, colors, lightRadius, castShadows, obstacleSelector]);

  const handlePointerEnter = (event: ReactPointerEvent<HTMLButtonElement>) => {
    stateRef.current.hovered = true;
    updatePointerLocal(event.clientX, event.clientY);
    onPointerEnter?.(event);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    updatePointerLocal(event.clientX, event.clientY);
    onPointerMove?.(event);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLButtonElement>) => {
    stateRef.current.hovered = false;
    stateRef.current.targetLocalX = 0.5;
    stateRef.current.targetLocalY = 0.5;
    onPointerLeave?.(event);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!disabled && event.button === 0) {
      updatePointerLocal(event.clientX, event.clientY);
      stateRef.current.pressed = true;
      stateRef.current.burstUntil = performance.now() + 420;
    }
    onPointerDown?.(event);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    stateRef.current.pressed = false;
    onPointerUp?.(event);
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    stateRef.current.pressed = false;
    onPointerCancel?.(event);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!disabled && (event.key === " " || event.key === "Enter")) {
      stateRef.current.targetLocalX = 0.5;
      stateRef.current.targetLocalY = 0.5;
      stateRef.current.pressed = true;
      stateRef.current.burstUntil = performance.now() + 420;
    }
    onKeyDown?.(event);
  };

  const handleKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === " " || event.key === "Enter") {
      stateRef.current.pressed = false;
    }
    onKeyUp?.(event);
  };

  const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
    stateRef.current.pressed = false;
    stateRef.current.hovered = false;
    onBlur?.(event);
  };

  const content = children ?? text;

  return (
    <>
      <span
        ref={wrapperRef}
        className="relative inline-flex w-fit h-fit items-center justify-center isolate select-none"
      >
        {/* Ambient RGB glow (dim at idle, brighter on hover, blazing on press) */}
        <span
          ref={auraRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[3px] rounded-[21px] opacity-35 will-change-transform"
        />

        {/* Crisp RGB border rim */}
        <span
          ref={rimRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[1.5px] rounded-[19.5px] opacity-45"
        />

        <button
          ref={buttonRef}
          type={type}
          disabled={disabled}
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={handleBlur}
          style={{
            backgroundColor: buttonColor,
            color: textColor,
            ...style,
          }}
          className={[
            "relative z-10 inline-flex w-fit h-fit items-center justify-center gap-2.5 overflow-hidden rounded-[18px] px-6 py-3.5 text-sm font-semibold leading-none tracking-[-0.01em] transition-transform duration-150 ease-out active:scale-[0.975] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...rest}
        >
          {/* Cursor-following illumination & prismatic sheen across the solid surface */}
          <span
            ref={surfaceLightRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[18px] opacity-0"
          />

          {/* Subtle tactile top specular edge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[18px] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.12)]"
          />

          <span className="relative z-10 inline-flex items-center justify-center gap-2">
            {content}
          </span>
        </button>
      </span>

      {mounted && typeof document !== "undefined"
        ? createPortal(
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              data-glow-ignore=""
              className="pointer-events-none fixed inset-0 z-[9998] h-full w-full opacity-0 transition-opacity duration-75"
            />,
            document.body,
          )
        : null}
    </>
  );
}
