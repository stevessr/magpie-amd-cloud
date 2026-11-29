# Changelog

## 0.2.0 - 2026-11-29

- Adds support for AMD Radeon Cloud's **decision models** (System One) on both sites: `Clef`, `d3`, `d3-flash`.
- The provider now declares `decide: true`; these models carry `decides: true`, so magpie offers them as a routing group's classifier, hides them from agents and refuses chat sent to them.
- The catalog mapping keeps entries whose output modality is `decision` instead of dropping them. They get `limit.output = 0` and a conservative 32,768-token context (the catalog reports 0, i.e. unknown).
- Both static fallback tables include the three decision models, so a classifier stays selectable when `GET /v1/models` is unreachable.
- `amd-cloud-lab` records `usage.cost` from `/v1/systemone` answers in its local points estimate, as it already did for chat.
- User-Agent now reports `magpie-amd-cloud/0.2.0`.

## 0.1.0 - 2026-11-13

- Initial release of `magpie-amd-cloud`.
- Adds two providers in one plugin: `amd-cloud` (AMD Radeon Cloud, CN) and `amd-cloud-lab` (AMD TokenLab, international).
- API key sign-in for both sites, live chat-model catalog fetch with static fallbacks, direct OpenAI-compatible chat completions.
- CN site: rolling 24h quota window via `/v1/usage` with pts display.
- International site: local point-consumption estimate from response `usage.cost`, profile-page guidance for authoritative balance and renewal.
- Zero runtime dependencies; Node test suite included.
