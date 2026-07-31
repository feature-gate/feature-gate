# Codebase Reference

## Project Overview

`@feature-gate/core-web` is a browser-first TypeScript library that provides a **single, consistent API** for evaluating feature flags and reading remote config values, regardless of the underlying backend.

**Two-layer design:**
- **Provider** — thin adapter implementing `FeatureProvider`, talks to a specific backend
- **`featureManagement(provider)`** — factory that wraps any provider in a stable, error-safe `FeatureManagementService`

**Tech stack:**
- TypeScript 5.5, targeting ES2020 / DOM
- [tsup](https://tsup.egoist.dev/) for bundling (ESM + CJS dual output)
- [Vitest](https://vitest.dev/) for testing (jsdom environment)
- [Biome](https://biomejs.dev/) for linting and formatting (replaces ESLint + Prettier)
- Runtime SDKs: `@statsig/js-client`, `unleash-proxy-client`, `uuid`

---

## Project Structure

```
core-web/
├── src/
│   ├── index.ts              # Public API surface (exports all providers + types)
│   ├── types.ts              # Core interfaces: FeatureProvider, FeatureManagementService, params, FeatureContext
│   └── providers/
│       ├── base.ts           # baseProvider — no-op defaults, extend for custom providers
│       ├── mock.ts           # In-memory provider for tests
│       ├── browser-storage.ts # localStorage provider (falls back to in-memory)
│       ├── statsig.ts        # Statsig SDK adapter
│       └── unleash.ts        # Unleash proxy client adapter
├── tests/                    # Vitest test files
├── biome.json                # Linter + formatter config
├── tsconfig.json             # Dev/typecheck config (noEmit: true)
├── tsconfig.build.json       # Build config (excludes tests)
├── tsup.config.ts            # Bundle config (entry: src/index.ts)
└── vitest.config.ts          # Test config (environment: jsdom)
```

---

## Common Commands

```sh
npm install           # install dependencies
npm run dev           # tsup in watch mode
npm run build         # production build → dist/
npm run typecheck     # tsc --noEmit
npm run test          # vitest run (single pass)
npm run test:watch    # vitest watch mode
npm run lint          # biome check src tests
npm run format        # biome format --write src tests
npm run check         # biome check --write . (lint + format)
npm run clean         # rm -rf dist
```

---

## Architecture Decisions & Patterns

- **Provider pattern**: All providers implement the `FeatureProvider` interface. Consumers always call `featureManagement(provider)` and get back a `FeatureManagementService` — they never call the provider directly.
- **Error isolation**: `featureManagement` wraps every call in try/catch. Failures log to `console.error`/`console.warn` and return the `fallback` value — the app never throws due to a flag check.
- **Initialization guard**: Every method checks `provider.initialized` before delegating. Uninitialized calls return `fallback` and log a warning.
- **Sync + async methods**: Both flavors exist on the service. Sync methods read from the provider's local cache and must only be called after `initialize()` resolves.
- **Factory functions, not classes**: All providers are plain factory functions returning an object that satisfies `FeatureProvider`. No class inheritance.
- **Dual package output**: tsup produces both ESM (`dist/index.js`) and CJS (`dist/index.cjs`) with type declarations.

---

## Code Conventions

- **Naming**: `camelCase` for functions/variables, `PascalCase` for interfaces/types. Provider factories named `{name}Provider`, config types named `{Name}ProviderConfig`.
- **File naming**: `kebab-case` (e.g., `browser-storage.ts`).
- **Imports**: Type-only imports use `import type { ... }`. All imports use double quotes (enforced by Biome).
- **No barrel re-exports inside `providers/`**: Each provider file exports its own factory and config type. `src/index.ts` is the single public barrel.
- **Formatting**: 2-space indent, double quotes, semicolons, trailing commas (ES5 style) — all enforced by Biome.
- **Strict TypeScript**: `strict: true`, `moduleResolution: "bundler"`.

---

## Gotchas & Non-Obvious Things

- **`baseProvider.initialized` mutability hack**: `initialize()` uses `(this as MutableProvider).initialized = true` because the interface declares `initialized` as `readonly`. Other providers use a closure variable + getter instead — the `baseProvider` is an edge case.
- **Statsig assigns a random UUIDv7 as `userID`** when no `userId` is present in the `FeatureContext`. This means anonymous users get a new ID on every call if context is not set.
- **Unleash `initialize()` has a 30-second timeout** — if the backend doesn't respond, the promise rejects with `"Unleash initialization timeout"`.
- **`browserStorageProvider` only seeds on first use**: If the namespace key already exists in `localStorage`, the initial `flags`/`configs` config values are ignored. To reset, call `localStorage.removeItem("feature-gate")` manually.
- **`browserStorageProvider` falls back to in-memory storage** when `localStorage` is unavailable (e.g., SSR or restricted environments) — silently, no error.
- **`tsconfig.build.json`** excludes test files from the production build. tsup uses it; `tsconfig.json` (used for typechecking) includes `tests/`.
- **No environment variables** are read by the library itself — all config is passed explicitly to provider factories.
- **Test environment is jsdom** (configured in `vitest.config.ts`) to support `localStorage` access in tests.