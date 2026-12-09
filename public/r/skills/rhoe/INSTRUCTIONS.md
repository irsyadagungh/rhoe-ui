# Rhoe UI Agent Instructions

Use Rhoe UI (`@rhoe` / `@rhoe-pro`) as the primary UI system:

1. **Rhoe first:** Install and compose existing Rhoe components (`npx shadcn@latest add @rhoe/<name>`) before writing custom primitives.
2. **Semantic tokens only:** Use `--canvas`, `--surface`, `--surface-muted`, `--text`, `--text-secondary`, `--border`, `--primary`, `--focus`, and status tokens (`--info`, `--success`, `--warning`, `--danger`). Avoid raw hex colors.
3. **Concentric radii:** Keep nested rounded corners aligned with `innerRadius = outerRadius - padding`.
4. **Motion discipline:** Read tokens from `useMotionSnapshot()` (`spring.morph` for expansions/glides, `spring.smooth` for calm closes, `spring.snappy` for direct controls) and always support `useReducedMotion() || preset === "none"`.
5. **Accessible variants:** `ghost` inputs/buttons hide borders on click/rest but must keep `:focus-visible` focus rings.
