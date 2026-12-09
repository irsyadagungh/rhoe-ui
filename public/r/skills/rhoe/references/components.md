# Rhoe UI Components & Registry Reference (Free)

## 1. Installing Components

`@rhoe` is listed in the **official shadcn directory**, so Free components install directly with zero manual `components.json` registry entries:

```bash
npx shadcn@latest add @rhoe/foundation
npx shadcn@latest add @rhoe/button @rhoe/input @rhoe/select
```

For Pro components, blocks, and automated token/registry setup, use the `rhoe-ui-pro` Pro skill.

## 2. Discovering Live Props & Docs

- **If Rhoe MCP is connected:** Prefer MCP tools (`search_catalog`, `get_component_docs`, `get_component_source`, `get_design_system`, `get_install_plan`) for up-to-date props, source code, and design tokens.
- **Without MCP:** Fetch `/llms.txt` (`https://rhoe.syadah.my.id/llms.txt`) or per-item markdown docs (`/components/<slug>/markdown`, `/blocks/<slug>/markdown`, `/special/<slug>/markdown`).

## 3. Free Component & Block Inventory (`@rhoe/*`)

- **Actions & Feedback:** `button`, `hold-confirm`, `alert`, `toast`, `tooltip`, `progress`, `meter`, `skeleton`, `empty-state`, `loading-indicator`
- **Forms & Inputs:** `input`, `textarea`, `select`, `checkbox`, `radio`, `switch`, `slider`, `number-input`, `currency-input`, `password-strength`, `verification-code`, `tag-input`, `dynamic-list-input`, `date-picker`, `date-range-picker`, `time-picker`, `time-range-picker`, `wheel-clock`, `calendar`, `color-picker`, `signature`, `upload-manager`
- **Navigation & Layout:** `tabs`, `segmented-control`, `sidebar-navigation`, `table-of-contents`, `breadcrumb`, `pagination`, `stepper`, `accordion`, `card`, `media-card`, `metric-card`, `expandable-card`, `avatar`, `avatar-group`, `avatar-info`, `badge`, `code-block`
- **Overlays & Search:** `dialog`, `modal`, `app-drawer`, `bottom-sheet`, `popover`, `dropdown-menu`, `expanding-search`, `command-palette`
- **Data Viz & Motion:** `table`, `line-chart`, `bar-chart`, `donut-chart`, `realtime-line-chart`, `animated-list`, `curved-carousel`, `icon-morph`, `morphing-text`, `rolling-number`, `scramble-text`, `text-reveal`, `atom`
- **Free Blocks:** `auth-form`, `invite-modal`, `pricing-card`, `todo-calendar`

## 4. Morphing Pattern → Ready-Made `@rhoe/*` Components

When working in Full Rhoe UI Mode, prefer installing these components before implementing custom morphing:

| Morphing Pattern | Ready-Made `@rhoe/*` Components |
|---|---|
| **Level 1:** Shared indicator, `popLayout` list, SVG/text micro-morph | `tabs`, `segmented-control`, `animated-list`, `icon-morph`, `morphing-text`, `rolling-number`, `text-reveal` |
| **Level 2:** In-place height/width expansion | `accordion`, `expandable-card`, `avatar-info` |
| **Level 3:** Anchored portal swap, coordinated sibling fields, viewport auto-flip | `dropdown-menu`, `popover`, `tooltip`, `input`, `select`, `date-picker`, `date-range-picker`, `time-picker`, `color-picker`, `expanding-search` |
| **Level 4:** Cross-layer FLIP overlay, multi-element flight, velocity-dismissible sheet | `dialog`, `modal`, `invite-modal`, `bottom-sheet`, `app-drawer` *(plus `@rhoe-pro/kanban` for drag physics)* |

## 5. Verification Checklist Before Finishing UI Work

- [ ] Reused `@rhoe` primitives instead of hand-rolling `<button>`, `<input>`, `<select>`, or dialogs.
- [ ] All colors/radii/shadows come from `foundation.css` tokens (unless in BYO Style mode).
- [ ] `ghost` controls keep `:focus-visible` outlines.
- [ ] Every custom Motion transition checks `(useReducedMotion() ?? false) || preset === "none"`.
- [ ] Mobile viewports (`390px`) have no horizontal overflow or clipped interactive controls.
