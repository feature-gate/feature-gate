# Workflow changes

Job logic is unchanged. `npm ci` always runs at the repo root.

| File (original) | Changes |
|---|---|
| core-js-ci.yml (core-js ci.yml) | name -> `core-js CI`; added `paths` filter (pull_request and push); `working-directory: packages/core-js` on `npm run check`, `npm test` |
| core-js-release.yml (core-js release.yml) | name -> `core-js Release`; `working-directory: packages/core-js` on build and semantic-release. Trigger still commented out. |
| core-web-test.yml (core-web test.yml) | name -> `core-web build-test`; added `paths` filter; `working-directory: packages/core-web` on lint and test |
| core-rs-test.yml (core-rs test.yml) | name -> `core-rs build-test`; added `paths` filter; `rust-cache` `workspaces: packages/core-rs`; `working-directory: packages/core-rs` on clippy and test |
| docs-gh_pages_deploy.yml (docs gh_pages_deploy.yml) | name -> `docs Deploy ...`; `bun install --frozen-lockfile` -> setup-node + `npm ci` (bun lockfile dropped; setup-bun kept because the build script calls bun); `working-directory: apps/docs` on build; `publish_dir: ./apps/docs/build`. Trigger still commented out. |
| affected.yml (new) | `nx affected -t test --base=origin/main --head=HEAD`, fetch-depth 0, Rust toolchain installed |
