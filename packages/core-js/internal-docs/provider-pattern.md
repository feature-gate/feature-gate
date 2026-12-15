# Provider Pattern

## Interfaces (src/types.ts)

```ts
interface FeatureContext {
  userID: string;
  // optional: email, custom attributes
}

interface FeatureProvider {
  initialized: boolean;
  initialize(): Promise<void>;
  shutdown(): Promise<void>;
  isFeatureEnabled(params): Promise<boolean>;
  getFeaturesEnabled(params): Promise<string[]>;
  getConfig<T>(params): Promise<T>;
}
```

## Base Provider

`baseProvider` sets `initialized` on `initialize()`, no-ops `shutdown()`, and throws on all feature/config methods. Override only what you need.

## Existing Adapters

| Provider | SDK mapping |
|----------|-------------|
| `mockProvider` | In-memory `flags` and `configs` maps — use for tests/local dev |
| `statsigProvider` | Maps `FeatureContext` → `StatsigUser`; uses `checkGate` / `getConfig` |
| `unleashProvider` | Maps `FeatureContext` → Unleash `Context`; resolves config from variant payloads; 30s ready timeout |

## Service Facade

`featureManagement(provider)` wraps any provider, enforces initialization guards, catches errors, and returns safe defaults. Logs errors via `pino` at error level.

## Adding a New Provider

1. Create `src/providers/<name>.ts`, extend `baseProvider`.
2. Implement `initialize()`, `shutdown()`, and all feature/config methods.
3. Define and export a config type (e.g. `MyProviderConfig`).
4. Export both from `src/index.ts`.
5. Add tests under `tests/providers/<name>.test.ts` following the table-driven lifecycle pattern.
6. Add a doc page at `docs/<name>-provider.mdx`.
