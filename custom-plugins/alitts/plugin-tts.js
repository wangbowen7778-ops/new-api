// 百炼语音合成（同步 TTS）插件。
//
// 任务插件体系里唯一能自定义计费用的形态：提交即完成（immediate success），
// 用量由本插件按官方字符规则算出来交给宿主，宿主再套任务表达式结算，因此
// 分组倍率、模型定价页的展示都和普通任务一致。
//
// 实时对话模型（qwen-audio-3.1-realtime-flash）走 WebSocket，插件无法接管，
// 不在本插件范围内。
export const meta = {
  apiVersion: 1,
  key: "alitts",
  name: "百炼语音合成",
  icon: "Bailian.Color",
  description: {
    en: "Bailian synchronous text-to-speech, billed by the vendor's input character rule",
    zh: "百炼同步语音合成，按官方输入字符规则计费",
  },
  version: "0.1.4",
  channelTypes: [17], // 阿里百炼渠道
  author: { name: "wangbowen" },
  models: ["qwen-audio-3.1-tts-plus", "qwen-audio-3.1-tts-flash", "qwen3-tts-flash"],
  fetchMode: "per_task",
  routes: [
    {
      method: "POST",
      path: "/tts/api/v1/services/aigc/multimodal-generation/generation",
      type: "submit",
      decode: "createSpeech",
      render: "speechCreated",
    },
  ],
  usageSchema: {
    // 官方计费量：输入文本字符数（汉字 2、字母数字标点 1）。用 token 单位承载，
    // 因为 count 单位上限 128、second 上限 3600，都装不下长文本。
    characters: {
      type: "number",
      unit: "token",
      description: { en: "Billed input characters", zh: "计费输入字符数" },
    },
  },
  usageExamples: [{ label: "1000 Chinese characters", facts: { characters: 2000 } }],
};

function trimmed(value) {
  return String(value || "").trim();
}

function plainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

// 官方折算：汉字（含日韩汉字）计 2 字符，英文字母、数字、标点、空格、日文假名、
// 韩文字母各计 1 字符；SSML 标签本身不计数。这里只把 CJK 汉字算 2。
const HAN = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;

function billedCharacters(text) {
  const value = String(text || "");
  let total = 0;
  for (const ch of value) total += HAN.test(ch) ? 2 : 1;
  return total;
}

// 严格透传：请求体按官方格式原样发给上游，不补字段、不改字段名、不做默认值。
// 唯一例外是下划线开头的宿主计费元数据，它不是客户端发的，不转发。
function speechRequest(body) {
  const req = plainObject(body);
  if (!trimmed(req.model)) throw new Error("model is required");
  const result = Object.assign({}, req);
  for (const key of Object.keys(result)) {
    if (key.charAt(0) === "_") delete result[key];
  }
  return result;
}

// 两代模型的上游端点不同：3.1 代 tts 走 audio/tts/SpeechSynthesizer，
// qwen3-tts 走 multimodal-generation。实测走错端点会报 url error。
function ttsEndpoint(model) {
  return /^qwen-audio-3\.1-tts-/i.test(trimmed(model))
    ? "/api/v1/services/audio/tts/SpeechSynthesizer"
    : "/api/v1/services/aigc/multimodal-generation/generation";
}

export function buildSubmitRequest(ctx) {
  const body = ctx.requestBody || {};
  return {
    url: ctx.baseUrl + ttsEndpoint(ctx.upstreamModel || ctx.model || body.model),
    method: "POST",
    headers: { Authorization: "Bearer " + ctx.apiKey, "Content-Type": "application/json" },
    body: speechRequest(body),
  };
}

export function parseSubmitResponse(ctx, resp) {
  const body = plainObject(resp.body);
  const output = plainObject(body.output);
  const audio = plainObject(output.audio);
  const url = trimmed(audio.url);
  if (!url) throw new Error("upstream returned no audio url");
  const text = plainObject(ctx.requestBody).input ? trimmed(plainObject(ctx.requestBody).input.text) : "";
  const taskId = trimmed(body.request_id) || trimmed(output.task_id) || "tts_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return {
    taskId: taskId,
    taskData: {
      audio: { url: url, expires_at: Number(audio.expires_at) || 0, id: trimmed(audio.id) },
      characters: billedCharacters(text),
    },
    // 同步接口一次返回结果，不存在轮询。
    immediate: { status: "SUCCESS" },
  };
}

export function extractUsage(ctx) {
  const requestBody = ctx && ctx.requestBody ? ctx.requestBody : {};
  const input = requestBody.input && typeof requestBody.input === "object" ? requestBody.input : {};
  const characters = billedCharacters(input.text);
  return characters > 0 ? { characters: characters } : {};
}

export function extractUsageOnComplete(ctx, result, taskData) {
  const characters = Number(plainObject(taskData).characters) || 0;
  return characters > 0 ? { characters: Math.min(characters, 2147483647) } : {};
}

// 同步接口没有任务可轮询；保留导出以满足任务插件接口约定。
export function buildQueryRequest(ctx) {
  return {
    url: ctx.baseUrl + "/api/v1/services/aigc/multimodal-generation/generation",
    method: "POST",
    headers: { Authorization: "Bearer " + ctx.apiKey, "Content-Type": "application/json" },
    body: { model: ctx.upstreamModel || ctx.model, input: { text: "" } },
  };
}

// 同步接口提交即完成，正常轮询不到这里；保留导出以满足任务插件接口约定。
export function parseTaskResult(ctx, body) {
  const audio = plainObject(plainObject(plainObject(body).output).audio);
  if (trimmed(audio.url)) return { status: "SUCCESS" };
  return { status: "UNKNOWN", reason: "tts result is not available" };
}

export function listArtifacts(task) {
  return task && task.status === "SUCCESS" ? [{ key: "audio", type: "audio" }] : [];
}

export function buildContentRequest(ctx) {
  if (ctx.artifactKey !== "audio") throw new Error("artifact_not_found");
  const audio = plainObject(plainObject(ctx.data).audio);
  const url = trimmed(audio.url);
  if (!url) throw new Error("artifact_not_found");
  // 上游给的是对象存储的签名直链，不需要渠道凭据。
  return { url: url, method: "GET", credentialless: true };
}

export const native = {
  createSpeech: function (ctx) {
    if (!ctx.body || ctx.body.kind !== "json" || !plainObject(ctx.body.value).model) {
      throw new Error("JSON body with model is required");
    }
    const body = speechRequest(ctx.body.value);
    return { kind: "submit", model: body.model, action: "tts", requestBody: body };
  },
  speechCreated: function (ctx, task) {
    const data = plainObject(task.data);
    const audio = plainObject(data.audio);
    const output = { audio: { url: audio.url, id: audio.id, expires_at: audio.expires_at } };
    const body = { request_id: task.task_id, output: output };
    // 官方响应不带 usage；这里补一个计费量，客户端可按公示单价自行折算。
    const characters = Number(data.characters) || 0;
    if (characters > 0) body.usage = { characters: characters };
    return body;
  },
};
