"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

export type ImageParallaxAspect = "4/3" | "3/4" | "1/1" | "16/10";

export interface ImageParallaxItem {
  /** Stable unique identifier for each image card. */
  id: string;
  /** Image source URL. */
  src: string;
  /** Accessible alternative text. Decorative when empty. */
  alt?: string;
  /** Optional frame aspect ratio. Defaults to a seeded editorial mix of 4/3 and 3/4. */
  aspect?: ImageParallaxAspect;
}

export interface ImageParallaxProps {
  /** Scattered images rising from below the hero on scroll across multiple depth planes. */
  items: readonly ImageParallaxItem[];
  /** Centered foreground content pinned inside the hero viewport. */
  children?: ReactNode;
  /** Flexible stage background color (CSS color or variable). Defaults to "#ffffff". */
  backgroundColor?: string;
  /** Scroll corridor height in viewport multiples (min 1.6). Auto-scales with item count when omitted (min 3.2). */
  scrollLength?: number;
  /** Minimum base upward parallax travel in pixels across the scroll corridor. Defaults to 1400. */
  parallaxDistance?: number;
  /** Inner photo window-parallax amplitude as a percentage of card height. Defaults to 14. */
  innerParallax?: number;
  /** Maximum cursor mirror-parallax offset in pixels for the nearest layer. Defaults to 34. */
  cursorStrength?: number;
  /** Maximum inward 3D Y-axis perspective tilt in degrees. Defaults to 14. */
  tilt?: number;
  /** Render images in grayscale and restore color on hover. Defaults to false. */
  monochrome?: boolean;
  /** Deterministic layout seed so SSR and client positions match. Defaults to 11. */
  seed?: number;
  /** Additional classes for the outer scroll section (e.g. text color overrides). */
  className?: string;
  /** Accessible label for the hero section. Defaults to "Image parallax hero". */
  ariaLabel?: string;
}

interface ComputedSlot {
  item: ImageParallaxItem;
  xPercent: number;
  /** Initial offset below the bottom edge of the stage (ratio of stageHeight, >= 0.06). */
  offsetBelowRatio: number;
  travelScale: number;
  depth: number;
  widthPercent: number;
  maxWidthPx: number;
  rotateY: number;
  aspectClass: string;
  zIndex: number;
}

const ASPECT_CLASS_MAP: Record<ImageParallaxAspect, string> = {
  "4/3": "aspect-[4/3]",
  "3/4": "aspect-[3/4]",
  "1/1": "aspect-square",
  "16/10": "aspect-[16/10]",
};

