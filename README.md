<p align="center">
  <a href="https://rhoe.syadah.my.id">
    <img alt="Rhoe UI – Free React components with motion built in. Install with shadcn CLI." src="./public/og-image.png" width="100%">
  </a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="https://rhoe.syadah.my.id/docs/installation"><img alt="shadcn registry: @rhoe" src="https://img.shields.io/badge/shadcn%20registry-%40rhoe-111111?style=flat-square"></a>
  <img alt="70 components" src="https://img.shields.io/badge/components-70-7C3AED?style=flat-square">
  <img alt="4 blocks" src="https://img.shields.io/badge/blocks-4-7C3AED?style=flat-square">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111111?style=flat-square">
</p>

<p align="center">
  <a href="https://rhoe.syadah.my.id/docs"><b>Docs</b></a>
  &nbsp;·&nbsp;
  <a href="https://rhoe.syadah.my.id/components"><b>Components</b></a>
  &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="https://rhoe.syadah.my.id/blocks"><b>Blocks</b></a>
</p>

---

Rhoe UI is a library of React components with motion built in. Every item is plain source code you own — no runtime package to keep in sync. Install anything with the shadcn CLI or copy the files by hand. Works with Tailwind CSS v4 projects built with Next.js or Vite.

This repository is the source of truth for the **free, open source** part: **70 components and 4 blocks**, plus the design and motion tokens they share. Every component has a live preview at [rhoe.syadah.my.id](https://rhoe.syadah.my.id).

---

Rhoe UI adalah library komponen React dengan animasi bawaan. Setiap item adalah source code murni yang langsung kamu miliki — tidak ada runtime package yang perlu dijaga sinkronnya. Install apapun dengan shadcn CLI atau salin filenya secara manual. Mendukung project Tailwind CSS v4 yang menggunakan Next.js atau Vite.

Repository ini berisi bagian yang **gratis dan open source**: **70 komponen dan 4 blocks**, beserta design token dan motion token yang digunakan bersama. Setiap komponen memiliki live preview di [rhoe.syadah.my.id](https://rhoe.syadah.my.id).

---

## Contents

- [Local preview / Preview lokal](#local-preview--preview-lokal)
- [Install](#install)
  - [Requirements / Persyaratan](#requirements--persyaratan)
  - [With the shadcn CLI](#with-the-shadcn-cli)
  - [Copy and paste](#copy-and-paste)
- [AI Skills & MCP](#ai-skills--mcp)
- [Usage / Penggunaan](#usage--penggunaan)
- [Theming / Kustomisasi](#theming--kustomisasi)
- [Components / Komponen](#components--komponen)
- [Blocks](#blocks)
- [Repository Layout](#repository-layout)
- [Contributing / Kontribusi](#contributing--kontribusi)
- [License](#license)

---

## Local preview / Preview lokal

Use Node.js 24 LTS and the package manager pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed in the terminal, then visit `/components` or `/blocks`.
Next.js defaults to port 3000. To choose another port, use `pnpm dev --port 3002`
or `PORT=3002 pnpm dev`; the repository does not pin a port. If you change the
origin, set `NEXT_PUBLIC_SITE_URL` in `.env.local` to match it for metadata and
registry links (see `.env.example`).
The preview uses the same sidebar, themes, variant tabs, canvas, and examples as
Rhoe's website. It imports `registry/` directly: edit a component and see the
change immediately, without rebuilding registry JSON on every edit.

Jalankan perintah di atas untuk mencoba perubahan di browser lokal. Kerjakan
komponen dan block Free di repo ini; source Pro tidak ada di sini. Tidak perlu
akses ke repo website private. Halaman utama lokal membuka katalog Components.

Examples live in `app/(catalog)/components/previews/` and
`app/(catalog)/blocks/previews/`; API documentation lives in the adjacent catalog
JSON files. No analytics is included in the contributor preview.

Before a pull request:

```sh
pnpm build
pnpm registry:check
pnpm typecheck
pnpm lint
```

The build regenerates `public/r` and builds the preview website. Consumers using
shadcn receive only the source files declared in each registry item, not the
preview website. `pnpm registry:build` remains available for registry-only builds.

Free updates reach the production website when the maintainer imports an approved
commit and deploys. Merging here does not automatically deploy production.

---

## Install

### Requirements / Persyaratan

- **React 19** with TypeScript
- **Next.js** (App Router) or **Vite**
- **Tailwind CSS v4**
- **[motion](https://www.npmjs.com/package/motion)** for animation. Some items also use [lucide-react](https://lucide.dev); the CLI installs whatever an item needs.
- The `@/*` import alias (Next.js and shadcn set it up by default)

Rhoe UI is Tailwind-first. Components use Tailwind utilities, while shared design and motion tokens are provided through CSS variables.

---

- **React 19** dengan TypeScript
- **Next.js** (App Router) atau **Vite**
- **Tailwind CSS v4**
- **[motion](https://www.npmjs.com/package/motion)** untuk animasi. Beberapa item juga menggunakan [lucide-react](https://lucide.dev); CLI akan menginstal semua yang dibutuhkan secara otomatis.
- Import alias `@/*` (sudah diatur otomatis oleh Next.js dan shadcn)

Rhoe UI menggunakan pendekatan Tailwind-first. Komponen memakai utility Tailwind, sementara design token dan motion token bersama tersedia melalui CSS variables.

### With the shadcn CLI

`@rhoe` is listed in the official shadcn directory — no `components.json` registry setup is required. Add items directly by name, and local dependencies come along automatically:

```bash
npx shadcn@latest add @rhoe/foundation
npx shadcn@latest add @rhoe/button
npx shadcn@latest add @rhoe/dialog @rhoe/input
```

Then import the design tokens once at the root of your app:

```tsx
// app/layout.tsx (Next.js) or src/main.tsx (Vite)
import "@/components/rhoe/foundation.css";
```

Every item can also be installed from its direct registry URL as a fallback:

```bash
npx shadcn@latest add https://rhoe.syadah.my.id/r/button.json
```

### Copy and paste

1. Install the shared packages: `npm install motion lucide-react`
2. Copy `registry/components/foundation.css` and `registry/components/lib/motion-tokens.ts` into the same paths under your `@/` root, and import the CSS once at the root
3. Copy the item's folder from `registry/components/<name>/` or `registry/blocks/<name>/`, keeping the path

Each page on [rhoe.syadah.my.id](https://rhoe.syadah.my.id) has a **Manual** tab with the exact files listed.

---

## AI Skills & MCP

This repository ships the MIT-licensed Free agent skill in [`.agents/skills/rhoe-ui/`](./.agents/skills/rhoe-ui/SKILL.md) and the canonical design token spec in [`DESIGN.md`](./DESIGN.md).

Install the Free skill bundle into any project with one command:

```bash
npx shadcn@latest add https://rhoe.syadah.my.id/r/rhoe-skill.json
```

For Remote Streamable HTTP MCP client setup (Antigravity, Gemini CLI, Claude, Claude Code, Cursor, VS Code, Codex, Windsurf, OpenCode, Cline, Trae), see [rhoe.syadah.my.id/docs/ai](https://rhoe.syadah.my.id/docs/ai).

---

## Usage / Penggunaan

The CLI puts every file in a `rhoe/` folder under the `components` alias, for example `components/rhoe/button/button.tsx`. Use them like any local component:

CLI akan menempatkan setiap file di folder `rhoe/` di bawah alias `components`, contohnya `components/rhoe/button/button.tsx`. Gunakan seperti komponen lokal biasa:

```tsx
import { Button } from "@/components/rhoe/button/button";

export default function Page() {
  return <Button>Save changes</Button>;
}
```

The code is yours: edit it, rename it, move it. There is no runtime package to keep in sync.

Kode ini milikmu: edit, rename, atau pindahkan sesukamu. Tidak ada runtime package yang perlu dijaga sinkronnya.

---

## Theming / Kustomisasi

Components read semantic tokens, never raw colors. Change a token in `foundation.css` and every component follows, in both themes.

| Token | Used for |
| --- | --- |
| `--background` | Page background |
| `--surface`, `--surface-raised`, `--surface-muted` | Cards, inputs, floating layers, quiet fills |
| `--foreground`, `--text-secondary`, `--text-muted` | Primary, supporting, and hint text |
| `--border`, `--border-subtle`, `--border-strong` | Separators and edges |
| `--accent`, `--accent-strong`, `--accent-subtle` | Selection, progress, helpful context |
| `--success`, `--warning`, `--danger` | Semantic status, always paired with a label |
| `--radius-control`, `--radius-panel`, `--radius-surface` | Controls, menus, cards |

- **Dark mode:** set `data-theme="dark"` on `<html>`
- **Motion:** spring and duration presets live in `registry/components/lib/motion-tokens.ts`. Every animation respects `prefers-reduced-motion`.

---

## Components / Komponen

70 free components across 10 categories. Click a name for the live preview.

### Actions

| Component | Description | Install |
| --- | --- | --- |
| [Button](https://rhoe.syadah.my.id/components/button) | Filled, bordered, text, and animated action buttons across semantic tones. | `npx shadcn@latest add @rhoe/button` |
| [Icon Morph](https://rhoe.syadah.my.id/components/icon-morph) | Path morphing for compatible SVGs with a universal scale and opacity fallback. | `npx shadcn@latest add @rhoe/icon-morph` |
| [Dropdown Menu](https://rhoe.syadah.my.id/components/dropdown-menu) | A button surface that morphs into an accessible action menu. | `npx shadcn@latest add @rhoe/dropdown-menu` |
| [Expanding Search](https://rhoe.syadah.my.id/components/expanding-search) | A compact search trigger that expands from a fixed anchor into an input and result panel. | `npx shadcn@latest add @rhoe/expanding-search` |
| [Hold Confirm](https://rhoe.syadah.my.id/components/hold-confirm) | Press-and-hold confirmation button with filled and bordered variants, dual-layer progress fill, and idle, loading, and success states. | `npx shadcn@latest add @rhoe/hold-confirm` |

### Overlays

| Component | Description | Install |
| --- | --- | --- |
| [Dialog](https://rhoe.syadah.my.id/components/dialog) | A morphing modal dialog with semantic feedback, full-page backdrop, and contextual actions. | `npx shadcn@latest add @rhoe/dialog` |
| [Modal](https://rhoe.syadah.my.id/components/modal) | A flexible overlay container supporting spatial trigger morphing and programmatic center springs. | `npx shadcn@latest add @rhoe/modal` |
| [App Drawer](https://rhoe.syadah.my.id/components/app-drawer) | A left or right application drawer for navigation, settings, and supporting workflows. | `npx shadcn@latest add @rhoe/app-drawer` |
| [Bottom Sheet](https://rhoe.syadah.my.id/components/bottom-sheet) | A mobile-friendly sheet that rises from the viewport edge and can be dismissed by dragging. | `npx shadcn@latest add @rhoe/bottom-sheet` |
| [Popover](https://rhoe.syadah.my.id/components/popover) | A free-form panel that morphs from its trigger and contains arbitrary interactive content. | `npx shadcn@latest add @rhoe/popover` |

### Inputs

| Component | Description | Install |
| --- | --- | --- |
| [Input](https://rhoe.syadah.my.id/components/input) | Accessible filled and bordered inputs with icons, validation, clear actions, and incremental character reveals. | `npx shadcn@latest add @rhoe/input` |
| [Textarea](https://rhoe.syadah.my.id/components/textarea) | A multiline field that shares Input styling, validation, icons, and clear behavior. | `npx shadcn@latest add @rhoe/textarea` |
| [Number Input](https://rhoe.syadah.my.id/components/number-input) | A numeric input with step controls and rolling digit transitions. | `npx shadcn@latest add @rhoe/number-input` |
| [Currency Input](https://rhoe.syadah.my.id/components/currency-input) | A localized numeric input with a morphing symbol and expanding searchable currency selector. | `npx shadcn@latest add @rhoe/currency-input` |
| [Password Strength](https://rhoe.syadah.my.id/components/password-strength) | A password input with four live requirements, named strength levels, and an accessible percentage bar. | `npx shadcn@latest add @rhoe/password-strength` |
| [Verification Code](https://rhoe.syadah.my.id/components/verification-code) | A six-slot verification input with paste, autofill, and accessible single-field behavior. | `npx shadcn@latest add @rhoe/verification-code` |
| [Tag Input](https://rhoe.syadah.my.id/components/tag-input) | A multi-chip input field with delimiter splitting, multi-value paste, two-step backspace removal, and optional validation. | `npx shadcn@latest add @rhoe/tag-input` |
| [Dynamic List Input](https://rhoe.syadah.my.id/components/dynamic-list-input) | An editable list with a dedicated input for adding items. | `npx shadcn@latest add @rhoe/dynamic-list-input` |
| [Upload Manager](https://rhoe.syadah.my.id/components/upload-manager) | An inline or morphing overlay uploader with progress, cancellation, and file lists. | `npx shadcn@latest add @rhoe/upload-manager` |
| [Signature](https://rhoe.syadah.my.id/components/signature) | Smooth pointer-event signature pad with drag and Pointer Lock trackpad modes, undo/clear actions, and PNG/SVG export. | `npx shadcn@latest add @rhoe/signature` |

### Selection

| Component | Description | Install |
| --- | --- | --- |
| [Select](https://rhoe.syadah.my.id/components/select) | A single or multiple select that expands only its Input surface, with optional search and leading content for every option. | `npx shadcn@latest add @rhoe/select` |
| [Checkbox](https://rhoe.syadah.my.id/components/checkbox) | Standalone checkboxes and semantic checkbox lists with optional labels and supporting descriptions. | `npx shadcn@latest add @rhoe/checkbox` |
| [Radio](https://rhoe.syadah.my.id/components/radio) | Standalone radios and semantic radio lists with optional labels and supporting descriptions. | `npx shadcn@latest add @rhoe/radio` |
| [Switch](https://rhoe.syadah.my.id/components/switch) | A binary control with a label placed to its left, right, or below. | `npx shadcn@latest add @rhoe/switch` |
| [Slider](https://rhoe.syadah.my.id/components/slider) | A tactile single-value or dual-thumb range slider with stepped snapping, optional marks, and an interactive value tooltip. | `npx shadcn@latest add @rhoe/slider` |
| [Color Picker](https://rhoe.syadah.my.id/components/color-picker) | A morphing color field with compact and full variants, smooth viewport-aware flipping, 2D canvas or channel sliders, and HEX, RGB, HSL, and OKLCH formats. | `npx shadcn@latest add @rhoe/color-picker` |

### Date & Time

| Component | Description | Install |
| --- | --- | --- |
| [Calendar](https://rhoe.syadah.my.id/components/calendar) | Compact and full calendars with zoomable day, month, and year views. | `npx shadcn@latest add @rhoe/calendar` |
| [Date Picker](https://rhoe.syadah.my.id/components/date-picker) | A form-ready date field backed by the compact zoomable Calendar. | `npx shadcn@latest add @rhoe/date-picker` |
| [Date Range Picker](https://rhoe.syadah.my.id/components/date-range-picker) | A form-ready start and end date field with continuous range highlighting. | `npx shadcn@latest add @rhoe/date-range-picker` |
| [Wheel Clock](https://rhoe.syadah.my.id/components/wheel-clock) | A vertical 3D rolling wheel clock supporting 12h/24h cycles, range mode, clamping, and selectable value variants. | `npx shadcn@latest add @rhoe/wheel-clock` |
| [Time Picker](https://rhoe.syadah.my.id/components/time-picker) | A form-ready time field that expands directly into a vertical rolling Wheel Clock. | `npx shadcn@latest add @rhoe/time-picker` |
| [Time Range Picker](https://rhoe.syadah.my.id/components/time-range-picker) | A form-ready start and end time field with segmented Wheel Clock selection and boundary clamping. | `npx shadcn@latest add @rhoe/time-range-picker` |

### Navigation

| Component | Description | Install |
| --- | --- | --- |
| [Sidebar Navigation](https://rhoe.syadah.my.id/components/sidebar-navigation) | Grouped sidebar navigation with collapsible sections and an animated parent guide. | `npx shadcn@latest add @rhoe/sidebar-navigation` |
| [Table of Contents](https://rhoe.syadah.my.id/components/table-of-contents) | A scroll-aware page outline with an animated active-section rail. | `npx shadcn@latest add @rhoe/table-of-contents` |
| [Tabs](https://rhoe.syadah.my.id/components/tabs) | Accessible flat and grouped tabs with optional icons and a moving active indicator. | `npx shadcn@latest add @rhoe/tabs` |
| [Segmented Control](https://rhoe.syadah.my.id/components/segmented-control) | A compact single-choice pill switcher with a sliding spring indicator and full radiogroup keyboard navigation. | `npx shadcn@latest add @rhoe/segmented-control` |
| [Breadcrumb](https://rhoe.syadah.my.id/components/breadcrumb) | Accessible hierarchy trail with chevron, slash, or dot separators and an animated dropdown menu for collapsed middle ancestors. | `npx shadcn@latest add @rhoe/breadcrumb` |
| [Pagination](https://rhoe.syadah.my.id/components/pagination) | Page navigation controls with smart ellipsis range compression, compact mode, edge jumps, and a spring-animated active page indicator. | `npx shadcn@latest add @rhoe/pagination` |
| [Stepper](https://rhoe.syadah.my.id/components/stepper) | Horizontal and vertical multi-step progress tracker with animated connector fills, completion check transitions, error states, and optional clickable navigation. | `npx shadcn@latest add @rhoe/stepper` |
| [Command Palette](https://rhoe.syadah.my.id/components/command-palette) | Keyboard-first ⌘K quick launcher with grouped actions, instant filtering, sliding active row highlight, shortcut keycaps, and scroll-locked modal overlay. | `npx shadcn@latest add @rhoe/command-palette` |

### Feedback

| Component | Description | Install |
| --- | --- | --- |
| [Alert](https://rhoe.syadah.my.id/components/alert) | Inline status callout for neutral, info, success, warning, and danger messages with filled, bordered, and accent variants plus animated dismissal. | `npx shadcn@latest add @rhoe/alert` |
| [Toast](https://rhoe.syadah.my.id/components/toast) | Viewport notifications with semantic tones, tinted or solid fills, outlined surfaces, and six positions. | `npx shadcn@latest add @rhoe/toast` |
| [Tooltip](https://rhoe.syadah.my.id/components/tooltip) | Circular icon triggers that reveal concise contextual help on hover or keyboard focus. | `npx shadcn@latest add @rhoe/tooltip` |
| [Badge](https://rhoe.syadah.my.id/components/badge) | Compact status labels with semantic tones, two surface treatments, and direct color overrides. | `npx shadcn@latest add @rhoe/badge` |
| [Loading Indicator](https://rhoe.syadah.my.id/components/loading-indicator) | 29 editable loading indicators adapted from loading-dev. | `npx shadcn@latest add @rhoe/loading-indicator` |
| [Atom](https://rhoe.syadah.my.id/components/atom) | Matrix dot and square indicator for loading and AI agent thinking states with 25 built-in patterns and custom frame sequences. | `npx shadcn@latest add @rhoe/atom` |
| [Progress](https://rhoe.syadah.my.id/components/progress) | Linear and circular task progress indicator supporting determinate, buffered, and indeterminate modes with animated numeric percentages. | `npx shadcn@latest add @rhoe/progress` |
| [Meter](https://rhoe.syadah.my.id/components/meter) | Visual capacity and usage meters with linear capsule and circular gauge variants. | `npx shadcn@latest add @rhoe/meter` |
| [Skeleton](https://rhoe.syadah.my.id/components/skeleton) | Zero-layout-shift loading placeholder that automatically scans wrapped HTML elements and text lines, with primitive box, circle, pill, and multi-line fallback modes. | `npx shadcn@latest add @rhoe/skeleton` |
| [Empty State](https://rhoe.syadah.my.id/components/empty-state) | Structured zero-state panel with icon emblem, guidance copy, and primary or secondary actions across bordered, dashed, and subtle surfaces. | `npx shadcn@latest add @rhoe/empty-state` |

### Data & Display

| Component | Description | Install |
| --- | --- | --- |
| [Avatar](https://rhoe.syadah.my.id/components/avatar) | Individual and grouped avatars with initials fallback. | `npx shadcn@latest add @rhoe/avatar` |
| [Avatar Info](https://rhoe.syadah.my.id/components/avatar-info) | An avatar that expands into account details and configurable actions. | `npx shadcn@latest add @rhoe/avatar-info` |
| [Avatar Group](https://rhoe.syadah.my.id/components/avatar-group) | Animated overlapping avatar stack with elastic hover parting, shared floating nameplate, RollingNumber overflow counter, and morph or roster scrollable member cards. | `npx shadcn@latest add @rhoe/avatar-group` |
| [Table](https://rhoe.syadah.my.id/components/table) | A sortable data table with docked or floating headers and optional row selection. | `npx shadcn@latest add @rhoe/table` |
| [Code Block](https://rhoe.syadah.my.id/components/code-block) | Server-rendered syntax highlighting with filename and embedded variants. | `npx shadcn@latest add @rhoe/code-block` |
| [Line Chart](https://rhoe.syadah.my.id/components/line-chart) | A responsive smooth line chart with an optional average reference and pointer inspection. | `npx shadcn@latest add @rhoe/line-chart` |
| [Bar Chart](https://rhoe.syadah.my.id/components/bar-chart) | A responsive animated bar chart for comparing values across categories. | `npx shadcn@latest add @rhoe/bar-chart` |
| [Donut Chart](https://rhoe.syadah.my.id/components/donut-chart) | A responsive animated donut chart with interactive center readout, two-way synced breakdown legend, and surface variants. | `npx shadcn@latest add @rhoe/donut-chart` |
| [Metric Card](https://rhoe.syadah.my.id/components/metric-card) | Props-only KPI card displaying a top-left label, animated RollingNumber value with optional prefix or suffix, top-right badge, and MorphingText context. | `npx shadcn@latest add @rhoe/metric-card` |

### Layout

| Component | Description | Install |
| --- | --- | --- |
| [Accordion](https://rhoe.syadah.my.id/components/accordion) | Minimalist single or multi-panel collapsible disclosure with smooth height transitions across flush, bordered, and separated variants. | `npx shadcn@latest add @rhoe/accordion` |
| [Expandable Card](https://rhoe.syadah.my.id/components/expandable-card) | An interruptible card that grows at its real width and height without stretching its content. | `npx shadcn@latest add @rhoe/expandable-card` |
| [Animated List](https://rhoe.syadah.my.id/components/animated-list) | An accessible list that reveals data or custom content once or again in a chosen scroll direction. | `npx shadcn@latest add @rhoe/animated-list` |
| [Curved Carousel](https://rhoe.syadah.my.id/components/curved-carousel) | A three-image landing carousel that curves supporting images away from its focused 16:9 slide. | `npx shadcn@latest add @rhoe/curved-carousel` |
| [Pricing Card](https://rhoe.syadah.my.id/components/pricing-card) | Flexible subscription and tier cards with rolling numeric counters and morphing benefit transitions. | `npx shadcn@latest add @rhoe/pricing-card` |
| [Card](https://rhoe.syadah.my.id/components/card) | Structured card with header icon, title, subtitle, top-right badge, description body, footer context and action button, cursor spotlight glow, and whole-card clickability. | `npx shadcn@latest add @rhoe/card` |
| [Media Card](https://rhoe.syadah.my.id/components/media-card) | Full-bleed photo card with smooth hover zoom, optional floating badge, title, description, footer context and action button, and whole-card clickability. | `npx shadcn@latest add @rhoe/media-card` |

### Text Animation

| Component | Description | Install |
| --- | --- | --- |
| [Text Reveal](https://rhoe.syadah.my.id/components/text-reveal) | Accessible character, word, and line reveals triggered in view. | `npx shadcn@latest add @rhoe/text-reveal` |
| [Morphing Text](https://rhoe.syadah.my.id/components/morphing-text) | Measured text transitions that keep shared characters still. | `npx shadcn@latest add @rhoe/morphing-text` |
| [Scramble Text](https://rhoe.syadah.my.id/components/scramble-text) | Accessible random-character text resolution animation for React. | `npx shadcn@latest add @rhoe/scramble-text` |
| [Rolling Number](https://rhoe.syadah.my.id/components/rolling-number) | Accessible rolling digit transitions for changing numeric values. | `npx shadcn@latest add @rhoe/rolling-number` |

---

## Blocks

| Block | Description | Install |
| --- | --- | --- |
| [To-do Calendar](https://rhoe.syadah.my.id/blocks/todo-calendar) | A weekly to-do card whose active week expands into a compact month calendar. | `npx shadcn@latest add @rhoe/todo-calendar` |
| [Authentication Form](https://rhoe.syadah.my.id/blocks/auth-form) | Sign-in and sign-up forms that morph into password recovery or email verification flows. | `npx shadcn@latest add @rhoe/auth-form` |
| [Realtime Line Chart](https://rhoe.syadah.my.id/blocks/realtime-line-chart) | A continuously advancing line chart block with a live value, optional range tabs, average, and configurable spike threshold. | `npx shadcn@latest add @rhoe/realtime-line-chart` |
| [Invite Modal](https://rhoe.syadah.my.id/blocks/invite-modal) | Avatar-group trigger that morphs into a structured invite modal with flying user avatars, multi-email TagInput, permission dropdowns, and link sharing. | `npx shadcn@latest add @rhoe/invite-modal` |

---

## Repository Layout

```
rhoe-ui/
├── app/(catalog)/         # Contributor preview, examples, and Free docs
├── registry/
│   ├── components/         # Free component source files
│   │   ├── foundation.css  # Design tokens (color, radius, shadow)
│   │   ├── theme-tailwind.css
│   │   ├── lib/
│   │   │   └── motion-tokens.ts
│   │   ├── button/
│   │   ├── input/
│   │   └── ...
│   └── blocks/             # Free block source files
│       └── todo-calendar/
├── public/
│   └── r/                  # Built JSON endpoints for shadcn CLI
│       ├── registry.json
│       ├── foundation.json
│       ├── button.json
│       └── ...
├── registry.json           # shadcn registry manifest
├── package.json
├── tsconfig.json
├── eslint.config.mjs
├── README.md
├── LICENSE
└── CONTRIBUTING.md
```

> **Note:** This repository contains Free source and a local catalog preview copied from the Rhoe website. The production landing page and Pro source remain in the private website repository. Components and examples here are the source of truth for Free.

---

## Contributing / Kontribusi

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting a pull request.

Kontribusi sangat disambut! Silakan baca [CONTRIBUTING.md](./CONTRIBUTING.md) sebelum mengajukan pull request.

**Ways to contribute / Cara berkontribusi:**
- 🐛 Report bugs / Laporkan bug
- 💡 Suggest new components / Usulkan komponen baru
- 📖 Improve documentation / Perbaiki dokumentasi
- 🔧 Submit a fix / Kirim perbaikan

---

## License

MIT © [Irsyad Agung Hidayatullah](https://github.com/irsyadagungh)

See [LICENSE](./LICENSE) for full text.
