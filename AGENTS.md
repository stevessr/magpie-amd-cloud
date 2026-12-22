# AGENTS.md

Repository rules for AI coding agents working on `magpie-amd-cloud`.

## Project Overview

`magpie-amd-cloud` is a zero-dependency, zero-build ESM OpenCode v1 provider plugin for [magpie](https://usemagpie.ai/). It exposes two AMD free shared Model API providers from one package:

- `amd-cloud`: China · Radeon Cloud / Token Factory (`developer.amd.com.cn`)
- `amd-cloud-lab`: International · TokenLab / AI Notebooks (`api.tokenlab.amd.com`)

## Architecture Map

- `index.mjs` — Plugin entrypoint. Exports **only** `AmdCloudPlugin` and `AmdCloudLabPlugin` via `makePlugin`.
- `lib/platform.mjs` — Official API base URLs, `PLUGIN_VERSION`, `USER_AGENT`, and `fetchJSON`.
- `lib/catalog.mjs` — `GET /v1/models` mapping (`catalogToModels`, `entryToModel`, `isChatModel`, `isDecisionModel`, `perMillion`) and static fallback tables (`DECISION_FALLBACK_MODELS`, `FALLBACK_MODELS`, `LAB_FALLBACK_MODELS`).
- `lib/usage.mjs` — China `GET /v1/usage` response → magpie rolling quota window (`usageToMagpie`).
- `lib/points.mjs` — TokenLab server-side `x-ratelimit-*-user-budget-usd` header tracking and local `usage.cost` JSON ledger (`magpie-amd-cloud-points.json`).
- `test/amd-cloud.test.mjs` — 43 unit tests using Node's built-in `node:test` and `node:assert/strict` (stubbed `globalThis.fetch`).

## Hard Invariants & Pitfalls

1. **Entrypoint exports**: Never export helper functions from `index.mjs`. magpie invokes every exported function in the entrypoint as a plugin; keep helpers in `lib/`.
2. **Zero deps / ESM / Node + Bun**: No runtime dependencies, no build step, `.mjs` files only. Changes must pass on Node 20, 22, 24, and Bun (see `.github/workflows/ci.yml`).
3. **`globalThis.fetch` inside `loader` wrappers**: Inside custom `fetch` wrappers returned by `loader` (such as `labFetch`), always call `globalThis.fetch(...)`, never bare `fetch(...)`. Calling bare `fetch` recurses into itself in the host and causes stack-overflow 502 errors.
4. **System One decision models (`Clef` / `d3` / `d3-flash`)**:
   - Declare `cfg.provider[provider].decide ??= true` (respect explicit `false` from user config).
   - Set `decides: true`, `limit.output: 0`, and `limit.context: DECISION_CONTEXT` (`32768` when catalog reports `0`).
   - Always `delete model.modalities` for decision models; magpie's `pluginTalks` drops models whose output modalities exclude `text`/`image`/`video`.
5. **Non-destructive config & catalog merging**:
   - Use `??=` in `config` hooks so user overrides in `plugins.json` are preserved.
   - Preserve `base.cost` when a catalog entry omits `pricing` (TokenLab does not return `pricing`).
   - Treat `null` and `undefined` as absent (`num(null) === null`), never as `0`.
6. **Version & packaging sync**:
   - Keep `PLUGIN_VERSION` in `lib/platform.mjs` identical to `"version"` in `package.json`.
   - Keep `package.json` `"files"` scoped to runtime and user-facing docs; do not add `AGENTS.md` or `.agents/`.
7. **Bilingual documentation sync**:
   - Keep `README.md` (Chinese) and `README.en.md` (English) structurally aligned with identical heading hierarchy and synchronized technical facts.
   - Record user-facing changes in `CHANGELOG.md` using `Added` / `Changed` / `Fixed` sections.

## Verification

```sh
node --test test/amd-cloud.test.mjs
```

If Bun is installed, also run:

```sh
bun test || node --test test/amd-cloud.test.mjs
```
