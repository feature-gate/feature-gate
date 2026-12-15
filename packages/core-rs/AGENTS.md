# Codebase Reference

Provider-agnostic Rust library (`feature-gate-core`, edition 2021) exposing a single API for feature flags and remote config, backed by Unleash, Statsig, an in-memory mock, or a custom implementation.

## Structure

```
src/
  lib.rs               # Public re-exports
  provider.rs          # FeatureProvider trait (extension point)
  service.rs           # FeatureManagementService (stable public API, wraps Arc<dyn FeatureProvider>)
  error.rs             # FeatureGateError
  types.rs             # FeatureContext + builder
  providers/
    mock.rs            # feature = "mock"
    unleash.rs         # feature = "unleash"
    statsig.rs         # feature = "statsig"
```

## Commands

```bash
cargo build --features <mock|unleash|statsig>
cargo test --all-features
cargo clippy --all-features
cargo fmt
```

## Patterns

- Every op has `async fn foo(...)` and `fn foo_blocking(...)` (uses `tokio::task::block_in_place`, requires multi-thread runtime).
- Provider modules are Cargo-feature-gated; no provider is compiled in by default.
- `get_config_raw`/`get_config_blocking_raw` return `Option<serde_json::Value>`; service layer deserializes via `serde_json::from_value`.
- Builder pattern: `FeatureContext`, `MockProvider`, `UnleashProvider`, `StatsigProvider` all end in `build()`/`build_and_init()`.
- No `unwrap` in library code — errors surface as `Err(FeatureGateError)`.
- Tests live in `#[cfg(test)] mod tests` in the same file, grouped by method/scenario.

## Gotchas

- `_blocking` methods panic on a `current_thread` Tokio runtime.
- `StatsigProvider` wraps a process-global singleton — only one instance at a time.
- `UnleashProvider.environment` overrides per-call unless `FeatureContext::environment` is set.
- Unleash async methods just delegate to their blocking counterparts (the SDK is sync); polling runs in a background task from `build_and_init`.
- Unparseable IPs in `UnleashProvider::map_context` silently become `remote_address: None`.
- Missing config returns `ConfigDeserializationFailed`, not a `NotFound` variant.
