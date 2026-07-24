<h1 align="center">
  <code>@feature-gate/core</code>
</h1>

<p align="center">
A TypeScript library that gives you a single, consistent API to evaluate feature flags and read remote config values — no matter which backend you use.
</p>

## Why

Every feature flag platform has its own SDK with different initialization patterns, context shapes, and error behaviors. Swapping providers means rewriting every flag check in your application.

`@feature-gate/core` solves this with a two-layer design:

- **Provider** — a thin adapter that speaks to a specific backend (Statsig, Unleash, your own, or an in-memory mock).
- **FeatureManagementService** — a stable, provider-agnostic API that your application code calls. Swap the provider at startup; the rest of your code stays unchanged.

The service also guarantees that your application never crashes due to a feature flag failure. Every error is caught internally — a failed flag check returns `false`, a failed config read returns your `fallback`. Safe by default.

## Privacy

`@feature-gate/core` does not collect, store, or send any data on its own. It has no telemetry, no analytics, and no external connections. All network activity comes from the provider SDK you configure — refer to your provider's documentation for details on what data it may transmit.

## Install

```bash
# npm
npm install @feature-gate/core

# bun
bun add @feature-gate/core

# pnpm
pnpm add @feature-gate/core

# yarn
yarn add @feature-gate/core

# deno
deno add npm:@feature-gate/core
```

Each provider also requires its own peer dependency:

| Provider | Command |
|----------|---------|
| Statsig  | `npm install statsig-node` |
| Unleash  | `npm install unleash-client` |
| Mock     | *(no extra package needed)* |

## Quick Example

```typescript
import { featureManagement, unleashProvider, statsigProvider } from '@feature-gate/core';

const provider = unleashProvider({
  url: 'https://unleash.example.com/api',
  token: process.env.UNLEASH_TOKEN!,
  appName: 'my-service',
  environment: 'production', // optional, defaults to Unleash default
  refreshInterval: 30,       // optional, seconds between rule refreshes (default: 15)
});
// or
const provider = statsigProvider({
  serverSecret: process.env.STATSIG_SERVER_SECRET!,
  environment: 'staging',
});

await provider.initialize();

const service = featureManagement(provider);

// Sync (requires provider to be initialized)
const enabledSync = service.isEnabledSync({
  flag: 'new-checkout',
  context: { userId: 'user-123', ip: '1.2.3.4' },
});

const [checkoutEnabledSync, darkModeEnabledSync] = service.areEnabledSync({
  flags: ['new-checkout', 'dark-mode'],
  context: { userId: 'user-123' },
});

const configSync = service.getConfigSync<{ timeout: number }>({
  key: 'api-settings',
  context: { userId: 'user-123' },
  fallback: { timeout: 5000 },
});

// Async evaluations
const enabled = await service.isEnabled({
  flag: 'new-checkout',
  context: { userId: 'user-123', ip: '1.2.3.4' },
});

const [checkoutEnabled, darkModeEnabled] = await service.areEnabled({
  flags: ['new-checkout', 'dark-mode'],
  context: { userId: 'user-123' },
});

const config = await service.getConfig<{ timeout: number }>({
  key: 'api-settings',
  context: { userId: 'user-123' },
  fallback: { timeout: 5000 },
});

await service.shutdown();
```

## Documentation

Full documentation is available in the online docs at [feature-gate.github.io/docs/core-js/overview](https://feature-gate.github.io/docs/core-js/overview).
