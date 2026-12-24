export const meta = {
  apiVersion: 1,
  key: "response-model-rewrite",
  name: { en: "Response model rewrite", zh: "响应模型名改写" },
  description: {
    en: "Rewrite returned model names for specified requested models in streaming and non-streaming responses",
    zh: "在流式和非流式响应中将指定请求模型的返回模型名改写为固定名称",
  },
  version: "1.0.0",
  author: { name: "QuantumNous" },
  configSchema: {
    type: "object",
    properties: {
      modelMapping: {
        type: "object",
        format: "json",
        title: { en: "Model mapping", zh: "模型映射" },
        description: {
          en: "Map requested model names to fixed returned model names, or use * as a fallback",
          zh: "将请求模型名映射为固定返回的模型名，可使用 * 作为兜底规则",
        },
        default: {},
        examples: [{ "gpt-4o": "my-gpt-4o", "claude-sonnet-4": "my-claude" }],
      },
      stripModelModifiers: {
        type: "boolean",
        title: { en: "Ignore @ model modifiers", zh: "匹配时忽略 @ 模型修饰符" },
        description: {
          en: "Match a model with @ modifiers against its base name when no exact rule exists",
          zh: "无精确规则时将带 @ 修饰符的模型名按基础名称匹配",
        },
        default: true,
      },
    },
  },
};

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validateConfig(config) {
  const mapping = config.modelMapping;
  if (mapping === undefined) return;
  if (!isPlainObject(mapping)) {
    throw new Error("modelMapping must be an object");
  }
  for (const [key, value] of Object.entries(mapping)) {
    if (key.trim() === "") {
      throw new Error("modelMapping keys must be non-empty strings");
    }
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error("modelMapping values must be non-empty strings");
    }
  }
}

function resolveTargetModel(model, config) {
  const mapping = config && isPlainObject(config.modelMapping) ? config.modelMapping : null;
  if (!mapping) return "";
  if (typeof mapping[model] === "string" && mapping[model] !== "") {
    return mapping[model];
  }
  if (config.stripModelModifiers !== false) {
    const at = model.indexOf("@");
    if (at > 0) {
      const base = model.slice(0, at);
      if (typeof mapping[base] === "string" && mapping[base] !== "") {
        return mapping[base];
      }
    }
  }
  if (typeof mapping["*"] === "string" && mapping["*"] !== "") {
    return mapping["*"];
  }
  return "";
}

export function response(ctx, res) {
  const target = resolveTargetModel(ctx.model, ctx.config);
  if (!target) {
    return { action: "pass" };
  }
  const body = res.body;
  if (!isPlainObject(body)) {
    return { action: "continue" };
  }
  const ops = [];
  if (typeof body.model === "string" && body.model !== target) {
    ops.push({ op: "replace", path: "/model", value: target });
  }
  if (typeof body.modelVersion === "string" && body.modelVersion !== target) {
    ops.push({ op: "replace", path: "/modelVersion", value: target });
  }
  if (isPlainObject(body.message) && typeof body.message.model === "string" && body.message.model !== target) {
    ops.push({ op: "replace", path: "/message/model", value: target });
  }
  if (isPlainObject(body.response) && typeof body.response.model === "string" && body.response.model !== target) {
    ops.push({ op: "replace", path: "/response/model", value: target });
  }
  if (ops.length === 0) {
    return { action: "continue" };
  }
  return {
    action: "continue",
    effects: [{ type: "json.patch", ops }],
  };
}
