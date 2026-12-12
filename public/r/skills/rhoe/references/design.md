# Rhoe UI Design Reference

Follow these rules whenever styling or composing interfaces in **Full Rhoe UI Mode**.

## 1. Surface Hierarchy (`--canvas` ↔ `--surface` ↔ `--surface-muted` ↔ `--surface-elevated`)

- **`--canvas`** (`#fafbf9` light / `#121412` dark): Page background and recessed inner wells (e.g., Kanban inner board, card body inside a surface frame).
- **`--surface`** (`#eff2ee` light / `#1a1d1a` dark): Primary panels, cards, columns, and grounded controls.
- **`--surface-muted`** (`#dfe4de` light / `#272b27` dark): Counters, secondary pills, hover wells, disabled/muted blocks.
- **`--surface-elevated`** (`#ffffff` light / `var(--_surface)` dark; maps to shadcn `--popover`): Floating overlays, modals, dialogs, drawers, popovers, dropdown menus, expanding search, and citation cards—stays crisp white in Light mode so nested `--surface` blocks remain clearly separated while preserving Dark mode elevation.
- Alternate surfaces for visual separation (`--surface` over `--canvas`, or `--canvas` card inside a `--surface` column) instead of stacking heavy borders.

## 2. Semantic Color & Focus

- `--text` / `--text-secondary` for hierarchy; `--border` for subtle hairlines.
- `--primary` / `--primary-hover` / `--primary-foreground` for primary actions (monochrome by default; tinted when `data-accent-primary="true"`).
- `--focus` (`#3f6652` light / `#93b7a2` dark) strictly for `:focus-visible` outlines.
- Status colors only for real semantic meaning: `--info`, `--success`, `--warning`, `--danger` (plus `*-foreground`, `*-surface`, `*-surface-foreground`).
- Built-in `<html>` attributes: `data-theme="light|dark"`, `data-palette="army|sky|terracotta|rosewood"`, `data-light-surface="tinted|white|bone"`, `data-dark-surface="tinted|modern|black"`, `data-accent-primary="true"`, `data-motion="spring|bounce|snappy|smooth|none"`.

## 3. Concentric Radii

Base token `--radius-surface` (`18px`, aliased as `--radius-control`) drives `--radius-overlay` (`1.55x`), `--radius-shell` (`1.35x`), `--radius-panel` (`0.78x`), `--radius-item` (`0.67x`), `--radius-compact` (`0.56x`), and `--radius-subtle` (`0.36x`).

For nested containers, always preserve concentricity:

```text
innerRadius = outerRadius - padding
```

Example: `p-1` (`4px`) inside `rounded-[calc(var(--radius-control)+14px)]` requires `rounded-[calc(var(--radius-control)+10px)]` on the child.

## 4. Elevation & Control Variants

- Shadows: `--shadow-control` (cards/buttons), `--shadow-resting` (containers/boards), `--shadow-floating` (drawers, popovers, dialogs).
- Variants:
  - `filled`: primary control look on `--canvas`.
  - `bordered`: hairline `--border` inside `--surface` or Tailwind/shadcn layouts.
  - `ghost`: borderless on rest and pointer click, subtle hover tint, **must retain `:focus-visible` focus ring**.

## 5. Motion & Physics Tokens (`useMotionSnapshot()`)

Import Motion primitives from `motion/react` (never `framer-motion`) and read tokens via `useMotionSnapshot()` (`{ preset, tokens }`, default preset `"spring"`). All JS durations/staggers are in **seconds**, JS easings are **4-number cubic-bezier tuples**, and JS blurs are **px**. Across all 5 presets (`spring`, `bounce`, `snappy`, `smooth`, `none`), `tokens.spring.smooth` always keeps `bounce: 0` (whereas `spring.morph` can reach `bounce: 0.46` in `"bounce"`).

| Group | Default `"spring"` Preset Values |
|---|---|
| `tokens.spring` | `taut: { visualDuration: 0.22, bounce: 0.08 }`, `snappy: { visualDuration: 0.26, bounce: 0.12 }`, `smooth: { visualDuration: 0.40, bounce: 0 }`, `morph: { visualDuration: 0.42, bounce: 0.16 }`, `gentle: { visualDuration: 0.50, bounce: 0.05 }`, `bouncy: { visualDuration: 0.38, bounce: 0.28 }`, `settle: { stiffness: 420, damping: 38 }` |
| `tokens.duration` *(s)* | `instant: 0.12`, `fast: 0.16`, `standard: 0.24`, `considered: 0.48`, `reveal: 0.6`, `expand: 0.72`, `lineReveal: 0.86` |
| `tokens.ease` *(tuple)* | `enter: [0.16, 1, 0.3, 1]`, `standard: [0.22, 1, 0.36, 1]`, `overlay: [0.32, 0.72, 0, 1]`, `emphasized: [0.2, 0, 0, 1]`, `bounce: [0.34, 1.56, 0.64, 1]` |
| `tokens.bounce` | `none: 0`, `subtle: 0.06`, `crisp: 0.12`, `expressive: 0.2`, `playful: 0.32` |
| `tokens.stagger` *(s)* | `item: 0.035`, `character: 0.025`, `word: 0.075`, `line: 0.08` |
| `tokens.blur` *(px)* | `subtle: 2`, `soft: 3`, `medium: 4`, `reveal: 6` |

- **CSS tokens:** `--duration-instant` (`120ms`) through `--duration-expand` (`720ms`), and `--ease-enter` through `--ease-bounce` (all mapped to `--rhoe-duration-*` / `--rhoe-ease-*` overrides in `foundation.css`).
- **Reduced motion:** Always check `(useReducedMotion() ?? false) || preset === "none"` and jump with `{ duration: 0 }`.

