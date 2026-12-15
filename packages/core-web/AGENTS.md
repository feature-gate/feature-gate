# @feature-gate/core-web — Agent Reference

Browser-first TypeScript library. Single API for feature flags and remote config across backends.

## Design

- **Provider** — thin adapter implementing `FeatureProvider`, talks to a specific backend.
- **`featureManagement(provider)`** — wraps any provider in a stable, error-safe `FeatureManagementService`. Always use this; never call the provider directly.

## Key Files

| File | Role |
|------|------|
| `src/index.ts` | Public barrel — all exports |
| `src/types.ts` | Core interfaces: `FeatureProvider`, `FeatureManagementService`, `FeatureContext` |
| `src/providers/base.ts` | No-op defaults; base for custom providers |
| `src/providers/mock.ts` | In-memory provider for tests |
| `src/providers/browser-storage.ts` | localStorage provider (falls back to in-memory silently) |
| `src/providers/statsig.ts` | Statsig SDK adapter |
| `src/providers/unleash.ts` | Unleash proxy client adapter |

## Commands

```sh
npm run build       # production build → dist/
npm run typecheck   # tsc --noEmit
npm run test        # vitest run
npm run check       # biome lint + format
```

## Invariants

- All provider factories are plain functions returning `FeatureProvider` — no classes.
- `featureManagement` catches all errors; failures return `fallback`, never throw.
- Every method checks `provider.initialized`; uninitialized calls return `fallback` + warn.
- Sync methods read from cache — only safe after `initialize()` resolves.

## Conventions

- Providers: `{name}Provider` factory + `{Name}ProviderConfig` type, one file each.
- `src/index.ts` is the only barrel; no re-exports inside `providers/`.
- 2-space indent, double quotes, semicolons, trailing commas — enforced by Biome.

## Non-Obvious Behaviors

- **Statsig**: assigns a random UUIDv7 as `userID` when `context.userId` is absent — anonymous users get a new ID each call unless context is stable.
- **Unleash**: `initialize()` rejects after 30 s with `"Unleash initialization timeout"`.
- **browserStorageProvider**: seeds `flags`/`configs` only on first use; ignores them if the namespace key already exists in `localStorage`.
- **baseProvider**: `initialize()` casts `(this as MutableProvider).initialized = true` — a one-off hack; other providers use a closure variable + getter.
