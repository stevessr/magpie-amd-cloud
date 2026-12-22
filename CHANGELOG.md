# Changelog

## 0.2.0 - 2026-12-21

### Added
- Support for AMD Radeon Cloud **decision models** (System One) on both sites: `Clef`, `d3`, and `d3-flash`.
- Providers now declare `decide: true`; decision models carry `decides: true`, so magpie offers them as a routing group's classifier, hides them from agents, and refuses chat sent to them.
- Catalog mapping keeps entries whose output modality is `decision` instead of dropping them, setting `limit.output = 0` and a conservative `32,768`-token context (the catalog reports `0`, i.e. unknown).
- Both static fallback tables include the three decision models so classifiers stay selectable when `GET /v1/models` is unreachable.
- `amd-cloud-lab` records `usage.cost` from `/v1/systemone` answers in its local points estimate, matching chat handling.

### Changed
- `User-Agent` now reports `magpie-amd-cloud/0.2.0`.
- Merged upstream `0.1.1` changes (TokenLab `x-ratelimit` header quota tracking and model catalog caching).

## 0.1.1 - 2026-12-04

### Added
- International site (TokenLab): capture server-side rate-limit headers (`x-ratelimit-*-user-budget-usd`) from every chat response — streaming and non-streaming — and persist them per account. The quota window now shows the **official remaining points** (including usage before plugin installation) with the period reset time; the local `usage.cost` estimate remains as a cross-check in the note.
- Model catalog caching with 60s TTL, coalesced in-flight refreshes, and `Retry-After` honoring (PR #1 by @Ethereal49).

### Changed
- Switched license from MIT to Apache-2.0.
- Updated the `amd-cloud-lab` usage error hint to cover only web-only actions: renewal and per-call history (`Points history`).

### Fixed
- Rounding bug that zeroed out tiny percentages (`used` below `0.005%`); percentages now keep 4 decimal places.
- `num(null)` coercion that could record a missing `remaining` header as `0`.
- `labFetch` now resolves `input.url` when the host passes a `Request` object instead of a URL string.

## 0.1.0 - 2026-11-13

### Added
- Initial release of `magpie-amd-cloud`.
- Two providers in one plugin: `amd-cloud` (AMD Radeon Cloud, China) and `amd-cloud-lab` (AMD TokenLab, International).
- API key sign-in for both sites, live chat-model catalog fetch with static fallbacks, and direct OpenAI-compatible chat completions.
- China site: rolling 24h quota window via `/v1/usage` displayed in `pts`.
- International site: local point-consumption estimate from response `usage.cost`, with profile-page guidance for authoritative balance and renewal.
- Zero runtime dependencies; Node test suite included.
