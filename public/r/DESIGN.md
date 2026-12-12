# Rhoe UI Design System

> Tactile, neutral-first React UI system with concentric geometry, elevation-driven surface hierarchy, semantic status tokens, and calibrated spring motion.

This document is the canonical visual and structural specification for Rhoe UI, derived from `registry/components/foundation.css` and `registry/components/lib/motion-tokens.ts`.

---

## 1. Visual Philosophy

1. **Neutral-first surfaces, intentional color:** Canvas, panels, and controls remain calm and low-saturation (`tinted`, `white`, or `bone` in light; `tinted`, `modern`, or `black` in dark). Brand accent (`--focus` / `--_accent-*`) highlights keyboard focus and active intent; semantic status colors (`--info`, `--success`, `--warning`, `--danger`) are reserved for real outcomes.
2. **Surface separation over heavy borders:** Distinguish containers by stepping through `--canvas` → `--surface` → `--surface-muted` with hairline `--border` and layered shadows (`--shadow-control`, `--shadow-resting`, `--shadow-floating`), rather than thick borders or noisy gradients.
3. **Concentric geometry:** Nested rounded corners share the same center point (`innerRadius = outerRadius - padding`, or `outerRadius = innerRadius + padding`).
4. **Motion with cause:** Motion explains spatial state changes using spring tokens (`spring.morph`, `spring.snappy`, `spring.smooth`) and always yields cleanly to `prefers-reduced-motion` or `data-motion="none"`.

---

## 2. Surface & Color Tokens

All Rhoe UI components read semantic CSS variables exposed by `foundation.css`. Override via `--rhoe-*` variables or built-in `<html>` attributes rather than hardcoding hex values.

### Core Surfaces & Actions (Default Light `tinted` / `army` & Default Dark `tinted` / `army`)

| Token | Override Var | Light Default | Dark Default | Role |
|---|---|---|---|---|
| `--canvas` | `--rhoe-canvas` | `#fafbf9` | `#121412` | Page background and recessed inner wells |
| `--surface` | `--rhoe-surface` | `#eff2ee` | `#1a1d1a` | Primary cards, panels, columns, and controls |
| `--surface-muted` | `--rhoe-surface-muted` | `#dfe4de` | `#272b27` | Subtle controls, badges, and secondary slots |
| `--surface-elevated` | `--rhoe-surface-elevated` | `#ffffff` | `var(--_surface)` (`#1a1d1a`) | Floating overlays, modals, dialogs, drawers, popovers, and menus (maps to shadcn `--popover`) |
| `--text` | `--rhoe-text` | `#191b19` | `#f1f3f0` | Primary text and high-emphasis icons |
| `--text-secondary` | `--rhoe-text-secondary` | `#59605b` | `#afb5b0` | Supporting copy, metadata, muted labels |
| `--border` | `--rhoe-border` | `#d4dad3` | `#373b37` | Hairline dividers and bordered control outlines |
| `--primary` | `--rhoe-primary` | `#252725` | `#ecefeb` | Primary action fill (monochrome by default) |
| `--primary-hover` | `--rhoe-primary-hover` | `#343734` | `#ffffff` | Primary action hover fill |
| `--primary-foreground` | `--rhoe-primary-foreground` | `#f8faf8` | `#1b1d1b` | Content placed on `--primary` |
| `--focus` | `--rhoe-focus` | `#3f6652` | `#93b7a2` | Keyboard `:focus-visible` outline ring |
| `--backdrop` | `--rhoe-backdrop` | `rgb(12 18 14 / 45%)` | `rgb(0 0 0 / 56%)` | Modal and overlay backdrop tint |

### Semantic Status Tokens