/** Mulberry32 deterministic PRNG so server and client scatter identically. */
function createSeededRandom(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function findScrollableAncestor(element: HTMLElement | null): HTMLElement | null {
  let current = element?.parentElement ?? null;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      current.scrollHeight > current.clientHeight + 2
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function ParallaxCard({
  slot,
  index,
  stageHeight,
  parallaxDistance,
  innerParallax,
  cursorStrength,
  monochrome,
  reduced,
  smoothScroll,
  springCursorX,
  springCursorY,
}: {
  slot: ComputedSlot;
  index: number;
  stageHeight: number;
  parallaxDistance: number;
  innerParallax: number;
  cursorStrength: number;
  monochrome: boolean;
  reduced: boolean;
  smoothScroll: MotionValue<number>;
  springCursorX: MotionValue<number>;
  springCursorY: MotionValue<number>;
}) {
  // Anchored to `top-full` (bottom of stage): positive y sits below the screen at scroll=0,
  // negative y rises across the stage as the user scrolls.
  const startOffsetPx = slot.offsetBelowRatio * stageHeight;
  const maxTravelPx = parallaxDistance * slot.travelScale;

  // Under reduced motion, place cards in a calm static scatter instead of hiding them below fold
  const reducedStaticY = -(0.18 + ((index * 0.23) % 0.68)) * stageHeight;

  const y = useTransform(smoothScroll, (progress) =>
    reduced ? reducedStaticY : startOffsetPx - progress * maxTravelPx,
  );
  const cx = useTransform(springCursorX, (val) =>
    reduced ? 0 : -val * cursorStrength * slot.depth,
  );
  const cy = useTransform(springCursorY, (val) =>
    reduced ? 0 : -val * cursorStrength * 0.7 * slot.depth,
  );

  const totalY = useTransform([y, cy], ([yv, cyv]) => (yv as number) + (cyv as number));
  const cardTransform = useMotionTemplate`translate3d(${cx}px, ${totalY}px, 0)`;

  // Inner window-parallax driven by THIS card's own real-time position across the stage + cursor
  const clampedAmp = Math.max(0, Math.min(22, innerParallax));
  const maxShiftY = clampedAmp + 2.5;
  const maxShiftX = Math.min(9, clampedAmp * 0.55);
  // Scale guarantees zero edge gap inside the overflow-hidden aperture at peak X/Y shift
  const imageScale = reduced ? 1 : 1 + (Math.max(maxShiftY, maxShiftX) * 2 + 4) / 100;

  const innerYPercent = useTransform(totalY, (currentY) => {
    if (reduced || clampedAmp <= 0) return 0;
    // currentY = 0 when entering bottom edge, -stageHeight * 1.22 when exiting top edge
    const span = Math.max(1, stageHeight * 1.22);
    const localProgress = clamp(-currentY / span, -0.12, 1.12);
    // Maps [0 -> 1] to [-clampedAmp% -> +clampedAmp%] so the photo glides with depth inside its frame
    const baseShift = (localProgress * 2 - 1) * clampedAmp;
    return clamp(baseShift, -maxShiftY, maxShiftY);
  });

  const innerXPercent = useTransform(springCursorX, (val) => {
    if (reduced || clampedAmp <= 0) return 0;
    return clamp(-val * maxShiftX * slot.depth, -maxShiftX, maxShiftX);
  });

  const innerTransform = useMotionTemplate`translate3d(${innerXPercent}%, ${innerYPercent}%, 0) scale(${imageScale})`;
  const grayscaleClass = monochrome ? "grayscale group-hover:grayscale-0" : "";

  return (
    <motion.figure
      className="group pointer-events-auto absolute top-full m-0 will-change-transform"
      style={{
        left: `${slot.xPercent}%`,
        width: `clamp(116px, ${slot.widthPercent}vw, ${slot.maxWidthPx}px)`,
        zIndex: slot.zIndex,
        transform: cardTransform,
      }}
    >
      <div
        className="[transform-style:preserve-3d]"
        style={{
          transform: `perspective(1100px) translateX(-50%) rotateY(${slot.rotateY.toFixed(2)}deg)`,
        }}
      >
        <div
          className={`relative w-full overflow-hidden rounded-[14px] shadow-[0_22px_50px_-18px_rgba(15,23,42,0.22)] ring-1 ring-black/[0.06] transition-[transform,box-shadow] duration-500 ease-out group-hover:scale-[1.03] group-hover:shadow-[0_28px_60px_-18px_rgba(15,23,42,0.3)] ${slot.aspectClass}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- framework-agnostic registry component */}
          <motion.img
            src={slot.item.src}
            alt={slot.item.alt ?? ""}
            loading="eager"
            decoding="async"
            draggable={false}
            style={{ transform: innerTransform }}
            className={`block h-full w-full object-cover transition-[filter] duration-500 ease-out will-change-transform ${grayscaleClass}`}
          />
        </div>
      </div>
    </motion.figure>
  );
}

export function ImageParallax({
  items,
  children,
  backgroundColor = "#ffffff",
  scrollLength,
  parallaxDistance = 1400,
  innerParallax = 14,
  cursorStrength = 34,
  tilt = 14,
  monochrome = false,
  seed = 11,
  className = "",
  ariaLabel = "Image parallax hero",
}: ImageParallaxProps) {
  const reduced = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageHeight, setStageHeight] = useState(820);
  const [containerViewportHeight, setContainerViewportHeight] = useState<number | null>(null);

  const rowCount = Math.max(1, Math.ceil(items.length / 3));
  const autoScrollLength = Math.max(3.2, Number((1.4 + rowCount * 0.72).toFixed(2)));
  const clampedLength = Math.max(1.6, scrollLength ?? autoScrollLength);

  // Scroll progress [0..1] smoothed via spring so mouse-wheel increments glide cleanly
  const rawScroll = useMotionValue(0);
  const smoothScroll = useSpring(rawScroll, {
    stiffness: 110,
    damping: 26,
    mass: 0.32,
  });

  // Mirror cursor parallax matching VideoDrift feel
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const springCursorX = useSpring(cursorX, { stiffness: 55, damping: 16 });
  const springCursorY = useSpring(cursorY, { stiffness: 55, damping: 16 });

  const { slots, maxOffsetRatio } = useMemo(() => {
    const rand = createSeededRandom(seed);
    const total = items.length;
    if (total === 0) return { slots: [] as ComputedSlot[], maxOffsetRatio: 0.5 };

    const cols = 3;
    const rowStep = 0.44;

    // Column horizontal bands keep flanks airy and avoid card collisions
    const colBands: ReadonlyArray<readonly [number, number]> = [
      [11, 28],
      [38, 62],
      [72, 89],
    ];

    let highestOffset = 0.2;

    const computed = items.map((item, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);

      const [minX, maxX] = colBands[col];
      const xPercent = minX + rand() * (maxX - minX);

      // Every item starts strictly below the bottom edge (offsetBelowRatio >= 0.06)
      // so the hero stage is completely empty at scroll=0 and reveals only upon scrolling.
      const staggerWithinRow = ((col * 2 + row) % 3) * 0.09 + rand() * 0.1;
      const offsetBelowRatio = Math.max(0.06, 0.06 + row * rowStep + staggerWithinRow);
      if (offsetBelowRatio > highestOffset) {
        highestOffset = offsetBelowRatio;
      }

      // Alternating depth rhythm (near / mid / far) so cards separate naturally as they rise
      const depthTier = (row + col * 2) % 3;
      const depth =
        depthTier === 2
          ? 0.96 + rand() * 0.24 // Near (fastest)
          : depthTier === 1
            ? 0.74 + rand() * 0.16 // Mid
            : 0.56 + rand() * 0.12; // Far (slowest)

      const widthPercent =
        depthTier === 2
          ? 18 + rand() * 5
          : depthTier === 1
            ? 13.5 + rand() * 3.5
            : 10 + rand() * 2.8;

      const maxWidthPx =
        depthTier === 2 ? 320 : depthTier === 1 ? 240 : 180;

      const zIndex = depthTier === 2 ? 3 : depthTier === 1 ? 2 : 1;
      const rotateY = ((50 - xPercent) / 50) * tilt;
      const resolvedAspect: ImageParallaxAspect =
        item.aspect ?? (rand() > 0.42 ? "4/3" : "3/4");

      return {
        item,
        xPercent,
        offsetBelowRatio,
        travelScale: depth,
        depth,
        widthPercent,
        maxWidthPx,
        rotateY,
        aspectClass: ASPECT_CLASS_MAP[resolvedAspect],
        zIndex,
      };
    });

    return { slots: computed, maxOffsetRatio: highestOffset };
  }, [items, seed, tilt]);

  // Ensure even the slowest far-plane card in the final row ascends well into/across the stage by scroll=1
  const effectiveParallaxDistance = Math.max(
    parallaxDistance,
    ((maxOffsetRatio + 0.92) / 0.56) * stageHeight,
  );

  const measureScroll = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;

    const scrollParent = findScrollableAncestor(section);
    const sectionRect = section.getBoundingClientRect();

    let viewportH: number;
    let offsetTop: number;

    if (scrollParent) {
      const parentRect = scrollParent.getBoundingClientRect();
      viewportH = scrollParent.clientHeight;
      offsetTop = sectionRect.top - parentRect.top;
      setContainerViewportHeight((prev) => (prev === viewportH ? prev : viewportH));
    } else {
      viewportH = window.innerHeight;
      offsetTop = sectionRect.top;
      setContainerViewportHeight((prev) => (prev === null ? prev : null));
    }

    const currentStageH = stageRef.current?.clientHeight || viewportH;
    if (currentStageH > 0) {
      setStageHeight((prev) => (Math.abs(prev - currentStageH) > 2 ? currentStageH : prev));
    }

    const corridor = sectionRect.height - viewportH;
    const progress =
      corridor > 4
        ? clamp(-offsetTop / corridor, 0, 1)
        : clamp((viewportH - offsetTop) / Math.max(1, viewportH + sectionRect.height), 0, 1);

    rawScroll.set(progress);
  }, [rawScroll]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const scrollParent = findScrollableAncestor(section);
    measureScroll();
    const rafId = requestAnimationFrame(measureScroll);

    const target: HTMLElement | Window = scrollParent ?? window;
    target.addEventListener("scroll", measureScroll, { passive: true });
    window.addEventListener("resize", measureScroll, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(measureScroll);
      resizeObserver.observe(section);
      if (scrollParent) resizeObserver.observe(scrollParent);
    }

    return () => {
      cancelAnimationFrame(rafId);
      target.removeEventListener("scroll", measureScroll);
      window.removeEventListener("resize", measureScroll);
      resizeObserver?.disconnect();
    };
  }, [measureScroll, clampedLength]);

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (reduced || cursorStrength <= 0) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    cursorX.set(clamp(nx, -1, 1));
    cursorY.set(clamp(ny, -1, 1));
  }

  function handlePointerLeave() {
    cursorX.set(0);
    cursorY.set(0);
  }

  const sectionHeightStyle = containerViewportHeight
    ? `${Math.round(containerViewportHeight * clampedLength)}px`
    : `${clampedLength * 100}dvh`;

  const stageHeightStyle = containerViewportHeight
    ? `${containerViewportHeight}px`
    : "100dvh";

  return (
    <section
      ref={sectionRef}
      aria-label={ariaLabel}
      className={`relative w-full select-none text-zinc-950 ${className}`}
      style={{
        height: sectionHeightStyle,
        backgroundColor,
      }}
    >
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="sticky top-0 min-h-[540px] w-full overflow-hidden"
        style={{
          height: stageHeightStyle,
          backgroundColor,
        }}
      >
        {/* Multi-depth scattered image field — starts below bottom edge (empty hero at scroll=0) */}
        <div className="pointer-events-none absolute inset-0">
          {slots.map((slot, index) => (
            <ParallaxCard
              key={slot.item.id}
              slot={slot}
              index={index}
              stageHeight={stageHeight}
              parallaxDistance={effectiveParallaxDistance}
              innerParallax={innerParallax}
              cursorStrength={cursorStrength}
              monochrome={monochrome}
              reduced={reduced}
              smoothScroll={smoothScroll}
              springCursorX={springCursorX}
              springCursorY={springCursorY}
            />
          ))}
        </div>

        {/* Centered foreground children with subtle radial backdrop feather */}
        {children ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
            <div
              data-panel
              className="pointer-events-auto relative w-full max-w-[min(90%,560px)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-32 backdrop-blur-[20px] [-webkit-mask-image:radial-gradient(closest-side,black_38%,transparent_90%)] [mask-image:radial-gradient(closest-side,black_38%,transparent_90%)]"
              />
              <motion.div
                className="relative px-6 py-8 text-center sm:px-10"
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              >
                {children}
              </motion.div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
