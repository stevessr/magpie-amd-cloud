---
name: update-models
description: >-
  Use this skill when adding, removing, or repricing models, or updating static
  fallback catalogs and System One decision models for amd-cloud or
  amd-cloud-lab in magpie-amd-cloud.
---

# Update Model Catalogs & Fallbacks

Safely update fallback tables, unit tests, and bilingual docs whenever AMD Radeon Cloud or TokenLab changes its model lineup or pricing.

## Steps

1. **Normalize model metadata**:
   - Convert AMD per-token USD prices to per-million `pts/M` (`× 1e6`, matching `perMillion` in `lib/catalog.mjs`).
   - Vision models: set `modalities: { input: ["text", "image"] }`. Text-only models: omit `modalities`.
   - Decision models (System One): set `decides: true`, `limit: { context: DECISION_CONTEXT, output: 0 }`, and omit `modalities`.
   - Record `variants` only for models with documented `reasoning_effort` levels.
   - Do not set `free: true` on fallback entries unless the site stops deducting quota points for them.

2. **Update `lib/catalog.mjs`**:
   - Edit `DECISION_FALLBACK_MODELS`, `FALLBACK_MODELS` (China), and/or `LAB_FALLBACK_MODELS` (International).
   - Keep `entryToModel` preserving `base.cost` when live catalog entries omit `pricing` (TokenLab behavior).

3. **Update `test/amd-cloud.test.mjs`**:
   - Update fallback model count assertions (`factory produces two providers...`).
   - Update exact model ID lists, pricing, modality, and `decides` assertions for affected models.

4. **Sync documentation**:
   - Update the China / International model tables, site-difference list, and static fallback counts in both `README.md` and `README.en.md`.
   - Record the change under the next release section in `CHANGELOG.md`.

5. **Verify**:
   - Run `node --test test/amd-cloud.test.mjs` and confirm all tests pass.
   - Confirm heading parity between `README.md` and `README.en.md` if sections changed.
