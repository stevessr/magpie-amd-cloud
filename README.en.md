# magpie-amd-cloud

English | [中文](README.md)

Connect AMD's **two free shared Model API sites** to [magpie](https://usemagpie.ai/) as a provider plugin. Once connected, Claude Code, Codex, OpenCode, and other agents can call Radeon GPU models through magpie with quota visible right inside magpie. Zero runtime dependencies, zero build step: a plain OpenCode v1 provider plugin loaded directly from a folder.

| Dimension | China · Radeon Cloud (Token Factory) | International · TokenLab (AI Notebooks) |
| --- | --- | --- |
| Site & API base | `developer.amd.com.cn` | `api.tokenlab.amd.com` |
| Provider id | `amd-cloud` | `amd-cloud-lab` |
| Model id example | `amd-cloud/DeepSeek-V4-Flash` | `amd-cloud-lab/DeepSeek-V4-Flash` |
| API key & validity | `rc-` + 48 hex chars | `tl-` prefix, valid for 30-day access period |
| Quota source & cycle | `GET /v1/usage`, 24h rolling pts | Response headers `x-ratelimit-*` + local `usage.cost`, 30-day 10 pts total |
| Rate limits | 30 RPM / 8 concurrent per key; 20 RPM per account | 20 RPM whole-account per model (plugin uses 8 concurrent) |
| Decision models (System One) | `Clef` / `d3` / `d3-flash` (`/v1/systemone`) | `Clef` / `d3` / `d3-flash` (`/v1/systemone`) |

## Quick Start

### 1. Install the plugin

```sh
magpie plugin add /path/to/magpie-amd-cloud   # loaded in place from the folder
```

### 2. Connect China (amd-cloud)

Prerequisite: a verified AMD Radeon Cloud account (pending accounts are not issued API keys).

