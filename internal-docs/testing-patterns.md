# Testing Patterns

Runner: **Vitest** with globals enabled (`vitest.config.ts`).

## Structure

- `tests/providers/<name>.test.ts` — per-provider suite
- `tests/index.test.ts` — public service behavior (init guards, safe fallbacks)
- `tests/examples/feature.example.ts` — shared Faker-based factories for `FeatureContext` and params

## Patterns

**Lifecycle tests** — always cover `initialized`, `initialize()`, and `shutdown()` before feature method tests.

**Table-driven tests** — use `describe.each([...])` for flag/config value variants across a provider.

**SDK mocking** — use `vi.mock('vendor-sdk')` at the top of the test file; mock only what the adapter calls.

**Service tests** — call through `featureManagement(provider)` to test initialization guards and error fallbacks, not the provider directly.

## What Does Not Exist

- Coverage tooling
- Snapshot tests
- Browser / e2e tests
- Integration environments (all external SDKs are mocked)