| Status | Strong Fill (`--<tone>`) | Strong FG (`--<tone>-foreground`) | Subtle Surface (`--<tone>-surface`) | Subtle FG (`--<tone>-surface-foreground`) |
|---|---|---|---|---|
| `info` (Light / Dark) | `#1d5fa7` / `#7bb3f0` | `#ffffff` / `#091d33` | `#e8f2fc` / `#16293d` | `#164b85` / `#9ec8f5` |
| `success` (Light / Dark) | `#18794e` / `#62c98f` | `#ffffff` / `#092416` | `#e7f6ec` / `#173526` | `#17653f` / `#8ee0ae` |
| `warning` (Light / Dark) | `#946200` / `#e9ad45` | `#ffffff` / `#291900` | `#fff3d6` / `#3b2b12` | `#6b4600` / `#f2c66f` |
| `danger` (Light / Dark) | `#b42318` / `#ff716b` | `#ffffff` / `#260503` | `#fce8e6` / `#3d1d1c` | `#8f1d14` / `#ffaaa5` |

### Built-in Theme Attributes (`<html>`)

| Attribute | Values | Default | Effect |
|---|---|---|---|
| `data-theme` / `.dark` | `"light"` \| `"dark"` | System `prefers-color-scheme` | Explicit light/dark mode override |
| `data-palette` | `"army"` \| `"sky"` \| `"terracotta"` \| `"rosewood"` | `"army"` | Focus accent, tinted surface cast, optional primary fill |
| `data-light-surface` | `"tinted"` \| `"white"` \| `"bone"` | `"tinted"` | Light mode surface warmth and contrast |
| `data-dark-surface` | `"tinted"` \| `"modern"` \| `"black"` | `"tinted"` | Dark mode surface warmth and OLED/high-contrast treatment |
| `data-accent-primary` | `"true"` | unset (monochrome) | Uses active palette accent for `--primary` fills |
| `data-motion` | `"spring"` \| `"bounce"` \| `"snappy"` \| `"smooth"` \| `"none"` | `"spring"` | Global motion preset |

---

## 3. Shape, Radii & Elevation

### Concentric Radius Scale (`--radius-surface: 18px` base)

| Token | Formula | Default (`18px` base) | Use Case |
|---|---|---|---|
| `--radius-overlay` | `calc(var(--radius-surface) * 1.55)` | `~27.9px` | Large modals and spatial overlay shells |
| `--radius-shell` | `calc(var(--radius-surface) * 1.35)` | `~24.3px` | Outer workspace frames and large cards |
| `--radius-control` | `var(--radius-surface)` | `18px` | Standard inputs, selects, buttons, cards |
| `--radius-panel` | `calc(var(--radius-surface) * 0.78)` | `~14px` | Inner panels, popovers, column headers |
| `--radius-item` | `calc(var(--radius-surface) * 0.67)` | `~12px` | List rows, menu items, nested buttons |
| `--radius-compact` | `calc(var(--radius-surface) * 0.56)` | `~10px` | Compact chips, small icon buttons |
| `--radius-subtle` | `calc(var(--radius-surface) * 0.36)` | `~6.5px` | Checkboxes, tags, kbd badges |

**Concentric Nesting Rule:**
Always relate nested containers mathematically:

```text
innerRadius = outerRadius - padding
outerRadius = innerRadius + padding
```

Example: a board outer shell `rounded-[calc(var(--radius-control)+14px)]` with `p-1` (`4px` padding) wraps an inner canvas of `rounded-[calc(var(--radius-control)+10px)]`.

### Shadow & Elevation Hierarchy

| Token | Role |
|---|---|
| `--shadow-control` | Interactive controls, cards sitting inside a column (`Kanban` cards, buttons) |
| `--shadow-resting` | Static elevated cards, boards, workspace shells |
| `--shadow-floating` | Popovers, dropdowns, floating drawers, active drag ghosts, modals |

---

## 4. Typography & Control Variants

### Font Weights & Scaling

| Token | Default | Usage |
|---|---|---|
| `--font-weight-regular` | `inherit` | Body copy, descriptions |
| `--font-weight-medium` | `500` | Field labels, secondary badges, table headers |
| `--font-weight-semibold` | `600` | Card titles, button labels, section headers |
| `--font-weight-bold` | `650` | Display titles, hero numerals |
| `--font-scale` | `1` | Proportional scale multiplier for dense/relaxed UIs |

### Control Variants

