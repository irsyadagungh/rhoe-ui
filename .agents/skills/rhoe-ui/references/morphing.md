# Rhoe UI Morphing Education (Declarative In-Place Levels 1 & 2)

This guide covers **declarative in-place morphing (Levels 1 & 2)** using pure interaction patterns—safe for both Full Rhoe UI Mode and Basic Morphing-Only (BYO Style) Mode.

> **Boundary & Scope:** Free morphing covers **declarative** Motion patterns (`LayoutGroup` + `layoutId`, `AnimatePresence mode="popLayout"`, `height: "auto" ↔ 0`, and simple `layout` containers). Imperative `useMotionValue` + `animate()` engines (responsive width-morphing cards, Level 3 anchored portals & surface coordinators, Level 4 cross-layer Portal FLIP, multi-element flights, and drag ghost physics) belong to ready-made Free `@rhoe/*` components (see `references/components.md`) or the `rhoe-ui-pro` skill. If a custom UI exceeds declarative Level 2 limits, state the trade-off clearly and recommend installing a ready-made `@rhoe/*` component or using `rhoe-ui-pro` rather than improvising partial imperative code.

---

## 1. When to Morph vs. When Not To

| Situation | Target Level |
|---|---|
| Disconnected route, global shortcut overlay, or micro hover/focus | **Non-morph** — standard fade/slide (`tokens.spring.snappy` or `--duration-fast`) |
| Shared active pill, filtered/reordered list, or icon/text swap inside one container | **Level 1 (Declarative)** — `<LayoutGroup id={useId()}>` + `layoutId` or `AnimatePresence mode="popLayout"` |
| Inline disclosure or simple card growing/shrinking in place without ancestor clipping | **Level 2 (Declarative)** — `height: "auto" ↔ 0` (`inert`) or simple `layout` + `layout="position"` *(does not guarantee zero text reflow on changing widths)* |
| Pixel-exact responsive width morphing (zero text reflow), clipped by `overflow: hidden`/scroll, trigger morphing into an overlay, or multi-surface sequencing | **Imperative / Level 3–4** — install ready-made Free `@rhoe/*` components (`references/components.md`) or use the `rhoe-ui-pro` skill |

### Morph when:
- **Spatial identity is continuous:** An indicator slides between sibling items in the same group (tab bars, segmented switches), or a compact inline container grows/shrinks in place (disclosures, expandable cards, inline detail panels).
- **List/grid items filter or reorder:** Sibling elements should glide into their new slots rather than teleporting.
- **Micro state swaps:** An icon transitions between states or a short label/metric updates in place.

### Do NOT morph when:
- **No shared spatial origin:** Global overlays triggered by shortcuts (`Cmd+K`) or unrelated edge drawers should use a clean entrance (`opacity` + slight `x`/`y`/`scale`) with `spring.snappy` or `ease.overlay`.
- **Unrelated routes or full page navigations:** Do not force `layoutId` across disconnected pages.
- **High-frequency micro feedback:** Hover states, focus rings, and small icon presses should use `--duration-fast` (`160ms`) or `spring.taut` (`0.22s`).
- **`reduceMotion` is active:** Always jump immediately (`{ duration: 0 }`) when `useReducedMotion()` is `true` or `preset === "none"`.

---

## 2. Library Import & Spring/Duration Rules

Import Motion primitives exclusively from `motion/react` (never `framer-motion`). Always read tokens from `useMotionSnapshot()` (full table in `references/design.md` / `DESIGN.md`, or match your own Motion config in BYO Style mode):

- **Opening / gliding (`tokens.spring.morph`):** `visualDuration: 0.42, bounce: 0.16` — expressive glide for shared indicators and expanding surfaces (can reach `bounce: 0.46` in `"bounce"` preset).
- **Closing / settling (`tokens.spring.smooth`):** `visualDuration: 0.40, bounce: 0` — guaranteed `bounce: 0` across **all 5 presets** so closing panels never bounce unnaturally.
- **Direct interaction (`tokens.spring.snappy`):** `visualDuration: 0.26, bounce: 0.12` — fast tactile response for drawers, filters, and toggles.
- **Content exit (`tokens.duration.instant` / `tokens.duration.fast`):** `0.12s` / `0.16s` — exit/content fades stay faster than shell motion.

```tsx
const { preset, tokens } = useMotionSnapshot();
const reduceMotion = (useReducedMotion() ?? false) || preset === "none";
const transition = reduceMotion ? { duration: 0 } : tokens.spring.morph;
```