1. **Get a key**: sign in to the [Radeon Cloud console](https://developer.amd.com.cn/radeon/tokenfactory); a key is issued automatically the first time you open Token Factory or launch an instance. Shown in the model details dialog and your Profile page, shaped like `rc-` + 48 hex chars.
2. **Sign in and verify**:
   ```sh
   magpie plugin login amd-cloud     # paste the rc-… key
   magpie provider test amd-cloud    # one tiny request per model
   magpie quota                      # check the points window
   ```

### 3. Connect International (amd-cloud-lab)

Prerequisite: an [AMD AI Developer Program](https://developer.amd.com/) account that can sign in to [notebooks.amd.com/tokenlab](https://notebooks.amd.com/tokenlab).

1. **Get a key**: sign in via AMD corporate SSO and issue a `tl-` API key in the "Your API key" section. Keys last for the 30-day access period; after expiry or Regenerate, magpie marks 401 — generate a new key and sign in again.
2. **Sign in and verify**:
   ```sh
   magpie plugin login amd-cloud-lab     # paste the tl-… key
   magpie provider test amd-cloud-lab    # optional: one tiny request
   ```

Both sites can be signed in and used simultaneously with no model id collisions; logging in again with additional keys adds multiple accounts.

## What You Get

- **Plugins → Installed & Provider rows**: shows an AMD Cloud card (icon, version) and one row per site: `amd-cloud (AMD Cloud, N models)  signed in` / `amd-cloud-lab (AMD Cloud Lab, N models)  signed in`.
- **Dynamic model catalog & caching**: reads `GET /v1/models` from each site. Refreshes at most once every 60 seconds per site and key per plugin process; concurrent lookups share one request. After HTTP 429, waits at least 60 seconds or the longer `Retry-After`, serving the last successful catalog (or static fallback if none exists). Chat and usage requests are unaffected by catalog cooldown.
- **Quota UI & Gateway**: exposes the same quota information in account quota cards, `magpie quota`, and gateway `GET /v1/magpie/quotas` (see "Quota & Billing").
- **System One classifiers**: `Clef` / `d3` / `d3-flash` are hidden from agents and offered only as routing group classifiers (see "Decision Models (System One)").
- **Native failover**: 401 marks the account for re-login and 429/5xx fail over to other accounts or models natively inside magpie.

## Models

`GET /v1/models` is the live source of truth. Non-chat entries (`audio`, `ocr`) are filtered out, while the three decision models (`Clef`, `d3`, `d3-flash`) are kept and marked `decides: true`.

### China (amd-cloud)

Reconciled with the live catalog on 2026-11-29: 14 entries (11 chat models + 3 decision models).

| Model | Context | Image input | pts/M (in / out) |
| --- | --- | --- | --- |
| DeepSeek-V4.1-Flash | 1,048,576 | ✅ | 0.28 / 0.56 |
| DeepSeek-V4-Flash | 1,048,576 | ❌ | 0.14 / 0.28 |
| GLM-5.3-Flash | 262,144 | ❌ | 0.28 / 0.56 |
| MiMo-V2.6-Flash | 1,048,576 | ✅ | 0.14 / 0.28 |
| Hy4-flash | 1,048,320 | ✅ | 0.14 / 0.28 |
| Qwen3.8-Flash-Next | 262,144 | ✅ | 0.14 / 0.28 |
| Qwen3.8-27B | 262,144 | ✅ | 0.035 / 0.07 |
| Gemma-4-31B-IT | 262,144 | ✅ | 0.035 / 0.07 |
| MiniCPM-V-4.7-1B | 262,144 | ✅ | 0.035 / 0.07 |
| MiniCPM-V-4.7-35B-A3B | 262,144 | ✅ | 0.035 / 0.07 |
| MiniCPM5-2B | 131,072 | ❌ | 0.035 / 0.07 |

Effort levels (`reasoning_effort` → magpie `variants`, switchable in the model picker): `DeepSeek-V4-Flash` has six (`minimal`→`max`, no thinking by default); `Qwen3.8-Flash-Next` has four (`none` / `low` / `medium` / `xhigh`, **thinking on by default at `xhigh`**), with `medium` and `low` verified accepted. Remaining models are mapped from catalog metadata (the catalog carries no effort metadata for them).

### International (amd-cloud-lab)

Reconciled with the console on 2026-11-13: 10 entries (7 chat models + 3 decision models).

| Model | Context | Image input | pts/M (in / out / cache-read) |
| --- | --- | --- | --- |
| DeepSeek-V4-Flash | 1,048,576 | ❌ | 0.14 / 0.28 / 0.0028 |
| DeepSeek-V4.1-Flash | 1,048,576 | ✅ | 0.28 / 0.56 / 0.0056 |
| Gemma-4-31B-IT | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| Qwen3.8-27B | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| MiniCPM-V-4.7-1B | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| MiniCPM-V-4.7-35B-A3B | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| MiniCPM5-2B | 131,072 | ❌ | 0.035 / 0.07 / 0.0007 |

- The live catalog carries no `pricing` field; all prices above come from the console cards confirmed one by one and match the China site model-for-model.
- The console's `0731` / `1017` display suffixes are build versions absent from API ids.
- Unlike the China catalog, `DeepSeek-V4-Flash` declares `reasoning_effort` here; effort mapping is the same.
- Compared with the China site, International does **not** include `GLM-5.3-Flash`, `MiMo-V2.6-Flash`, `Hy4-flash`, or `Qwen3.8-Flash-Next`.

## Decision Models (System One)

Each site serves three **decision models**: `Clef`, `d3` (more accurate), and `d3-flash` (faster). They do not chat — they answer typed questions (multiple choice, yes/no, score) about a state. AMD's `/v1/models` lists them with `output: ["decision"]`; magpie calls this protocol System One (TypeSafe's decision API, matching vLLM's `/v1/systemone`).

- The plugin sets `decide: true` on the providers in `config` and `decides: true` on these three models.
- magpie offers them as a **routing group's classifier** and hides them from agents; chat requests sent to them are refused (`only decides`).
- Classification questions are sent via `POST {baseURL}/systemone` with `{"model","questions","state"}` and answered with `{"model","answers":{…}}` (`choice` / `noul` / `score`, `probabilities`, `confidence`), forwarded unchanged by the plugin.
- Per-request limits: up to 64 questions, 26 options per `choice`, and 10 levels per `score`; each question reads one token, keeping latency and points usage low.

Configure them in magpie's Routing settings (or via CLI):

```sh
magpie group set coding classifier=amd-cloud/d3-flash effort=auto
magpie group rule add coding use=amd-cloud/DeepSeek-V4-Flash intent="change code, run tests, fix a bug"
magpie group rule add coding use=amd-cloud/Qwen3.8-27B intent="explain a concept, look something up"
```

On the international site, replace the `amd-cloud` prefix with `amd-cloud-lab`.

Notes:

- Decision models share the **account's points allowance** with chat models (24h rolling on China, 30-day period total on International): billed at `$0.035/M` (`0.035 pts/M`) input and 0 output, returning 429 once exhausted.
- Do not put them in an agent's model picker (refused with `only decides`); groups without `classifier=` never call them.

## Quota & Billing

### China (amd-cloud)

- The plugin calls `GET /v1/usage` on the Model API host. The documented Platform API `/api/profile/model-usage` rejects API keys with 401 (browser session only).
- The "daily" cap is a **24h rolling period** (`daily_reset_timezone: null`): resets 24 hours after the first billed request of the cycle, not at a fixed midnight.
- The quota card displays a "points (24h rolling)" window (percent used, `used / limit pts`, reset countdown) and the organization ID (`oneclick-org-…`).

### International (amd-cloud-lab)

TokenLab has no usage endpoint (`/v1/usage` returns 404), so the quota slot displays two sources:

- **Official remaining**: every chat response carries `x-ratelimit-remaining-user-budget-usd` and companion headers; the plugin captures them and shows `remaining / 10 pts` plus the period reset time — a server-side truth that includes usage before the plugin was installed.
- **Local estimate**: cumulative `usage.cost` extracted from chat and `/v1/systemone` responses, persisted locally in magpie's config directory and shown in the note as a cross-check.

**30-day Points lifecycle** (console FAQ, recorded 2026-11-13):

- 10 pts cover the entire 30-day access period, **not a daily reset**; once spent, service stops until reset with no paid tier.
- **Extend by 15 days**: extends the access period only (no points), once per cycle; requestable only in the **last 5 days** of the current period.
- **Request more points**: another 10 pts; requestable only in the **last 7 days** before expiry or when remaining points are **≤ 2**.
- Renewal (web-only, no API) and detailed usage (`Points by model` / `Points history`) live on the [TokenLab profile page](https://notebooks.amd.com/profile).
- Each console model card's "X% used" is **not** your account usage (its meaning is unexplained on the page).

### Units & Pricing Notes

- Both sites call these numbers **pts (points)** and state they are free-tier quota tracking, not real charges. China API fields are named `daily_cost_*_usd` but carry the exact same values (`1 pt ≡ 1 nominal USD`), so the plugin displays them as pts.
- **Token accounting difference**: on **TokenLab**, `completion_tokens` already **includes** reasoning and billing is `completion × output price` — the opposite of **China**, where `completion_tokens` **excludes** reasoning and billing is `(completion + reasoning) × output price`.
- **Pricing provenance & verification**: models.dev and magpie both express `cost` as USD per million tokens. The plugin converts AMD's per-token prices `× 1e6` and verified them against China `/v1/usage` and TokenLab `usage.cost`. models.dev's `amd` entry is all 0s (unmaintained), and its `deepseek` entry lists DeepSeek's own API rates (`$0.15/$0.60`) — treat the AMD catalog as authoritative.

## Behavior & Known Limits

- **The gateway rebuilds request bodies**: shared endpoints accept a fixed field set (`temperature`, `max_tokens`, `top_p`, `tools`, …); `stop`, `seed`, `top_k`, `logit_bias`, etc. are **silently dropped** without error.
- **`Qwen3.8-Flash-Next` message & thinking defaults**: accepts only a single `system` message in position 0 with the `system` role (not `developer`); omitting `reasoning_effort` defaults to thinking (`xhigh`) — select the `none` variant to disable. DeepSeek-family models have no such limit.
- **Chat completions and `/v1/systemone` only**: no `/v1/responses`, embeddings, or image generation on shared endpoints.
- **Timeouts**: non-streaming requests cap at 10 minutes; for streaming, the cap applies to the gap between chunks.
- **Rate limits**: China is 30 RPM / 8 concurrent per key (plugin `maxConcurrency: 8`), 20 RPM per account (`rpm_limit` from `/v1/usage`), plus a rolling spend cap; International is 20 RPM whole-account per model (concurrency unpublished, plugin keeps 8). 429 responses carry `Retry-After` and magpie fails over automatically.
- **Per-model shared concurrency cap**: some models enforce their own shared concurrency cap (e.g., 32 for `GLM-5.3-Flash`), returning `model_concurrency_rate_limit_exceeded` when full — switch models, your account is not throttled.
- **Unknown models**: names outside the shared catalog are rejected by the gateway with HTTP `400` before reaching the backend.

## Troubleshooting

| Symptom | Cause & fix |
| --- | --- |
| Quota says "no API key issued" | Generate one in the console (Token Factory / Profile) |
| 403 `account_not_verified` | Account still under review; keys are issued after approval |
| 401 / asked to sign in again (`amd-cloud`) | Key invalid or rotated (re-issuing revokes the old one immediately); run `magpie plugin login amd-cloud` again |
| 401 (`amd-cloud-lab`) | The **30-day access period** elapsed or the key was Regenerated: generate a new one at [notebooks.amd.com/tokenlab](https://notebooks.amd.com/tokenlab) and run `magpie plugin login amd-cloud-lab` again |
| lab 402/403 | Points exhausted (30-day total, service stops) or access missing: check the balance on the [profile page](https://notebooks.amd.com/profile); more points are requestable in the last 7 days (or at ≤ 2 pts remaining) |
| Frequent 429 | Check `code`: `model_concurrency_rate_limit_exceeded` = that model's shared concurrency is full, switch models; `token_*`/`ip_*` = key/IP RPM or concurrency limits; adding multiple keys lets magpie spread the load |
| `Requested model … not supported` | Model not in the shared catalog; check the live list under `magpie plugin` |

## Privacy & Security

- API keys are stored in magpie's config directory (`plugin-auth.json`, mode `600`); TokenLab's local quota/cost ledger is stored in magpie's config directory (`magpie-amd-cloud-points.json`).
- The plugin talks to exactly two official hosts: `developer.amd.com.cn` and `api.tokenlab.amd.com`. It sees only what any request to the vendor sees (conversation, tools, and tool results) and logs or uploads nothing else.

## Development

```sh
node --test test/amd-cloud.test.mjs   # 43 unit tests (CI covers Node 20/22/24 and Bun)
```

Sandbox check (keeps your real magpie config untouched):

```sh
sb=$(mktemp -d)
m() { env HOME=$sb XDG_CONFIG_HOME=$sb/.config XDG_CACHE_HOME=$sb/.cache USERPROFILE=$sb MAGPIE_ADDR=127.0.0.1:3499 MAGPIE_PLUGIN_MARKET=off magpie "$@"; }
m plugin add /path/to/magpie-amd-cloud
m plugin --json
```

### Assumptions to Verify

- `limit.output = 16384` is a conservative guess; max output token counts are not published.
- Effort variants: `DeepSeek-V4-Flash` `medium` and `Qwen3.8-Flash-Next` `low` were verified accepted (2026-11-01); the rest follow official model pages and were not exercised individually.
- Static fallbacks only cover documented/console-verified models (2 chat + 3 decision on China, 7 chat + 3 decision on International); all others come from the live catalog after sign-in.
- Decision models use a conservative `context` of `32,768` from the published per-question cap (the catalog reports 0, unknown); on 2026-11-29 a live `/v1/systemone` response could not be captured (daily allowance exhausted, HTTP 429) and remains to be verified.
- International decision model pricing (`$0.035/M` input, 0 output) follows the China catalog and was not checked card by card in the TokenLab console.
- The exact TokenLab points formula is not published (qualitative: tokens × per-model rate); no concurrency figure is published.

## License

Apache-2.0
