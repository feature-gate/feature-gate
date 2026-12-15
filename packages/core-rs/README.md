<h1 align="center">
  <code>feature-gate-core</code>
</h1>

<p align="center">
A Rust library providing a single, consistent, and safe API to evaluate feature flags and read remote configuration values regardless of the underlying backend.
</p>

## Why

Every feature flag platform has its own Rust SDK with different initialization patterns, context shapes, and error behaviors. Swapping providers means rewriting every flag check in your application.

`feature-gate-core` solves this with a two-layer design:

- **Provider** — a thin adapter that implements `FeatureProvider` and speaks to a specific backend (Statsig, Unleash, your own, or an in-memory mock for tests).
- **FeatureManagementService** — a stable, provider-agnostic API that your application code calls. Swap the provider at startup; the rest of your code stays unchanged.

The service guarantees your application never panics due to a feature flag failure. Every error is caught internally — a failed flag check returns `false`, a failed config read returns `None`. Safe by default.

## Features

- **Provider-agnostic**: swap backends (Unleash, Statsig, mock) at startup with zero changes to application code
- **Safe by default**: failed flag checks return `false`; failed config reads return `None` — no panics, no crashes
- **Async + sync**: every method has both an `async` and a `_blocking` variant

## Cargo features

| Feature | Provider |
|---------|----------|
| `mock` | In-memory `MockProvider` for testing |
| `unleash` | `UnleashProvider` via `unleash-api-client` |
| `statsig` | `StatsigProvider` via the Statsig Rust SDK |

## Usage

```rust
use feature_gate_core::{FeatureManagementService, FeatureContext};
use feature_gate_core::providers::unleash::UnleashProvider;

#[derive(serde::Deserialize, Clone, Debug)]
struct ApiSettings {
    timeout: u32,
    retries: u8,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let provider = UnleashProvider::builder()
        .url("https://unleash.example.com/api")
        .token(std::env::var("UNLEASH_TOKEN")?)
        .app_name("my-service")
        .environment("production")
        .refresh_interval(30)
        .build_and_init()
        .await?;

    let service = FeatureManagementService::new(provider);

    let ctx = FeatureContext::builder()
        .user_id("user-123")
        .ip("1.2.3.4")
        .build();

    let enabled_async: bool = service
        .is_enabled("new-checkout", Some(ctx.clone()))
        .await
        .unwrap_or(false);
    let enabled_blocking: bool = service
        .is_enabled_blocking("new-checkout", Some(ctx.clone()))
        .unwrap_or(false);

    let flags = &["new-checkout", "dark-mode", "beta-search"];
    let results_async: Vec<bool> = service
        .are_enabled(flags, Some(ctx.clone()))
        .await
        .unwrap_or_else(|_| vec![false; flags.len()]);
    let results_blocking: Vec<bool> = service
        .are_enabled_blocking(flags, Some(ctx.clone()))
        .unwrap_or_else(|_| vec![false; flags.len()]);

    // or
    let [new_checkout, dark_mode, beta_search]: [bool; 3] = service
        .are_enabled(flags, Some(ctx.clone()))
        .await
        .unwrap_or_else(|_| vec![false; flags.len()])
        .try_into()
        .unwrap_or([false, false, false]);

    let fallback_config = ApiSettings { timeout: 5000, retries: 3 };
    let config_async: ApiSettings = service
        .get_config::<ApiSettings>("api-settings", Some(ctx.clone()))
        .await
        .unwrap_or(fallback_config.clone());
    let config_blocking: ApiSettings = service
        .get_config_blocking::<ApiSettings>("api-settings", Some(ctx))
        .unwrap_or(fallback_config);

    service.shutdown().await?;
    Ok(())
}
```

## Implementing a custom provider

```rust
use async_trait::async_trait;
use feature_gate_core::{FeatureContext, FeatureGateError};
use feature_gate_core::provider::FeatureProvider;

struct MyProvider;

#[async_trait]
impl FeatureProvider for MyProvider {
    fn is_initialized(&self) -> bool { true }
    async fn initialize(&self) -> Result<(), FeatureGateError> { Ok(()) }
    async fn is_enabled(&self, flag: &str, _ctx: Option<FeatureContext>) -> Result<bool, FeatureGateError> {
        Ok(flag == "my-flag")
    }
    async fn are_enabled(&self, flags: &[&str], ctx: Option<FeatureContext>) -> Result<Vec<bool>, FeatureGateError> {
        let mut results = Vec::with_capacity(flags.len());
        for &flag in flags {
            results.push(self.is_enabled(flag, ctx.clone()).await?);
        }
        Ok(results)
    }
    async fn get_config_raw(&self, _key: &str, _ctx: Option<FeatureContext>) -> Result<Option<serde_json::Value>, FeatureGateError> {
        Ok(None)
    }
}
```

## Notes

- The `_blocking` methods use `tokio::task::block_in_place` and require a **multi-threaded** Tokio runtime (`#[tokio::main]` or `Builder::new_multi_thread()`). They will panic on a current-thread runtime.
- The Statsig provider is a **global singleton** — only one `StatsigProvider` can be active per process.
