# @feature-gate/core — Agent Context

TypeScript library providing a unified API for evaluating feature flags and remote config across multiple backends.

## Architecture

Two-layer design:
- **FeatureProvider** — backend-specific adapter (Statsig, Unleash, Mock, or custom)
- **FeatureManagementService** — provider-agnostic facade returned by `featureManagement(provider)`

Key files:
- `src/types.ts` — all shared interfaces (`FeatureContext`, `FeatureProvider`, `FeatureManagementService`)
- `src/index.ts` — public barrel + `featureManagement()` factory
- `src/providers/` — adapters: `base.ts`, `mock.ts`, `statsig.ts`, `unleash.ts`
- `tests/` — Vitest suite mirroring provider structure
- `docs/` — MDX docs per provider

## Commands

| Task | Command |
|------|---------|
| Build | `npm run build` |
| Typecheck | `npm run typecheck` |
| Test | `npm test` |
| Lint/format | `npm run check` |
| Fix formatting | `npm run linter-fix` |

## Adding a Provider

Extend `baseProvider` from `src/providers/base.ts`, implement the `FeatureProvider` interface, and export from `src/index.ts`. See `internal-docs/provider-pattern.md`.

## Code Style

Biome (not ESLint/Prettier). 2-space indent, single quotes, semicolons, trailing commas, 120-char line width. Run `npm run check` before committing.

## Tests

Vitest with globals enabled. Use `describe.each` for table-driven cases, `vi.mock` for SDK mocking. See `internal-docs/testing-patterns.md`.
