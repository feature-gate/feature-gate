# `@feature-gate/core-web`

A browser-first TypeScript library that provides a single, consistent API to evaluate feature flags and read remote configuration values, regardless of the underlying backend.

## Why

Every feature flag platform ships its own SDK with different initialization patterns, context shapes, and error behaviors. Switching providers means rewriting every flag check in your application.

`@feature-gate/core-web` solves this with a two-layer design:

- **Provider** — a thin adapter that implements `FeatureProvider` and talks to a specific backend (Statsig, Unleash, browser storage, or an in-memory mock for tests).
- **FeatureManagementService** — a stable, provider-agnostic interface that your application code calls. Swap the provider at startup; the rest of your code stays unchanged.

Every method has both an async and a sync variant. Failed flag checks return `false`; failed config reads return `undefined`. Safe by default.

## Install

```sh
npm install @feature-gate/core-web
```

## Providers

| Provider | Description |
|----------|-------------|
| `unleashProvider` | Connects to an [Unleash](https://www.getunleash.io/) proxy |
| `statsigProvider` | Connects to [Statsig](https://statsig.com/) via `@statsig/js-client` |
| `browserStorageProvider` | Reads flags from `localStorage` — useful for local overrides |
| `mockProvider` | In-memory provider for tests |

## Usage

```ts
import { unleashProvider } from "@feature-gate/core-web/providers/unleash";
import type { FeatureManagementService, FeatureContext } from "@feature-gate/core-web";

interface ApiSettings {
  timeout: number;
  retries: number;
}

// 1. Create and initialize a provider
const provider = unleashProvider({
  url: "https://unleash.example.com/api/frontend",
  clientKey: "*:development.your-key",
  appName: "my-app",
  environment: "production",
  refreshInterval: 15_000,
});

await provider.initialize();

// 2. Use the provider directly as a FeatureManagementService
const service: FeatureManagementService = provider;

// 3. Build a context for the current user
const ctx: FeatureContext = {
  userId: "user-123",
  sessionId: "sess-abc",
  ip: "1.2.3.4",
  properties: { plan: "pro" },
};

// Set the user context before evaluating flags
await service.updateContext(ctx);

// Check a single flag — async
const enabled: boolean = await service.isEnabled({ flag: "new-checkout" });

// Check a single flag — sync (provider must already be initialized)
const enabledSync: boolean = service.isEnabledSync({ flag: "new-checkout", fallback: false });

// Check multiple flags at once — async
const [newCheckout, darkMode, betaSearch]: boolean[] = await service.areEnabled({
  flags: ["new-checkout", "dark-mode", "beta-search"],
});

// Check multiple flags at once — sync
const resultsSync: boolean[] = service.areEnabledSync({
  flags: ["new-checkout", "dark-mode", "beta-search"],
  fallback: false,
});

// Read a typed config value — async
const fallbackConfig: ApiSettings = { timeout: 5000, retries: 3 };
const config: ApiSettings | undefined = await service.getConfig<ApiSettings>({
  key: "api-settings",
  fallback: fallbackConfig,
});

// Read a typed config value — sync
const configSync: ApiSettings | undefined = service.getConfigSync<ApiSettings>({
  key: "api-settings",
  fallback: fallbackConfig,
});

// Update the user context (e.g. after login)
await service.updateContext({ userId: "user-456" });

// Tear down the provider when the app closes
await service.shutdown();
```

## Provider setup

### Unleash

```ts
import { unleashProvider } from "@feature-gate/core-web/providers/unleash";

const provider = unleashProvider({
  url: "https://unleash.example.com/api/frontend",
  clientKey: "*:development.your-key",
  appName: "my-app",
  environment: "production",  // optional, defaults to "development"
  refreshInterval: 15_000,    // optional, milliseconds
});

await provider.initialize();
```

### Statsig

```ts
import { statsigProvider } from "@feature-gate/core-web/providers/statsig";

const provider = statsigProvider({
  clientKey: "client-your-key",
  environment: "production", // optional
});

await provider.initialize();
```

### Browser storage

Reads flags and configs from `localStorage`. Falls back to an in-memory store when `localStorage` is not available. Useful for local development overrides or feature flag seeders.

```ts
import { browserStorageProvider } from "@feature-gate/core-web/providers/browser-storage";

const provider = browserStorageProvider({
  namespace: "feature-gate",  // optional, defaults to "feature-gate"
  flags: { "new-checkout": true },
  configs: { "api-settings": { timeout: 3000, retries: 2 } },
});

await provider.initialize();
```

If the namespace key already exists in `localStorage`, the stored values are used and the initial `flags`/`configs` values are ignored.

### Mock (testing)

```ts
import { mockProvider } from "@feature-gate/core-web/providers/mock";

const provider = mockProvider({
  flags: { "new-checkout": true, "dark-mode": false },
  configs: { "api-settings": { timeout: 3000, retries: 2 } },
});

await provider.initialize();
```

## Implementing a custom provider

```ts
import type {
  FeatureProvider,
  FeatureContext,
  IsEnabledSyncParams,
  AreEnabledSyncParams,
  GetConfigSyncParams,
  GetConfigParams,
} from "@feature-gate/core-web";

const myProvider: FeatureProvider = {
  initialized: false,

  async initialize(): Promise<void> {
    // connect to your backend
    (this as { initialized: boolean }).initialized = true;
  },

  isEnabledSync({ flag, fallback = false }: IsEnabledSyncParams): boolean {
    return flag === "my-flag";
  },

  areEnabledSync({ flags, fallback = false }: AreEnabledSyncParams): boolean[] {
    return flags.map((flag) => flag === "my-flag");
  },

  getConfigSync<T>({ key, fallback }: GetConfigSyncParams<T>): T | undefined {
    return fallback;
  },

  async isEnabled({ flag, fallback = false }: IsEnabledSyncParams): Promise<boolean> {
    return flag === "my-flag";
  },

  async areEnabled({ flags, fallback = false }: AreEnabledSyncParams): Promise<boolean[]> {
    return flags.map((flag) => flag === "my-flag");
  },

  async getConfig<T>({ key, fallback }: GetConfigParams<T>): Promise<T | undefined> {
    return fallback;
  },

  async updateContext(context: FeatureContext): Promise<void> {
    // update user context in your backend client
  },

  async shutdown(): Promise<void> {
    // disconnect
  },
};
```

## Notes

- The sync methods (`isEnabledSync`, `areEnabledSync`, `getConfigSync`) read from the provider's local cache. Call them only after `initialize()` resolves, otherwise results may reflect empty or stale state.
- The Unleash provider resolves `initialize()` when the first flag fetch completes and times out after 30 seconds if the backend does not respond.
- The `browserStorageProvider` only writes the seed values when the namespace key is absent from `localStorage`. To reset, remove the key manually (e.g. `localStorage.removeItem("feature-gate")`).
