# feature-gate monorepo — Agent Context

Nx workspace (npm workspaces) for the feature-gate libraries and docs site.

## Layout

| Path | Nx project | What |
|------|-----------|------|
| `packages/core-js` | `core-js` | `@feature-gate/core`, TypeScript library |
| `packages/core-web` | `core-web` | `@feature-gate/web`, browser client |
| `packages/core-rs` | `core-rs` | Rust crate `feature-gate-core` |
| `apps/docs` | `docs` | Docusaurus site |
| `tools/` | — | scripts / generators |

Per-package context: [core-js](packages/core-js/AGENTS.md), [core-web](packages/core-web/AGENTS.md), [core-rs](packages/core-rs/AGENTS.md).

## Commands (run from the root)

| Task | Command |
|------|---------|
| Install | `npm install` |
| List projects | `npx nx show projects` |
| Test one project | `npx nx test core-js` |
| Test everything | `npm test` |
| Test only what changed | `npm run test:affected` (`origin/main` to `HEAD`, project-level) |
| Build / lint | `npm run build` / `npm run lint` |

## Conventions

- Each package has its own `biome.json`. There is no root biome config.
- `core-rs` targets wrap cargo with `--all-features`; clippy runs with `-D warnings`.
- `docs` `sync-core-js` / `sync-core-web` clone from GitHub, so local docs changes are not picked up by the docs build.
- Workflows live only in `.github/workflows/`, prefixed by project name. See `WORKFLOW_CHANGES.md`.
- Package versions (TypeScript, biome) differ between packages on purpose; don't unify without asking.
