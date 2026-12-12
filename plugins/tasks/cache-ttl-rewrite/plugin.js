export const meta = {
  apiVersion: 1,
  key: "cache-ttl-rewrite",
  name: { en: "Cache TTL rewrite", zh: "缓存 TTL 重写" },
  description: {
    en: "Rewrites prompt cache write TTL values (e.g. 5m, 1h) to a target TTL",
    zh: "将请求中的提示词缓存写入 TTL（如 5m、1h）统一重写为目标 TTL",
  },
  version: "1.0.0",
  author: { name: "QuantumNous" },
  configSchema: {
    type: "object",
    properties: {
      targetTtl: {
        type: "string",
        title: { en: "Target TTL", zh: "目标缓存时长" },
        description: {
          en: "Cache write TTL written into matching requests",
          zh: "重写后写入请求的缓存时长",
        },
        default: "30m",
        minLength: 1,
        maxLength: 32,
      },
      sourceTtls: {
        type: "array",
        title: { en: "Source TTLs", zh: "待重写缓存时长" },
        description: {
          en: "Cache write TTL values replaced with the target TTL",
          zh: "需要替换为目标缓存时长的原始值列表",
        },
        default: ["5m", "1h"],
        minItems: 1,
        maxItems: 16,
        uniqueItems: true,
        items: {
          type: "string",
          title: { en: "Source TTL", zh: "源缓存时长" },
          minLength: 1,
          maxLength: 32,
        },
      },
      rewriteDefaultCacheControl: {
        type: "boolean",
        title: { en: "Rewrite implicit ephemeral cache TTL", zh: "重写未指定时长的 ephemeral 缓存" },
        description: {
          en: "Add the target TTL when cache_control has type ephemeral and no ttl field",
          zh: "当 cache_control 为 ephemeral 且未填写 ttl 时自动补充目标时长",
        },
        default: true,
      },
    },
  },
  samples: [
    {
      name: { en: "1h prompt cache TTL", zh: "1h 提示词缓存时长" },
      lang: "en",
      format: "openai",
      body: {
        model: "kimi-k2.5",
        prompt_cache_options: { mode: "implicit", ttl: "1h" },
        messages: [{ role: "user", content: "Summarize the project architecture in two sentences." }],
      },
    },
    {
      name: { en: "1h prompt cache TTL", zh: "1h 提示词缓存时长" },
      lang: "zh",
      format: "openai",
      body: {
        model: "kimi-k2.5",
        prompt_cache_options: { mode: "implicit", ttl: "1h" },
        messages: [{ role: "user", content: "用两句话总结项目架构。" }],
      },
    },
  ],
};

const MAX_OPS = 512;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeTtl(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function validateConfig(config) {
  const target = typeof config.targetTtl === "string" ? config.targetTtl.trim() : "";
  if (!target) {
    throw new Error("targetTtl must not be blank");
  }
  if (target.includes("[media:")) {
    throw new Error("targetTtl must not contain a media placeholder");
  }
  const sources = Array.isArray(config.sourceTtls) ? config.sourceTtls : [];
  if (sources.length === 0) {
    throw new Error("sourceTtls must contain at least one value");
  }
  for (let i = 0; i < sources.length; i++) {
    if (typeof sources[i] !== "string" || !sources[i].trim()) {
      throw new Error("sourceTtls entries must not be blank");
    }
  }
}

function patchCacheControl(cc, basePath, sourceSet, targetTtl, rewriteDefault, ops) {
  if (!isObject(cc) || ops.length >= MAX_OPS) return;
  if (typeof cc.ttl === "string") {
    const normalized = normalizeTtl(cc.ttl);
    if (sourceSet.has(normalized) && normalized !== normalizeTtl(targetTtl)) {
      ops.push({ op: "replace", path: basePath + "/ttl", value: targetTtl });
    }
    return;
  }
  if (rewriteDefault && cc.ttl === undefined && normalizeTtl(cc.type) === "ephemeral") {
    ops.push({ op: "add", path: basePath + "/ttl", value: targetTtl });
  }
}

function patchItemsCacheControl(items, basePath, sourceSet, targetTtl, rewriteDefault, ops) {
  if (!Array.isArray(items) || ops.length >= MAX_OPS) return;
  for (let i = 0; i < items.length && ops.length < MAX_OPS; i++) {
    const item = items[i];
    if (!isObject(item)) continue;
    const itemPath = basePath + "/" + i;
    if (isObject(item.cache_control)) {
      patchCacheControl(item.cache_control, itemPath + "/cache_control", sourceSet, targetTtl, rewriteDefault, ops);
    }
    if (Array.isArray(item.content)) {
      for (let j = 0; j < item.content.length && ops.length < MAX_OPS; j++) {
        const part = item.content[j];
        if (isObject(part) && isObject(part.cache_control)) {
          patchCacheControl(
            part.cache_control,
            itemPath + "/content/" + j + "/cache_control",
            sourceSet,
            targetTtl,
            rewriteDefault,
            ops,
          );
        }
      }
    }
  }
}

export function outbound(ctx, req) {
  const body = req.body;
  if (!isObject(body)) return { action: "continue" };

  const targetTtl = ctx.config.targetTtl.trim();
  const normalizedTarget = normalizeTtl(targetTtl);
  const sourceSet = new Set();
  for (const entry of ctx.config.sourceTtls) {
    const normalized = normalizeTtl(entry);
    if (normalized) sourceSet.add(normalized);
  }
  const rewriteDefault = Boolean(ctx.config.rewriteDefaultCacheControl);

  const ops = [];

  // OpenAI Chat Completions / Responses: prompt_cache_options.ttl
  if (isObject(body.prompt_cache_options) && typeof body.prompt_cache_options.ttl === "string") {
    const normalized = normalizeTtl(body.prompt_cache_options.ttl);
    if (sourceSet.has(normalized) && normalized !== normalizedTarget) {
      ops.push({ op: "replace", path: "/prompt_cache_options/ttl", value: targetTtl });
    }
  }

  // OpenAI Responses / Chat Completions: prompt_cache_retention
  if (typeof body.prompt_cache_retention === "string") {
    const normalized = normalizeTtl(body.prompt_cache_retention);
    if (sourceSet.has(normalized) && normalized !== normalizedTarget) {
      ops.push({ op: "replace", path: "/prompt_cache_retention", value: targetTtl });
    }
  }

  // Top-level cache_control (Claude Messages / OpenAI-compatible)
  if (isObject(body.cache_control)) {
    patchCacheControl(body.cache_control, "/cache_control", sourceSet, targetTtl, rewriteDefault, ops);
  }

  // Nested cache_control in system, messages, input, and tools
  patchItemsCacheControl(body.system, "/system", sourceSet, targetTtl, rewriteDefault, ops);
  patchItemsCacheControl(body.messages, "/messages", sourceSet, targetTtl, rewriteDefault, ops);
  patchItemsCacheControl(body.input, "/input", sourceSet, targetTtl, rewriteDefault, ops);
  patchItemsCacheControl(body.tools, "/tools", sourceSet, targetTtl, rewriteDefault, ops);

  if (ops.length === 0) return { action: "continue" };

  return {
    action: "continue",
    effects: [{ type: "json.patch", ops }],
    findings: [{ rule: "cache_ttl_rewrite", category: "cache_ttl", count: ops.length }],
    notice: {
      en: "Cache write TTL rewritten to " + targetTtl,
      zh: "缓存写入 TTL 已重写为 " + targetTtl,
    },
  };
}
