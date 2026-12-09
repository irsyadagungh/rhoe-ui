---
name: rhoe-ui
description: Use when building, styling, refactoring, or auditing React/Next.js interfaces with Rhoe UI (@rhoe), applying Rhoe design tokens (foundation.css, concentric radii, surface hierarchy), implementing basic in-place morphing (Level 1-2 indicators, popLayout lists, height/width expansion, IconMorph), or developing inside the sya-ui / rhoe-ui repositories. Supports both Full Rhoe UI mode and Morphing-Only (Bring Your Own Style) mode.
---

# Rhoe UI

## Operating Modes

Determine which mode applies before editing:

1. **Full Rhoe UI Mode (default):** Building UI with Rhoe UI tokens (`foundation.css`) and `@rhoe` registry components.
   - Read `references/design.md`, `references/components.md`, and `references/morphing.md` as needed.
2. **Basic Morphing-Only Mode (BYO Style):** User explicitly wants Rhoe's basic in-place morphing behavior on top of their own Tailwind/shadcn styling without replacing colors, fonts, shadows, or radii.
   - Do **not** inject `foundation.css` tokens or overwrite user theme variables; read **only** `references/morphing.md`.
## Core Workflow

1. **Check Rhoe UI first:** Never hand-roll custom `<button>`, `<input>`, `<select>`, modals, popovers, or drawers when an existing `@rhoe` component exists. Check live docs/props via MCP (if available) or `references/components.md` / `/llms.txt`.
2. **Install via shadcn CLI:** `@rhoe` is registered in the official shadcn directory—run `npx shadcn@latest add @rhoe/foundation @rhoe/<name>` directly without extra `components.json` registry setup.
3. **Compose with surface & concentric rules:** Alternate `--canvas` ↔ `--surface` ↔ `--surface-muted` and compute nested corners using `innerRadius = outerRadius - padding`.
4. **Apply calibrated motion:** Read `useMotionSnapshot()` for spring/duration tokens; only apply Level 1–2 in-place morphing where identity is continuous (see `references/morphing.md`).
5. **Verify accessibility & responsiveness:** Keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`), `:focus-visible` rings (especially on `ghost` controls), `reduceMotion` fallback, and mobile overflow safety.

## Quick Component Decisions

| User Need | Rhoe Component (`@rhoe`) |
|---|---|
| Actions & icon buttons | `Button`, `HoldConfirm` |
| Forms & pickers | `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `DatePicker`, `DateRangePicker`, `TimePicker`, `ColorPicker`, `TagInput`, `CurrencyInput`, `NumberInput`, `Slider` |
| Navigation & indicators | `Tabs`, `SegmentedControl`, `SidebarNavigation`, `TableOfContents`, `Breadcrumb`, `Pagination`, `Stepper` |
| Overlays & search | `Dialog`, `Modal`, `AppDrawer`, `BottomSheet`, `Popover`, `DropdownMenu`, `ExpandingSearch`, `CommandPalette`, `Toast`, `Tooltip` |
| Data & display | `Card`, `MediaCard`, `MetricCard`, `Table`, `LineChart`, `BarChart`, `DonutChart`, `RealtimeLineChart`, `Progress`, `Meter`, `Avatar`, `AvatarGroup`, `AvatarInfo`, `Badge` |
| Text & SVG motion | `IconMorph`, `MorphingText`, `RollingNumber`, `ScrambleText`, `TextReveal` |
| Pre-built blocks | `AuthForm`, `InviteModal`, `TodoCalendar`, `PricingCard`, `UploadManager` |

*(For Pro items and automated Pro setup, use the separate `rhoe-ui-pro` skill.)*

## Never Do

- Never hardcode hex colors, custom box-shadows, or magic spring/bezier numbers when Rhoe semantic tokens or `useMotionSnapshot()` apply (unless in Morphing-Only BYO Style mode).
- Never drop `:focus-visible` outlines on `ghost` inputs/buttons.
- Never omit `useReducedMotion() || preset === "none"` handling in custom Motion animations.
- Never use CSS `transform: scale(...)` to shrink whole UI previews/iframes (causes blurry text and broken hit-testing).
- Never hand-roll complex cross-portal FLIP morphs, surface coordinators, or drag physics manually when an existing Rhoe component (`Dialog`, `Modal`, `ExpandingSearch`, `InviteModal`, `DropdownMenu`, `Select`) already handles the edge cases—install and compose the Rhoe component instead.

## References

- `INSTRUCTIONS.md`: Drop-in project rules snippet for `AGENTS.md` / `CLAUDE.md`.
- `references/design.md`: Palette, surface hierarchy, concentric radii, elevation, typography, control variants.
- `references/morphing.md`: Free Level 1–2 morphing guide (when to morph vs not, `LayoutGroup`, `popLayout`, in-place expand/collapse, `IconMorph`/`MorphingText`).
- `references/components.md`: Free CLI usage (`@rhoe/*`), component selection, and catalog lookup.
