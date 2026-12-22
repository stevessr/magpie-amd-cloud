# magpie-amd-cloud

[English](README.en.md) | 中文

把 AMD 的**两个免费共享模型 API 站点**接入 [magpie](https://usemagpie.ai/)，变成供应商插件。接入后 Claude Code、Codex、OpenCode 等 Agent 都能通过 magpie 调用 Radeon GPU 上的模型，并在 magpie 内直接查看额度。插件本身零依赖、零构建：一个 OpenCode v1 形式的供应商插件，magpie 直接以文件夹加载。

| 维度 | 国内站 · Radeon Cloud（Token Factory） | 国际站 · TokenLab（AI Notebooks） |
| --- | --- | --- |
| 站点与 API 基址 | `developer.amd.com.cn` | `api.tokenlab.amd.com` |
| 供应商 id | `amd-cloud` | `amd-cloud-lab` |
| 模型 id 示例 | `amd-cloud/DeepSeek-V4-Flash` | `amd-cloud-lab/DeepSeek-V4-Flash` |
| API Key 与有效期 | `rc-` + 48 位十六进制 | `tl-` 前缀，随 30 天接入期有效 |
| 额度来源与周期 | `GET /v1/usage`，24h 滚动 pts | 响应头 `x-ratelimit-*` + 本地 `usage.cost`，30 天 10 pts 总量 |
| 限流 | 每密钥 30 RPM / 8 并发；每账户 20 RPM | 全账号按模型 20 RPM（插件沿用 8 并发） |
| 决策模型（System One） | `Clef` / `d3` / `d3-flash`（`/v1/systemone`） | `Clef` / `d3` / `d3-flash`（`/v1/systemone`） |

## 快速开始

### 1. 安装插件

```sh
magpie plugin add /path/to/magpie-amd-cloud   # 文件夹就地加载
```

### 2. 接入国内站 amd-cloud

前置条件：已过审的 AMD Radeon Cloud 账户（待审核账户不会签发 API 密钥）。

1. **获取 key**：登录 [Radeon Cloud 控制台](https://developer.amd.com.cn/radeon/tokenfactory)，首次打开 Token Factory 或启动实例时会自动签发；key 显示在模型详情对话框和 Profile 页面，形如 `rc-` + 48 位十六进制。
2. **登录并验证**：
   ```sh
   magpie plugin login amd-cloud     # 粘贴 rc-… key
   magpie provider test amd-cloud    # 每个模型发一个很小的请求
   magpie quota                      # 查看点数窗口
   ```

### 3. 接入国际站 amd-cloud-lab

前置条件：[AMD AI Developer Program](https://developer.amd.com/)（国际站）账号，能登录 [notebooks.amd.com/tokenlab](https://notebooks.amd.com/tokenlab)。

1. **获取 key**：通过 AMD 企业 SSO 登录控制台，在 "Your API key" 区签发 `tl-` 前缀 API key。key 随 30 天接入期有效；过期或被 Regenerate 后 magpie 会标记 401，重新签发并再次登录即可。
2. **登录并验证**：
   ```sh
   magpie plugin login amd-cloud-lab     # 粘贴 tl-… key
   magpie provider test amd-cloud-lab    # 可选：小请求验证
   ```

两站可以同时登录、同时使用，模型 id 不冲突；用多把 key 重复登录即可添加多账号。

## 接入后的体验

- **插件 → 已安装 & 供应商行**：显示 AMD Cloud 卡片（图标、版本），每个站点一行：`amd-cloud (AMD Cloud, N models)  signed in` / `amd-cloud-lab (AMD Cloud Lab, N models)  signed in`。
- **动态模型目录与缓存**：从各站点的 `GET /v1/models` 读取模型。每个站点、每把 API key 在同一插件进程内最多每 60 秒刷新一次，并发查询共用一次请求；收到 HTTP 429 后至少等待 60 秒或更长的 `Retry-After`，期间使用上一次成功的目录（无成功记录时回退到静态列表）。对话与用量查询不受目录冷却影响。
- **额度视图与网关接口**：在账号额度卡片、`magpie quota` 及网关 `GET /v1/magpie/quotas` 中暴露相同的额度信息（见「额度与计费口径」）。
- **System One 分类器**：两站的 `Clef` / `d3` / `d3-flash` 自动对 Agent 隐藏，仅作为路由组分类器使用（见「决策模型（System One）」）。
- **原生故障切换**：401 自动标记账号需要重登，429/5xx 自动故障切换到其他账号或模型，均为 magpie 原生行为。

## 模型目录

`GET /v1/models` 是实时权威来源；语音（`audio`）、文档解析（`ocr`）等非聊天条目会被过滤，3 个决策模型（`Clef` / `d3` / `d3-flash`）会被保留并标 `decides: true`。

### 国内站 amd-cloud

2026-11-29 与实时目录对账：共 14 个条目（11 个聊天模型 + 3 个决策模型）。

| 模型 | 上下文 | 图像输入 | pts/M（输入 / 输出） |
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

推理档位（`reasoning_effort` → magpie `variants`，在模型选择器中切换）：`DeepSeek-V4-Flash` 六档（`minimal`→`max`，默认不思考）；`Qwen3.8-Flash-Next` 四档（`none` / `low` / `medium` / `xhigh`，**默认 `xhigh` 思考**），其中 `medium`、`low` 已实测接受。其余模型按目录元信息映射，目录暂不提供档位信息。

### 国际站 amd-cloud-lab

2026-11-13 与控制台对账：共 10 个条目（7 个聊天模型 + 3 个决策模型）。

| 模型 | 上下文 | 图像输入 | pts/M（输入 / 输出 / 缓存读） |
| --- | --- | --- | --- |
| DeepSeek-V4-Flash | 1,048,576 | ❌ | 0.14 / 0.28 / 0.0028 |
| DeepSeek-V4.1-Flash | 1,048,576 | ✅ | 0.28 / 0.56 / 0.0056 |
| Gemma-4-31B-IT | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| Qwen3.8-27B | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| MiniCPM-V-4.7-1B | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| MiniCPM-V-4.7-35B-A3B | 262,144 | ✅ | 0.035 / 0.07 / 0.0007 |
| MiniCPM5-2B | 131,072 | ❌ | 0.035 / 0.07 / 0.0007 |

- 实时目录无 `pricing` 字段，价目全部来自控制台逐卡确认的静态表，与国内站同模型完全一致。
- 控制台显示名带的 `0731` / `1017` 是构建版本后缀，API id 不含。
- `DeepSeek-V4-Flash` 在国际站目录中声明了 `reasoning_effort`（国内站目录未列），档位映射同上。
- 相比国内站，国际站**没有** `GLM-5.3-Flash`、`MiMo-V2.6-Flash`、`Hy4-flash` 和 `Qwen3.8-Flash-Next`。

## 决策模型（System One）

两站各带 3 个**决策模型**：`Clef`、`d3`（更准）、`d3-flash`（更快）。它们不聊天，只回答「多选、是/否、打分」这类类型化问题。AMD 的 `/v1/models` 将其标为 `output: ["decision"]`，magpie 把这套协议称为 System One（TypeSafe 决策 API，与 vLLM 的 `/v1/systemone` 一致）。

- 插件在 `config` 中为供应商声明 `decide: true`，并为这 3 个模型标记 `decides: true`。
- magpie 将其作为**路由组分类器**并对 Agent 隐藏；发给它们的对话请求会被网关拒绝（`only decides`）。
- 分类问题通过 `POST {baseURL}/systemone` 发出：请求体 `{"model","questions","state"}`，响应体 `{"model","answers":{…}}`（每个问题含 `choice` / `noul` / `score`、`probabilities`、`confidence`），插件原样转发、不改写。
- 单次请求上限：64 个问题、每个 `choice` 26 个选项、每个 `score` 10 档；每个问题只读 1 个 token，速度快、省点数。

在 magpie 里这样配置（设置 › 模型 › 路由，或 CLI）：

```sh
magpie group set coding classifier=amd-cloud/d3-flash effort=auto
magpie group rule add coding use=amd-cloud/DeepSeek-V4-Flash intent="改代码、跑测试、修 bug"
magpie group rule add coding use=amd-cloud/Qwen3.8-27B intent="解释概念、查资料"
```

国际站把前缀 `amd-cloud` 换成 `amd-cloud-lab` 即可。

说明：

- 决策模型与聊天模型**共用账户点数额度**（国内站为 24h 滚动周期，国际站为 30 天周期总量）：按目录价 `$0.035/M`（`0.035 pts/M`）输入计点、输出不计，额度用尽同样返回 429。
- 不要将它们写进 Agent 的模型选择（会被 `only decides` 拒绝）；未配置 `classifier=` 的路由组不会调用它们。

## 额度与计费口径

### 国内站 amd-cloud

- 插件实际调用 Model API 主机的 `GET /v1/usage`；文档中写的 Platform API `/api/profile/model-usage` 不接受 API 密钥（实测 401，仅浏览器会话可用）。
- 「每日」配额实为 **24h 滚动周期**（`daily_reset_timezone: null`）：从本周期首次计费起 24 小时后重置，而非固定零点。
- 额度卡片显示「点数（24h 滚动）」窗口（已用百分比、`已用 / 上限 pts`、重置倒计时）以及组织 ID（`oneclick-org-…`）。

### 国际站 amd-cloud-lab

国际站无用量查询端点（`/v1/usage` 实测 404），额度槽位显示以下两部分：

- **官方剩余**：每个对话响应头都携带 `x-ratelimit-remaining-user-budget-usd` 等限流头，插件抓取并显示 `剩余 / 10 pts` 及周期重置时刻——这是包含装插件前消耗的服务端真值。
- **本地预估**：插件从每次聊天与 `/v1/systemone` 响应的 `usage.cost` 自行累计，持久化写入 magpie 配置目录，作为对账参考附在说明中。

**30 天 Points 生命周期**（2026-11-13 控制台 FAQ 实录）：

- 10 pts 覆盖整个 30 天接入期，**不是每日重置**；用完即停服直到重置，无付费通道。
- **Extend by 15 days**：只延长接入期、不加 points，每个周期限用一次；仅当前周期**最后 5 天内**可申请。
- **Request more points**：再申请一份 10 pts；仅到期前**最后 7 天内**，或剩余 points **≤ 2** 时可申请。
- 续期只能网页操作（无 API），用量明细（`Points by model` / `Points history`）与续期按钮都在 [TokenLab 个人页](https://notebooks.amd.com/profile)。
- 控制台模型卡片上的「X% used」**不是**本账号用量（页面未解释含义），勿作额度参考。

### 单位与价格口径

- 两站均将额度数字称为 **pts（点数）**，官方明示这是免费服务的配额计量而非真实费用；国内站 API 字段名为 `daily_cost_*_usd`，数值与 pts 一致（`1 pt ≡ 1 名义美元`），插件统一按 pts 展示。
- **token 口径差异**：TokenLab 的 `completion_tokens` **已包含** reasoning，计费按 `completion × 输出价`；这与国内站 `completion_tokens` **不含** reasoning、按 `(completion + reasoning) × 输出价` 的语义相反。
- **价格来源与校验**：models.dev 与 magpie 的 `cost` 均为「每百万 token 美元」。本插件把 AMD 目录每 token 价 `× 1e6` 换算，并已用国内站 `/v1/usage` 与 TokenLab `usage.cost` 逐位核验。models.dev 的 `amd` 条目价格全为 0（未维护），其 `deepseek` 下同名模型是 DeepSeek 官方 API 价（`$0.15/$0.60`），均以 AMD 目录为准。

## 行为差异与已知约束

- **网关会重建请求体**：共享端点只接受固定字段（`temperature`、`max_tokens`、`top_p`、`tools` 等）；`stop`、`seed`、`top_k`、`logit_bias` 等会被**静默丢弃**，不报错也不生效。
- **`Qwen3.8-Flash-Next` 的消息与思考默认值**：`system` 消息只能放第一条、只能有一条，角色名必须是 `system`（不能用 `developer`）；不传 `reasoning_effort` 时默认思考（`xhigh`），关闭需显式选择 `none` 档。DeepSeek 系无此限制。
- **仅支持 chat completions 与 `/v1/systemone`**：共享端点没有 `/v1/responses`、embeddings 或图像生成。
- **超时**：非流式请求最长 10 分钟；流式按两个分片之间的间隔计 10 分钟。
- **限流**：国内站每密钥 30 RPM / 8 并发（插件 `maxConcurrency: 8`）、每账户 20 RPM（`/v1/usage` 的 `rpm_limit`），另有滚动周期花费上限；国际站全账号按模型 20 RPM（并发上限未公布，插件沿用 8）。429 带 `Retry-After`，magpie 自动故障转移。
- **单模型共享并发上限**：部分模型有独立共享并发上限（如 `GLM-5.3-Flash` 为 32），打满时返回 `model_concurrency_rate_limit_exceeded`——换模型即可，并非账号被限流。
- **未知模型**：目录外的模型名会由网关直接返回 `400` 拒绝，请求不会到达后端。

## 故障排查

| 现象 | 原因与处理 |
| --- | --- |
| 额度显示「账户尚未签发 API 密钥」 | 账户还没有 key：去控制台 Token Factory / Profile 页生成 |
| 403 `account_not_verified` | 账户还在审核；过审前不发 key |
| 401 / 提示重新登录（`amd-cloud`） | key 无效或已被轮换（控制台重新签发会立刻作废旧 key），重新 `magpie plugin login amd-cloud` |
| 401（`amd-cloud-lab`） | **key 随 30 天接入期到期**，或已被 Regenerate：到 [notebooks.amd.com/tokenlab](https://notebooks.amd.com/tokenlab) 重新生成，再 `magpie plugin login amd-cloud-lab` |
| lab 请求 402/403 | Points 用尽（30 天周期总量，用完停服）或权限不足：到 [个人页](https://notebooks.amd.com/profile) 看余额；到期前最后 7 天（或剩余 ≤ 2 pts）可申请 more points |
| 频繁 429 | 先看 `code`：`model_concurrency_rate_limit_exceeded` = 该模型共享并发满，换个模型；`token_*`/`ip_*` = 密钥或 IP 的 RPM/并发限制；配置多把 key 可让 magpie 分流 |
| `Requested model … not supported` | 模型名不在共享目录里；用 `magpie plugin` 查看本插件实际拉到的列表 |

## 隐私与安全

- API key 保存在 magpie 配置目录的 `plugin-auth.json`（权限 `600`）；TokenLab 本地额度/消耗账本保存在 magpie 配置目录的 `magpie-amd-cloud-points.json`。
- 插件只把请求发往两个官方域名：`developer.amd.com.cn` 与 `api.tokenlab.amd.com`。它能看到的内容仅限于发给供应商的请求本身（对话、工具及其结果），不会额外记录或上传。

## 开发

```sh
node --test test/amd-cloud.test.mjs   # 43 个单测（CI 覆盖 Node 20/22/24 与 Bun）
```

沙箱验证（不碰真实 magpie 配置）：

```sh
sb=$(mktemp -d)
m() { env HOME=$sb XDG_CONFIG_HOME=$sb/.config XDG_CACHE_HOME=$sb/.cache USERPROFILE=$sb MAGPIE_ADDR=127.0.0.1:3499 MAGPIE_PLUGIN_MARKET=off magpie "$@"; }
m plugin add /path/to/magpie-amd-cloud
m plugin --json
```

### 假设与待实测项

- `limit.output = 16384` 为保守假设，官方未公布各模型最大输出 token 数。
- 推理档位：`DeepSeek-V4-Flash` 的 `medium`、`Qwen3.8-Flash-Next` 的 `low` 已实测接受（2026-11-01）；其余档位按官方模型页登记，未逐一实测。
- 静态兜底仅收录文档/控制台确认的模型（国内站 2 个聊天 + 3 个决策，国际站 7 个聊天 + 3 个决策）；其余模型登录后由实时目录提供。
- 决策模型目录中 `context` 为 0（未知），插件按公开模型卡单题上限保守填 `32,768`；2026-11-29 因当日额度用尽（HTTP 429）未能抓取真实 `/v1/systemone` 响应，待恢复后补回归验证。
- 国际站决策模型价目（`$0.035/M` 输入、输出 0）沿用国内站目录，未在 TokenLab 控制台逐项核对。
- 国际站 points 精确换算公式未公布（仅定性说明按 token 与模型费率计）；并发上限数字未公布。

## 许可证

Apache-2.0
