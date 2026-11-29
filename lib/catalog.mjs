// GET /v1/models 目录条目 → magpie/OpenCode Model 的映射。纯函数，便于单测。
//
// Radeon Cloud 的模型目录随时会变（官方明确要求运行时解析、不写死模型名），
// FALLBACK_MODELS 只是拉不到目录时的兜底，字段取自官方文档 2026-11 的当前目录。
// limit.output 为保守假设：官方未公布各模型的最大输出 token 数。
//
// 目录混着两类条目：能对话的聊天模型，和只回答问题的决策模型（System One，
// 输出模态含 "decision"）。决策模型不能当 chat 用，但 magpie 能把它们当路由组
// 的分类器——所以插件保留它们并标 decides: true，而不是像以前那样过滤掉
// （见 isDecisionModel / catalogToModels）。

// 决策模型（System One）：Clef / d3 / d3-flash。它们读 state、按 questions
// 里每个问题的候选给概率，不生成对话文本；magpie 的用法是给路由组当分类器
// （供应商 decide: true + 模型 decides: true），对 agent 隐藏，对话请求被网关
// 直接拒绝，问题经 loader 的 fetch 发往 POST {baseURL}/systemone。
//
// 目录里这些条目的 context_length 是 0（未知）：单题输入上限按公开模型卡的
// 32,768 tokens 保守处理；不生成文本，所以
// limit.output 为 0。价目与低价档一致：$0.035/M 输入、输出不计。
export const DECISION_CONTEXT = 32768

export const DECISION_FALLBACK_MODELS = {
  Clef: {
    name: "Clef",
    limit: { context: DECISION_CONTEXT, output: 0 },
    decides: true,
    cost: { input: 0.035, output: 0 },
  },
  d3: {
    name: "d3",
    limit: { context: DECISION_CONTEXT, output: 0 },
    decides: true,
    cost: { input: 0.035, output: 0 },
  },
  "d3-flash": {
    name: "d3-flash",
    limit: { context: DECISION_CONTEXT, output: 0 },
    decides: true,
    cost: { input: 0.035, output: 0 },
  },
}

export const FALLBACK_MODELS = {
  ...DECISION_FALLBACK_MODELS,
  "DeepSeek-V4-Flash": {
    name: "DeepSeek-V4-Flash",
    limit: { context: 1048576, output: 16384 },
    reasoning: true,
    tool_call: true,
    variants: { minimal: {}, low: {}, medium: {}, high: {}, xhigh: {}, max: {} },
    cost: { input: 0.14, output: 0.28, cache_read: 0.0028 },
  },
  "Qwen3.8-Flash-Next": {
    name: "Qwen3.8-Flash-Next",
    limit: { context: 262144, output: 16384 },
    reasoning: true,
    tool_call: true,
    modalities: { input: ["text", "image"] },
    variants: { none: {}, low: {}, medium: {}, xhigh: {} },
    cost: { input: 0.14, output: 0.28, cache_read: 0.0028 },
  },
}

// 国际站 TokenLab 静态兜底（2026-11-13 与控制台对账：价目同国内站，
// cache_read 三档由用户在控制台逐卡确认）。目录无 pricing 字段，
// cost 全部来自静态表；DeepSeek-V4 目录声明了 reasoning_effort（国内站目录未列）。
export const LAB_FALLBACK_MODELS = {
  ...DECISION_FALLBACK_MODELS,
  "DeepSeek-V4-Flash": {
    name: "DeepSeek-V4-Flash",
    limit: { context: 1048576, output: 16384 },
    reasoning: true,
    tool_call: true,
    variants: { minimal: {}, low: {}, medium: {}, high: {}, xhigh: {}, max: {} },
    cost: { input: 0.14, output: 0.28, cache_read: 0.0028 },
  },
  "DeepSeek-V4.1-Flash": {
    name: "DeepSeek-V4.1-Flash",
    limit: { context: 1048576, output: 16384 },
    reasoning: true,
    tool_call: true,
    modalities: { input: ["text", "image"] },
    cost: { input: 0.28, output: 0.56, cache_read: 0.0056 },
  },
  "Gemma-4-31B-IT": {
    name: "Gemma-4-31B-IT",
    limit: { context: 262144, output: 16384 },
    reasoning: true,
    tool_call: true,
    modalities: { input: ["text", "image"] },
    cost: { input: 0.035, output: 0.07, cache_read: 0.0007 },
  },
  "MiniCPM5-2B": {
    name: "MiniCPM5-2B",
    limit: { context: 131072, output: 16384 },
    reasoning: true,
    tool_call: true,
    cost: { input: 0.035, output: 0.07, cache_read: 0.0007 },
  },
  "MiniCPM-V-4.7-1B": {
    name: "MiniCPM-V-4.7-1B",
    limit: { context: 262144, output: 16384 },
    reasoning: true,
    tool_call: true,
    modalities: { input: ["text", "image"] },
    cost: { input: 0.035, output: 0.07, cache_read: 0.0007 },
  },
  "MiniCPM-V-4.7-35B-A3B": {
    name: "MiniCPM-V-4.7-35B-A3B",
    limit: { context: 262144, output: 16384 },
    reasoning: true,
    tool_call: true,
    modalities: { input: ["text", "image"] },
    cost: { input: 0.035, output: 0.07, cache_read: 0.0007 },
  },
  "Qwen3.8-27B": {
    name: "Qwen3.8-27B",
    limit: { context: 262144, output: 16384 },
    reasoning: true,
    tool_call: true,
    modalities: { input: ["text", "image"] },
    cost: { input: 0.035, output: 0.07, cache_read: 0.0007 },
  },
}

