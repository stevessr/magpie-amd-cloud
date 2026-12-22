---
name: sync-docs
description: >-
  Use this skill when updating, reorganizing, or auditing README.md,
  README.en.md, and CHANGELOG.md in magpie-amd-cloud after code, model, quota,
  or release changes.
---

# Sync Bilingual Documentation

Keep `README.md`, `README.en.md`, and `CHANGELOG.md` accurate, deduplicated, and strictly aligned with the codebase.

## Steps

1. **Read source of truth** before editing any doc:
   - `package.json` (`version`, `license`, `magpie.maxConcurrency`, `files`)
   - `lib/platform.mjs` (`PLUGIN_VERSION`, API URLs)
   - `lib/catalog.mjs` (`FALLBACK_MODELS`, `LAB_FALLBACK_MODELS`, `DECISION_FALLBACK_MODELS`, `DECISION_CONTEXT`)
   - `lib/usage.mjs` and `lib/points.mjs` (quota window units, header names, ledger filename)
   - `index.mjs` (caching TTL, `Retry-After` handling, System One routing)
   - `test/amd-cloud.test.mjs` (exact test count)

2. **Update `README.md` and `README.en.md` together**:
   - Maintain identical `#` / `##` / `###` heading hierarchy across both files.
   - Keep model tables, `pts/M` pricing units, token-accounting caveats (TokenLab vs China `completion_tokens`), System One limits, and site-difference notes synchronized.
   - Do not repeat transient personal dates (such as a specific account's cycle expiry date) as universal rules.
   - Keep the unit test count matching actual `node --test` output.

3. **Update `CHANGELOG.md`**:
   - Group entries under `### Added`, `### Changed`, and `### Fixed`.
   - Ensure release dates are strictly monotonic (newest at top) and match git history / `package.json` `"version"`.

4. **Verify**:
   - Run `node --test test/amd-cloud.test.mjs` and confirm all tests pass.
   - Compare heading counts and levels between `README.md` and `README.en.md`:
     `diff -u <(grep -E '^#{1,3} ' README.md | sed -E 's/^(#+).*/\1/') <(grep -E '^#{1,3} ' README.en.md | sed -E 's/^(#+).*/\1/')`
   - Confirm `"version"` in `package.json`, `PLUGIN_VERSION` in `lib/platform.mjs`, and the top entry in `CHANGELOG.md` match.
