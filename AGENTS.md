# Codebase Reference

## Project Overview

`feature-gate-core` is a provider-agnostic Rust library that exposes a single, stable API for evaluating feature flags and reading remote configuration values, regardless of the backend (Unleash, Statsig, in-memory mock, or a custom implementation).

- **Language**: Rust (edition 2021), crate name `feature-gate-core`
- **License**: MIT
- **Key dependencies**: `async-trait`, `serde`/`serde_json`, `thiserror`, `tokio`, `tracing`
- **Optional deps**: `unleash-api-client` (feature `unleash`), `statsig` (feature `statsig`)

## Project Structure

```
src/
  lib.rs               # Public re-exports: FeatureGateError, FeatureManagementService, FeatureContext
  provider.rs          # FeatureProvider trait (the extension point)
  service.rs           # FeatureManagementService (the stable public API)
  error.rs             # FeatureGateError enum (thiserror-derived)
  types.rs             # FeatureContext + FeatureContextBuilder
  providers/
    mod.rs             # Feature-gated module declarations
    mock.rs            # MockProvider — in-memory, for tests (feature = "mock")
    unleash.rs         # UnleashProvider via unleash-api-client (feature = "unleash")
    statsig.rs         # StatsigProvider via Statsig SDK (feature = "statsig")
```

## Common Commands

```bash
# Build (default features only)
cargo build

# Build with a specific provider
cargo build --features unleash
cargo build --features statsig
cargo build --features mock

# Run all tests (core only, no providers)
cargo test

# Run tests for a specific provider
cargo test --features unleash
cargo test --features mock

# Run tests for all providers
cargo test --all-features

# Check without building
cargo check --all-features

# Lint
cargo clippy --all-features

# Format
cargo fmt
```

## Architecture & Patterns

### Two-layer design
1. **`FeatureProvider` trait** (`src/provider.rs`) — the extension point. Implement this to add a new backend.
2. **`FeatureManagementService`** (`src/service.rs`) — wraps any `FeatureProvider` behind an `Arc<dyn FeatureProvider>`. Application code only touches this type.

### Async + blocking dual API
Every operation is exposed in two forms:
- `async fn is_enabled(...)` — for async contexts
- `fn is_enabled_blocking(...)` — calls `tokio::task::block_in_place` internally; **requires a multi-threaded Tokio runtime**

Provider implementations typically implement the blocking form first and delegate async variants to it (or vice versa), since most SDKs are sync at evaluation time.

### Feature flags for optional providers
All provider modules are gated behind Cargo features (`mock`, `unleash`, `statsig`). The default feature set is empty — no provider is compiled in by default.

### Config reads use `serde_json::Value` as the internal format
`get_config_raw` / `get_config_blocking_raw` return `Option<serde_json::Value>`. The service layer deserializes into the caller's concrete type `T: DeserializeOwned` via `serde_json::from_value`.

### Builder pattern everywhere
`FeatureContext`, `MockProvider`, `UnleashProvider`, and `StatsigProvider` all use an owned `XBuilder` struct with a terminal `build()` or `async build_and_init()` call.

## Code Conventions

- **Naming**: `snake_case` for functions/variables, `PascalCase` for types/traits. Blocking variants are suffixed with `_blocking`; raw (untyped) config methods are suffixed with `_raw`.
- **Error handling**: All errors go through `FeatureGateError`. No `unwrap` in library code — failed evaluations surface as `Err(...)` and callers are expected to `unwrap_or` with a safe default.
- **Tests**: Co-located in `#[cfg(test)] mod tests` blocks within each source file. Tests are grouped into inner modules by method/scenario (e.g., `mod is_enabled_blocking { ... }`).
- **Imports**: Each file imports only what it needs; no wildcard imports from the crate root inside source files.
- **`// ponytail:` comments**: Used for non-obvious implementation notes (e.g., the `AnyFeature` dummy type in `unleash.rs`, the Statsig singleton caveat).

## Gotchas

- **`_blocking` methods require a multi-thread Tokio runtime.** Using them on a `current_thread` runtime will panic. Always use `#[tokio::main]` (default multi-thread) or `Builder::new_multi_thread()`.
- **`StatsigProvider` is a global singleton.** The Statsig SDK stores state in a global; only one `StatsigProvider` can be active per process. Instantiating a second one without shutting down the first will cause undefined behavior.
- **Unleash `environment` lives on the provider, not just the context.** `UnleashProvider` stores an `environment` field and sets it on every `UnleashContext`. A `FeatureContext::environment` value overrides it per-call.
- **Unleash async methods are not truly async.** The `unleash-api-client` evaluation API is synchronous; async variants in `UnleashProvider` simply delegate to their blocking counterparts. The actual network polling runs in a background `tokio::spawn` task started during `build_and_init`.
- **Invalid IPs are silently dropped** in `UnleashProvider::map_context` — a non-parseable IP string results in `remote_address: None` rather than an error.
- **Config not found returns `ConfigDeserializationFailed`**, not a dedicated `NotFound` variant. Check the error message string if you need to distinguish missing vs. malformed config.