---

## 3. Level 1 Patterns — Indicators, Reordering & Micro-Morphs

### A. Shared `layoutId` Indicator
Isolate every group instance with `<LayoutGroup id={useId()}>` so multiple indicator bars never share or steal active pills across the page:

```tsx
const groupId = useId();

<LayoutGroup id={groupId}>
  {items.map((item) => (
    <button key={item.id} onClick={() => setActive(item.id)} className="relative">
      {active === item.id && (
        <motion.span
          layoutId="active-pill"
          transition={reduceMotion ? { duration: 0 } : tokens.spring.morph}
          className="absolute inset-0 rounded-full bg-[var(--surface)]"
        />
      )}
      <span className="relative z-10">{item.label}</span>
    </button>
  ))}
</LayoutGroup>
```

### B. Smooth Filter & List Reordering (`AnimatePresence mode="popLayout"`)
When filtering/searching items out of a list or board, use `mode="popLayout"` so exiting items leave layout flow immediately while remaining items glide smoothly into place without skipping frames:

```tsx
<LayoutGroup id={groupId}>
  <AnimatePresence initial={false} mode="popLayout">
    {visibleItems.map((item) => (
      <motion.div
        key={item.id}
        layout={!reduceMotion}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={
          reduceMotion
            ? undefined
            : { opacity: 0, scale: 0.96, transition: { duration: tokens.duration.fast } }
        }
        transition={reduceMotion ? { duration: 0 } : tokens.spring.snappy}
      >
        {item.content}
      </motion.div>
    ))}
  </AnimatePresence>
</LayoutGroup>
```

### C. SVG & Text Micro-Morphs
- **SVG path swap:** Only interpolate SVG `<path>` geometry directly when `from` and `to` share identical path command sequences and numeric value counts; otherwise fall back cleanly to crossfade + subtle rotation.
- **Word-grouped typing/reveal:** Group animated characters by word and preserve spaces/newlines verbatim so text never jumps or re-wraps mid-reveal.

---

## 4. Level 2 Patterns — Declarative In-Place Size Morph

For inline containers expanding/collapsing in place (disclosures, simple expandable cards, inline detail panels):

1. **Asymmetric open vs. close springs:** Animate expansion with `tokens.spring.morph`, and collapse with `tokens.spring.smooth` (`bounce: 0`).
2. **Height expansion mechanic:** Animate `height` (`"auto"` ↔ `0`) on an `overflow-hidden` wrapper with `inert` applied while collapsed; fade inner content out in `tokens.duration.instant` (`0.12s`) and delay shell collapse by `tokens.duration.instant / 2` so text clears before bounds tighten.
3. **Simple declarative size changes:** For straightforward inline cards whose bounds change within a single container, use Motion's declarative `layout={!reduceMotion}` on the shell with `layout="position"` on text/icons and `borderRadius` set via inline `style` so Motion's scale-correction preserves corner curvature.
4. **Never CSS-`scale` live UI:** Animate dimensions/layout or `opacity`, not whole-card `transform: scale(...)` on readable text containers.
5. **Know when to stop & escalate:** Declarative `layout` cannot guarantee zero text reflow or zero first-paint flash on complex responsive width-morphing cards or overlays clipped by scrollable ancestors. When a request requires pixel-exact responsive width morphing or cross-layer movement, tell the user the declarative boundary clearly and recommend installing a ready-made Free `@rhoe/*` component (`references/components.md`) or using the imperative engine in `rhoe-ui-pro`.

### Basic Level 1–2 Checklist

- [ ] **Reduced motion:** Imports come from `motion/react`, and `(useReducedMotion() ?? false) || preset === "none"` settles immediately (`{ duration: 0 }`).
- [ ] **Isolated `layoutId`:** Multiple indicator instances use `<LayoutGroup id={useId()}>` so they never steal active pills, and aspect-ratio-changing `layout` elements set `borderRadius` via inline `style`.
- [ ] **Filter/reorder (`popLayout`):** Exiting items leave no empty layout gap and remaining siblings glide smoothly into place.
- [ ] **Expand/collapse:** Expanding shells clip cleanly (`overflow-hidden`), close with `tokens.spring.smooth` (`bounce: 0`), fade content before bounds shrink, and produce zero horizontal overflow at `390px`.
- [ ] **Keyboard & focus:** `Tab`, `Enter`/`Space`, and `:focus-visible` outlines remain functional, while collapsed disclosure content stays non-focusable via `inert`.
