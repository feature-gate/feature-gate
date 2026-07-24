# Contributing to `@feature-gate/core`

Thank you for your interest in contributing. This guide covers everything you need to get started.

## Prerequisites

- Node.js `lts/krypton` (see `.nvmrc` or `engines` in `package.json`)
- npm

## Setup

```bash
git clone https://github.com/feature-gate/core-js.git
cd core-js
npm install
```

## Development workflow

```bash
npm run build        # compile TypeScript
npm test             # run tests once
npm run test:watch   # run tests in watch mode
npm run check        # lint + format (Biome)
npm run linter-fix   # auto-fix formatting
```

All checks run automatically on every PR via GitHub Actions (CI workflow).

## Code style

This project uses [Biome](https://biomejs.dev/) for linting and formatting.

Key rules (from `biome.json`):
- 2-space indent, single quotes, trailing commas, 120-character line width
- Run `npm run check` before pushing — CI will fail if there are violations

## Project structure

```
src/
  index.ts          # public exports
  types.ts          # shared interfaces (FeatureContext, etc.)
  providers/
    base.ts         # abstract base provider
    mock.ts         # in-memory provider for testing
    statsig.ts      # Statsig provider
    unleash.ts      # Unleash provider
tests/
```

## Adding a new provider

1. Extend the base class in `src/providers/base.ts`
2. Implement `isEnabled` and `getConfig` (sync and async variants)
3. Export from `src/index.ts`
4. Add tests under `tests/`

## Commit messages and releases

This project uses [semantic-release](https://semantic-release.io/) to automate versioning and publishing. **Your commit message determines the version bump.**

| Prefix | Example | Version bump |
|--------|---------|--------------|
| `fix:` | `fix: handle null userId` | patch — `0.1.0 → 0.1.1` |
| `feat:` | `feat: add LaunchDarkly provider` | minor — `0.1.0 → 0.2.0` |
| `feat!:` or `BREAKING CHANGE:` in footer | `feat!: rename isEnabled to checkFlag` | major — `0.1.0 → 1.0.0` |
| `chore:`, `docs:`, `test:`, `refactor:` | `docs: update README` | no release |

Commits that do not match any release prefix are ignored by the release pipeline — they are merged but do not trigger a version bump.

### How a release works

When a commit lands on `main`:

1. The Release workflow runs `npx semantic-release`
2. `@semantic-release/commit-analyzer` reads commit messages since the last release
3. The highest bump wins (major > minor > patch)
4. `CHANGELOG.md` and `package.json` are updated and committed back with `chore(release): x.y.z [skip ci]`
5. A GitHub Release is created and the package is published to npm

The `[skip ci]` suffix prevents the release commit from triggering another CI run.

> **Tip:** use `fix:`, `feat:`, or `feat!:` only for changes that users of the package will notice. Internal cleanup belongs in `chore:` or `refactor:`.

## Pull requests

- Keep PRs focused — one feature or fix per PR
- Make sure `npm run check` and `npm test` pass locally before opening a PR
- Write a clear description: what changed and why
- Reference any related issues with `Closes #123`

## Reporting issues

Open an issue on GitHub. Include:
- What you expected to happen
- What actually happened
- A minimal reproduction if possible

## License

By contributing you agree that your changes will be released under the [MIT License](LICENSE).
