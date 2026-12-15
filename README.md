<h1 align="center">
  <code>@feature-gate</code>
</h1>

A provider-agnostic API for evaluating feature flags and reading remote config, in TypeScript, the browser and Rust. Swap the backend (Statsig, Unleash, mock, your own) at startup without touching application code.

This repository is an [Nx](https://nx.dev) monorepo (npm workspaces) holding the libraries and the docs site.

## Projects

| Nx project | Path | Package | What it is |
|------------|------|---------|------------|
| `core-js` | [packages/core-js](packages/core-js) | `@feature-gate/core` | TypeScript library |
| `core-web` | [packages/core-web](packages/core-web) | `@feature-gate/web` | Browser client |
| `core-rs` | [packages/core-rs](packages/core-rs) | `feature-gate-core` (crate) | Rust library |
| `docs` | [apps/docs](apps/docs) | `@feature-gate/docs` | Docusaurus site |

Each project has its own README with usage details.

## Prerequisites

- Node as pinned in [.nvmrc](.nvmrc) (`lts/krypton`) and npm
- A Rust toolchain, for `core-rs`
- [bun](https://bun.sh), only for the `docs` build script

## Getting started

```bash
npm install            # installs every workspace
npx nx show projects   # core-js, core-web, core-rs, docs
```

## Common commands

Run from the repo root.

| Task | Command |
|------|---------|
| Test one project | `npx nx test core-js` |
| Test everything | `npm test` |
| Test only what changed | `npm run test:affected` |
| Build / lint everything | `npm run build` / `npm run lint` |

## Affected tests

`npm run test:affected` runs `nx affected -t test --base=origin/main --head=HEAD`. Nx works at project level: if any file in a project (or a project it depends on) changed, that project's tests run in full, and the rest are skipped. Test results are cached.

## CI

Workflows live in [.github/workflows](.github/workflows), prefixed by project name. `affected.yml` runs the affected tests on every pull request and push to `main`. [WORKFLOW_CHANGES.md](WORKFLOW_CHANGES.md) lists what changed from the original per-repo workflows.

## Contributing

See [packages/core-js/CONTRIBUTING.md](packages/core-js/CONTRIBUTING.md). Context for AI agents is in [AGENTS.md](AGENTS.md).

## License

MIT. See the `LICENSE` file in each project.