- **`filled`:** Default elevated/muted control surface (`--surface` / `--surface-muted`), best on `--canvas` backgrounds.
- **`bordered`:** Transparent/subtle fill with `1px` `--border`, best when nesting inside `--surface` or matching existing Tailwind/shadcn forms.
- **`ghost`:** Borderless on rest and pointer click, subtle hover tint, **retains `:focus-visible` ring** for keyboard navigation. Use for inline-editable titles, board headers, and property inspector rows.
- **`text`:** Borderless button for secondary/icon actions inside headers and toolbars.

---

## 5. Motion & Physics System

Import Motion primitives from `motion/react` (never `framer-motion`). Import `useMotionSnapshot()` from `@/components/rhoe/lib/motion-tokens` (or `@/registry/components/lib/motion-tokens` internally). Never hardcode magic spring or bezier numbers.

`useMotionSnapshot()` returns `{ preset, tokens }`, where `preset` is `"spring" | "bounce" | "snappy" | "smooth" | "none"` (default `"spring"`). All JS durations and staggers are in **seconds**, JS easings are **4-number cubic-bezier tuples** `[x1, y1, x2, y2]`, and JS blurs are numeric **pixels**.

### Spring Tokens (Default `"spring"` Preset)

| Token | Spec (`type: "spring"`) | Intended Use |
|---|---|---|
| `tokens.spring.taut` | `visualDuration: 0.22, bounce: 0.08` | Micro press feedback, compact toggles |
| `tokens.spring.snappy` | `visualDuration: 0.26, bounce: 0.12` | Direct manipulation, drag landing, floating drawers, filter/tab shifts |
| `tokens.spring.smooth` | `visualDuration: 0.40, bounce: 0` | Calm settles, closing surfaces, non-overshooting layout moves |
| `tokens.spring.morph` | `visualDuration: 0.42, bounce: 0.16` | Shared-element indicator glides and surface expansions |
| `tokens.spring.gentle` | `visualDuration: 0.50, bounce: 0.05` | Large editorial reveals |
| `tokens.spring.bouncy` | `visualDuration: 0.38, bounce: 0.28` | Expressive badges and playful confirmations |
| `tokens.spring.settle` | `stiffness: 420, damping: 38` | Gesture release settling |

### JS Duration, Easing, Bounce, Stagger & Blur Tokens (Default `"spring"` Preset)

| Group | Tokens & Exact Values |
|---|---|
| `tokens.duration` *(s)* | `instant: 0.12`, `fast: 0.16`, `standard: 0.24`, `considered: 0.48`, `reveal: 0.6`, `expand: 0.72`, `lineReveal: 0.86` |
| `tokens.ease` *(tuple)* | `enter: [0.16, 1, 0.3, 1]`, `standard: [0.22, 1, 0.36, 1]`, `overlay: [0.32, 0.72, 0, 1]`, `emphasized: [0.2, 0, 0, 1]`, `bounce: [0.34, 1.56, 0.64, 1]` |
| `tokens.bounce` | `none: 0`, `subtle: 0.06`, `crisp: 0.12`, `expressive: 0.2`, `playful: 0.32` |
| `tokens.stagger` *(s)* | `item: 0.035`, `character: 0.025`, `word: 0.075`, `line: 0.08` |
| `tokens.blur` *(px)* | `subtle: 2`, `soft: 3`, `medium: 4`, `reveal: 6` |

### CSS Duration & Easing Tokens

- **Durations:** `--duration-instant` (`120ms`), `--duration-fast` (`160ms`), `--duration-standard` (`240ms`), `--duration-considered` (`480ms`), `--duration-reveal` (`600ms`), `--duration-expand` (`720ms`).
- **Easings:** `--ease-enter` (`cubic-bezier(0.16, 1, 0.3, 1)`), `--ease-standard` (`cubic-bezier(0.22, 1, 0.36, 1)`), `--ease-overlay` (`cubic-bezier(0.32, 0.72, 0, 1)`), `--ease-emphasized` (`cubic-bezier(0.2, 0, 0, 1)`), `--ease-bounce` (`cubic-bezier(0.34, 1.56, 0.64, 1)`).
- **Reduced Motion:** Always combine `useReducedMotion()` with `preset === "none"` (`const reduceMotion = (useReducedMotion() ?? false) || preset === "none";`). Jump directly to final state (`{ duration: 0 }`) when active.