function num(v) {
  // null 是「没有」而不是 0：目录里 input_cache_read: null 不能当成免费缓存
  if (v == null) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// 目录 pricing 是每 token 的美元价（字符串小数）；magpie cost 是每百万 token 的美元价。
export function perMillion(v) {
  const n = num(v)
  return n == null ? null : Math.round(n * 1e12) / 1e6
}

// 是否是决策模型（System One）：输出模态里带 decision。目录在
// architecture.output_modalities 里写，也有的只写顶层 output。
export function isDecisionModel(entry) {
  const arch = entry?.architecture ?? {}
  const out = Array.isArray(arch.output_modalities) ? arch.output_modalities : entry?.output
  return Array.isArray(out) && out.includes("decision")
}

// 单个目录条目 → Model。base 是静态表 / models.dev 里的同名模型，同名字段以目录为准，
// 目录没给的（variants、output 上限）沿用 base。目录没给 pricing 时（TokenLab 就这样）
// cost 整体沿用 base——此时 base 的价目就是唯一来源，不要清掉。
export function entryToModel(entry, base) {
  const prov = Array.isArray(entry?.providers) && entry.providers[0] ? entry.providers[0] : {}
  const arch = entry?.architecture ?? {}
  const pricing = entry?.pricing ?? prov.pricing ?? null
  const inputs = Array.isArray(arch.input_modalities) ? arch.input_modalities : null
  const decision = isDecisionModel(entry)
  const model = {
    ...(base ?? {}),
    id: entry.id,
    name: entry.name ?? entry.id,
    limit: {
      // 目录里 0 视为未知（内部服务条目都这样），落到 base 或保守默认
      context: num(entry?.context_length) || base?.limit?.context || (decision ? DECISION_CONTEXT : 131072),
      // 决策模型不生成文本：output 为 0（OpenCode 的 Model 形状要求有这个字段）
      output: decision ? 0 : base?.limit?.output ?? 16384,
    },
    reasoning: prov.reasoning ?? base?.reasoning ?? false,
    tool_call: prov.tools ?? base?.tool_call ?? false,
  }

  if (decision) {
    // 决策模型按 System One 回答（choice / noul / score），不是 chat completions。
    // 不能写 output 模态：magpie 的 pluginTalks 会把「有输出但不含 text/image/video」
    // 的模型整个丢掉（decision 不在它认的输出里），modalities 留空才是对的。
    delete model.modalities
    model.decides = true
  } else {
    delete model.decides
    if (inputs && inputs.some((m) => m !== "text")) {
      model.modalities = { input: inputs, output: arch.output_modalities ?? ["text"] }
    } else {
      delete model.modalities
    }
  }

  if (pricing) {
    const cost = {}
    const input = perMillion(pricing.prompt)
    const output = perMillion(pricing.completion)
    const cacheRead = perMillion(pricing.input_cache_read)
    if (input != null) cost.input = input
    if (output != null) cost.output = output
    if (cacheRead != null) cost.cache_read = cacheRead
    if (Object.keys(cost).length) model.cost = cost
    else delete model.cost
  }

  if (entry?.free === true) model.free = true
  else if (entry?.free === false) delete model.free

  if (entry?.stability === "deprecated") model.status = "deprecated"

  return model
}

// 目录会混着 Model Ops 的内部路由/决策服务（output=decision）、语音（audio）和
// 文档解析（ocr）等非聊天模型——它们的 supported_parameters 为空、输出不是文本，
// 没法当 chat completions 模型用。这里只收能聊天的条目；决策模型由
// isDecisionModel 单独收，别混进聊天列表。
export function isChatModel(entry) {
  const out = entry?.architecture?.output_modalities
  if (Array.isArray(out) && out.length && !out.includes("text")) return false
  const params = entry?.supported_parameters
  if (Array.isArray(params) && params.length === 0) return false
  return true
}

// 整个 /v1/models 响应 → { id: Model }。空目录视为异常，由调用方兜底回静态表。
// 决策模型（System One）也收下并标 decides: true：它们不能聊天，但能当路由组的
// 分类器，agent 的模型列表由 magpie 自己按这个标记隐藏。
export function catalogToModels(payload, providerModels = {}) {
  const list = Array.isArray(payload?.data) ? payload.data : []
  if (!list.length) throw new Error("catalog is empty")
  const out = {}
  for (const entry of list) {
    if (!entry?.id) continue
    if (isDecisionModel(entry) || isChatModel(entry)) {
      out[entry.id] = entryToModel(entry, providerModels[entry.id])
    }
  }
  if (!Object.keys(out).length) throw new Error("catalog has no chat or decision models")
  return out
}
