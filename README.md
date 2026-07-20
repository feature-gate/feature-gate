<h1 align="center">
  <code>@feature-gate/core</code>
</h1>

<p align="center">
A TypeScript library that gives you a single, consistent API to evaluate feature flags and read remote config values — no matter which backend you use.
</p>

## Install

```bash
# bun
bun add @feature-gate/core

# npm
npm install @feature-gate/core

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
import { featureManagement, statsigProvider } from '@feature-gate/core';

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

// initialize() is called automatically — the service is ready when this resolves
const service = await featureManagement(provider);

const enabled = await service.isEnabled({
  flag: 'new-checkout',
  context: { userId: 'user-123', ip: '1.2.3.4' },
});

const config = await service.getConfig<{ timeout: number }>({
  key: 'api-settings',
  context: { userId: 'user-123' },
  fallback: { timeout: 5000 },
});

await service.shutdown();
```

## Documentation

Full documentation is available in the [`docs/`](./docs) folder.
