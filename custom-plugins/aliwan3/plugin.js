const HAPPYWAN_SPECS = {
  "happywan-官方满血": {
    billing: "per_second_plus_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 45,
    allowAutoDuration: true,
    allowEditExtend: true,
    resolutions: ["480P", "720P", "1080P"],
    defaultResolution: "720P",
  },
  happywan: {
    billing: "per_second_plus_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 45,
    allowAutoDuration: false,
    allowEditExtend: false,
    resolutions: ["480P", "720P", "1080P"],
    defaultResolution: "480P",
  },
  "happywan-fixed": {
    billing: "per_request_res",
    defaultSeconds: 5,
    minSeconds: 5,
    clampMinSecondsFrom: 4,
    maxSeconds: 45,
    allowAutoDuration: false,
    allowEditExtend: false,
    resolutions: ["480P", "720P"],
    defaultResolution: "720P",
  },
};

const HAPPYWAN_PER_SEC_SCHEMA = {
  resolution: {
    enum: ["480P", "720P", "1080P"],
    enumLabels: {
      "480P": { en: "480P", zh: "480P" },
      "720P": { en: "720P", zh: "720P" },
      "1080P": { en: "1080P", zh: "1080P" },
    },
    description: { en: "Output video resolution", zh: "输出视频分辨率" },
  },
  seconds: {
    type: "number",
    unit: "second",
    description: { en: "Video generation unit price", zh: "视频生成单价" },
  },
  video_ref_seconds: {
    type: "number",
    unit: "second",
    description: { en: "Reference video extra unit price", zh: "参考视频附加单价" },
  },
};

const HAPPYWAN_FIXED_SCHEMA = {
  resolution: {
    enum: ["480P", "720P"],
    enumLabels: {
      "480P": { en: "480P", zh: "480P" },
      "720P": { en: "720P", zh: "720P" },
    },
    description: { en: "Output video resolution", zh: "输出视频分辨率" },
  },
  requests: {
    type: "number",
    unit: "count",
    unitLabel: { en: "clip", zh: "条" },
    description: { en: "Video generation unit price", zh: "视频生成单价" },
  },
};

const HAPPYWAN_PER_SEC_EXAMPLES = [
  { label: "480P · 5s", facts: { resolution: "480P", seconds: 5, video_ref_seconds: 0 } },
  { label: "720P · 10s + 5s ref", facts: { resolution: "720P", seconds: 10, video_ref_seconds: 5 } },
  { label: "1080P · 10s", facts: { resolution: "1080P", seconds: 10, video_ref_seconds: 0 } },
];

const HAPPYWAN_FIXED_EXAMPLES = [
  { label: "480P · 1 clip", facts: { resolution: "480P", requests: 1 } },
  { label: "720P · 1 clip", facts: { resolution: "720P", requests: 1 } },
];

export const meta = {
  apiVersion: 1,
  key: "aliwan3",
  name: "Wan3 官方协议",
  icon: "Bailian.Color",
  description: {
    en: "Wan 3.0 and HappyWan video generation via DashScope, TD, or Klong",
    zh: "Wan 3.0 与 HappyWan 视频生成（支持百炼、TD 与小恐龙）",
  },
  version: "0.2.0",
  // OpenAI 型渠道（自建或中转网关）走 TD 契约，阿里百炼渠道走官方 DashScope 协议。
  channelTypes: [1, 17],
  allowedHosts: ["api.klong.lat", "api.klong-ai.com"],
  author: { name: "wangbowen" },
  models: ["wan3.0-video", "wan3.0-video-prime", "happywan-官方满血", "happywan", "happywan-fixed"],
  fetchMode: "per_task",
  upstreams: ["vendor", "new_api"],
  // 绑定到「任务插件」类型（61）渠道时，渠道编辑页会渲染这个下拉框，
  // 值存在渠道的 plugin_config 里，驱动钩子通过 ctx.config 读取。
  channelConfig: {
    type: "object",
    properties: {
      upstream_wire: {
        type: "string",
        title: { en: "Upstream video protocol", zh: "上游视频协议" },
        description: {
          en: "auto follows the channel base URL; dashscope sends the official DashScope body; td sends the TD video contract; klong sends Klong /v1/videos",
          zh: "auto 按渠道 Base URL 判断；dashscope 走官方 DashScope；td 走站内 TD 契约；klong 走小恐龙 /v1/videos",
        },
        enum: ["auto", "dashscope", "td", "klong"],
        enumTitles: [
          { en: "Auto", zh: "自动" },
          { en: "DashScope", zh: "官方 DashScope" },
          { en: "TD contract", zh: "站内 TD 契约" },
          { en: "Klong (/v1/videos)", zh: "小恐龙 (/v1/videos)" },
        ],
        default: "auto",
      },
    },
  },
  routes: [
    {
      method: "POST",
      path: "/api/v1/services/aigc/video-generation/video-synthesis",
      type: "submit",
      decode: "createWanTask",
      render: "wanTaskCreated",
    },
    { method: "GET", path: "/api/v1/tasks/:task_id", type: "query", render: "wanTaskStatus" },
    // 对外暴露的前缀（前置反代不剥前缀时走这两条）。
    {
      method: "POST",
      path: "/ai-open-platform-api/api/v1/services/aigc/video-generation/video-synthesis",
      type: "submit",
      decode: "createWanTask",
      render: "wanTaskCreated",
    },
    { method: "GET", path: "/ai-open-platform-api/api/v1/tasks/:task_id", type: "query", render: "wanTaskStatus" },
  ],
  usageSchema: {
    // Requested video duration in seconds.
    seconds: {
      type: "number",
      unit: "second",
      description: { en: "Video generation unit price", zh: "视频生成单价" },
    },
    // Kept for expressions that still price by pixel size; the TD contract
    // itself only carries the resolution tier.
    size: {
      enum: ["720x1280", "1280x720", "1792x1024", "1024x1792"],
      enumLabels: {
        "720x1280": { en: "720x1280", zh: "720x1280" },
        "1280x720": { en: "1280x720", zh: "1280x720" },
        "1792x1024": { en: "1792x1024", zh: "1792x1024" },
        "1024x1792": { en: "1024x1792", zh: "1024x1792" },
      },
      description: { en: "Output video dimensions", zh: "输出视频尺寸" },
    },
    // Billing tier derived from the request, so tiered expressions can key off
    // u("resolution") instead of having to know pixel dimensions.
    resolution: {
      enum: ["480P", "720P", "1080P"],
      enumLabels: {
        "480P": { en: "480P", zh: "480P" },
        "720P": { en: "720P", zh: "720P" },
        "1080P": { en: "1080P", zh: "1080P" },
      },
      description: { en: "Billing tier derived from the request", zh: "由请求推导的计费档位" },
    },
  },
  usageProfiles: [
    { models: ["happywan", "happywan-官方满血"], schema: HAPPYWAN_PER_SEC_SCHEMA, examples: HAPPYWAN_PER_SEC_EXAMPLES },
    { models: ["happywan-fixed"], schema: HAPPYWAN_FIXED_SCHEMA, examples: HAPPYWAN_FIXED_EXAMPLES },
  ],
  protocols: ["openai_video"],
};

function trimmed(value) {
  return String(value || "").trim();
}

// size → 计费档位。缺失映射时返回空串，由计费表达式自行决定如何兜底。
const SIZE_RESOLUTION = {
  "720x1280": "720P",
  "1280x720": "720P",
  "1792x1024": "1080P",
  "1024x1792": "1080P",
};

const RESOLUTION_TIERS = ["480P", "720P", "1080P"];

const MAX_KLONG_IMAGE_BYTES = 30 * 1024 * 1024;
const MAX_KLONG_VIDEO_BYTES = 200 * 1024 * 1024;
const MAX_KLONG_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_KLONG_TOTAL_UPLOAD_BYTES = 200 * 1024 * 1024;

const KLONG_SINGLE_FILE_FIELDS = new Set([
  "input_reference", "image", "reference_image",
  "first_frame", "firstFrame", "start_image_url", "first_frame_url", "first_image", "first_image_url", "start_frame",
  "last_frame", "lastFrame", "end_image_url", "last_frame_url", "last_image", "last_image_url", "end_frame", "end_image",
  "video", "video_url", "audio",
]);

const KLONG_MULTI_FILE_FIELDS = new Set([
  "images", "reference_images", "referenceImages",
  "videos", "reference_videos", "referenceVideos",
  "audios", "reference_audios", "referenceAudios",
]);

function happyWanSpec(model) {
  const key = trimmed(model);
  if (!key) return null;
  if (Object.prototype.hasOwnProperty.call(HAPPYWAN_SPECS, key)) return HAPPYWAN_SPECS[key];
  const lower = key.toLowerCase();
  for (const name of Object.keys(HAPPYWAN_SPECS)) {
    if (name.toLowerCase() === lower) return HAPPYWAN_SPECS[name];
  }
  return null;
}

function canonicalHappyWanModel(model) {
  const key = trimmed(model);
  if (!key) return "";
  if (Object.prototype.hasOwnProperty.call(HAPPYWAN_SPECS, key)) return key;
  const lower = key.toLowerCase();
  for (const name of Object.keys(HAPPYWAN_SPECS)) {
    if (name.toLowerCase() === lower) return name;
  }
  return key;
}

function klongBaseUrl(ctx) {
  return trimmed(ctx && ctx.baseUrl).replace(/\/+$/, "").replace(/\/v1$/i, "");
}

function resolutionForSize(size) {
  return SIZE_RESOLUTION[trimmed(size)] || "";
}

// ---- Wan3 官方（DashScope）风格 → 站内 TD 视频契约 ----
// 官方把 prompt 放在 input、把 duration/resolution/ratio 放在 parameters；
// 站内契约把它们放在顶层，素材仍在 input.media。这里只按字段形状判断，
// 不看模型名：新增 Wan3 变体、或客户端混用两种写法都不必改代码。
function plainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function normalizeResolution(value) {
  const text = trimmed(value).toUpperCase();
  if (!text) return "";
  return text.endsWith("P") ? text : text + "P";
}

function booleanValue(value) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return undefined;
}

// TD 契约要求显式 mode；按素材角色推导，与站内插件的口径一致。
function inferWanMode(media) {
  let first = 0;
  let last = 0;
  let references = 0;
  for (const item of media) {
    const type = item && typeof item === "object" ? String(item.type || "") : "";
    if (type === "first_frame") first += 1;
    else if (type === "last_frame") last += 1;
    else if (type) references += 1;
  }
  if (first && last) return "first_last_frame";
  if (first) return "image_to_video";
  if (references) return "multi_ref";
  return "text_to_video";
}

function normalizeWanBody(body) {
  const req = Object.assign({}, plainObject(body));
  const input = plainObject(req.input);
  const metadata = plainObject(req.metadata);
  const inputMetadata = plainObject(metadata.input);
  const parameters = Object.assign({}, plainObject(metadata.parameters), plainObject(req.parameters));

  if (!trimmed(req.prompt)) {
    const prompt = trimmed(input.prompt) || trimmed(inputMetadata.prompt);
    if (prompt) req.prompt = prompt;
  }

  const rawDuration = req.duration ?? req.seconds ?? parameters.duration ?? parameters.seconds;
  if (rawDuration !== undefined && rawDuration !== null && trimmed(rawDuration) !== "") {
    const seconds = Number(rawDuration);
    if (Number.isFinite(seconds)) req.duration = seconds;
  }
  delete req.seconds;

  const resolution = normalizeResolution(req.resolution || parameters.resolution);
  if (resolution) req.resolution = resolution;
  else if (trimmed(req.size)) {
    const derived = resolutionForSize(req.size);
    if (derived) req.resolution = derived;
  }

  const ratio = trimmed(req.ratio) || trimmed(req.aspect_ratio) || trimmed(parameters.ratio) || trimmed(parameters.aspect_ratio);
  if (ratio) req.ratio = ratio;

  const taskType = trimmed(
    req.omni_reference_task_type ||
    req.task_mode ||
    parameters.reference_task_type ||
    parameters.omni_reference_task_type ||
    parameters.task_mode
  );
  if (taskType) req.omni_reference_task_type = taskType;

  const negPrompt = trimmed(req.negative_prompt) || trimmed(input.negative_prompt) || trimmed(parameters.negative_prompt);
  if (negPrompt) req.negative_prompt = negPrompt;

  let media = Array.isArray(input.media) ? input.media.slice() : Array.isArray(req.media) ? req.media.slice() : [];
  if (!media.length) {
    for (const [type, keys] of [
      ["first_frame", ["first_frame_url", "img_url", "image_url"]],
      ["last_frame", ["last_frame_url"]],
      ["reference_audio", ["audio_url"]],
    ]) {
      let url = "";
      for (const key of keys) {
        url = trimmed(input[key]) || trimmed(inputMetadata[key]);
        if (url) break;
      }
      if (url) media.push({ type: type, url: url });
    }
  }
  if (media.length) req.input = { media: media };
  else delete req.input;

  if (!trimmed(req.mode)) req.mode = inferWanMode(media);

  const extra = {};
  for (const key of ["audio", "prompt_extend", "seed", "watermark"]) {
    const value = parameters[key];
    if (value === undefined || value === null) continue;
    if (key === "seed") {
      const seed = Number(value);
      if (Number.isFinite(seed)) extra.seed = seed;
      continue;
    }
    const flag = booleanValue(value);
    if (flag !== undefined) extra[key] = flag;
  }
  // 是否允许扩展参数取决于上游协议与模型，留给出站构造决定。
  if (Object.keys(extra).length) req.parameters = extra;
  else delete req.parameters;

  return req;
}

// 渠道的 other 是原始 JSON 字符串，未配置时为空。
function channelOther(ctx) {
  const raw = ctx && ctx.channelOther;
  if (!raw) return {};
  if (typeof raw === "object" && !Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    return {};
  }
}

// 上游线协议完全由渠道配置决定，插件本身不写死任何渠道或模型：
//   1. 任务插件（61）渠道的 upstream_wire（"dashscope" / "td" / "klong"）；
//   2. 内置类型渠道 other 的 video_wire（"dashscope" / "td" / "klong"）；
//   3. 未指定时按渠道 Base URL 判断：klong 域名走小恐龙，dashscope/aliyuncs 域名走官方协议；
//   4. 其余按站内 TD 契约。
function upstreamWire(ctx) {
  // 1. 任务插件类型（61）渠道在页面上选的协议；
  const configured = trimmed(ctx && ctx.config && ctx.config.upstream_wire).toLowerCase();
  if (configured === "dashscope" || configured === "td" || configured === "klong") return configured;
  // 2. 内置类型渠道的 other.video_wire；
  const explicit = trimmed(channelOther(ctx).video_wire || channelOther(ctx).videoWire).toLowerCase();
  if (explicit === "dashscope" || explicit === "td" || explicit === "klong") return explicit;
  const host = trimmed(ctx && ctx.baseUrl).toLowerCase();
  if (host.indexOf("klong.lat") >= 0 || host.indexOf("klong-ai.com") >= 0) return "klong";
  if (host.indexOf("dashscope") >= 0 || host.indexOf("aliyuncs.com") >= 0) return "dashscope";
  return "td";
}

function toStringOrRefList(value) {
  if (value === undefined || value === null || value === "") return [];
  if (Array.isArray(value)) return value.filter(function (v) { return v !== undefined && v !== null && v !== ""; });
  return [value];
}

function countKlongRefVideos(body) {
  if (!body || typeof body !== "object") return 0;
  let count = 0;
  if (Array.isArray(body.reference_videos)) count += body.reference_videos.length;
  if (Array.isArray(body.references)) {
    for (const item of body.references) {
      if (item && typeof item === "object" && String(item.type || "").toLowerCase() === "video") count += 1;
    }
  }
  if (Array.isArray(body.content)) {
    for (const item of body.content) {
      if (item && typeof item === "object" && String(item.type || "").toLowerCase() === "video_url") count += 1;
    }
  }
  return count;
}

function deriveResolutionTierFromSize(rawSize) {
  const s = trimmed(rawSize).toUpperCase();
  if (!s) return "";
  if (RESOLUTION_TIERS.includes(s)) return s;
  const adaptiveMatch = /^ADAPTIVE-(\d{3,4}P)$/.exec(s);
  if (adaptiveMatch && RESOLUTION_TIERS.includes(adaptiveMatch[1])) return adaptiveMatch[1];
  const m = /^(\d{2,5})X(\d{2,5})$/.exec(s);
  if (!m) return resolutionForSize(rawSize);
  const shortEdge = Math.min(Number(m[1]), Number(m[2]));
  if (shortEdge >= 1000) return "1080P";
  if (shortEdge >= 700) return "720P";
  if (shortEdge >= 420) return "480P";
  return "";
}

function klongRequestBody(req, upstreamModel) {
  const model = canonicalHappyWanModel(upstreamModel || req.model);
  const spec = happyWanSpec(model);
  if (!spec) {
    throw new Error("Klong upstream in aliwan3 only supports HappyWan models: " + Object.keys(HAPPYWAN_SPECS).join(", "));
  }

  const out = { model: model };
  if (trimmed(req.prompt)) out.prompt = trimmed(req.prompt);
  if (trimmed(req.negative_prompt)) out.negative_prompt = trimmed(req.negative_prompt);

  // 1. 收集素材：优先保留 /v1/videos 入口传入的小恐龙原生字段，再合并 DashScope input.media。
  let firstFrame = req.first_frame || req.firstFrame || req.first_image || req.first_frame_url || req.start_frame || req.start_image_url || req.input_reference || req.image || req.image_url;
  let lastFrame = req.last_frame || req.lastFrame || req.last_image || req.last_frame_url || req.end_frame || req.end_image || req.end_image_url;
  const refImages = []
    .concat(toStringOrRefList(req.reference_images))
    .concat(toStringOrRefList(req.referenceImages))
    .concat(toStringOrRefList(req.images))
    .concat(toStringOrRefList(req.image_urls));
  const refVideos = []
    .concat(toStringOrRefList(req.reference_videos))
    .concat(toStringOrRefList(req.referenceVideos))
    .concat(toStringOrRefList(req.videos))
    .concat(toStringOrRefList(req.video_urls))
    .concat(toStringOrRefList(req.video));
  const refAudios = []
    .concat(toStringOrRefList(req.reference_audios))
    .concat(toStringOrRefList(req.referenceAudios))
    .concat(toStringOrRefList(req.audios))
    .concat(toStringOrRefList(req.audio_urls))
    .concat(toStringOrRefList(req.audio));

  const media = Array.isArray((req.input || {}).media) ? req.input.media : [];
  for (const item of media) {
    if (!item || typeof item !== "object") continue;
    const type = trimmed(item.type).toLowerCase();
    const url = trimmed(item.url);
    if (type === "file" || type === "link") {
      throw new Error("Klong HappyWan does not support file or link media");
    }
    if (!url) continue;
    if (type === "first_frame") {
      if (firstFrame) throw new Error("At most one first_frame is supported");
      firstFrame = url;
    } else if (type === "last_frame") {
      if (lastFrame) throw new Error("At most one last_frame is supported");
      lastFrame = url;
    } else if (type === "reference_image") {
      refImages.push(url);
    } else if (type === "reference_video") {
      refVideos.push(url);
    } else if (type === "reference_audio") {
      refAudios.push(url);
    } else if (type) {
      throw new Error("Unsupported media type for Klong HappyWan: " + type);
    }
  }

  if (Array.isArray(req.references) && req.references.length) out.references = req.references;
  if (Array.isArray(req.content) && req.content.length) out.content = req.content;

  const hasFrames = Boolean(firstFrame || lastFrame);
  const hasRefs = Boolean(refImages.length || refVideos.length || refAudios.length || (out.references && out.references.length));
  if (lastFrame && !firstFrame) {
    throw new Error("last_frame requires first_frame");
  }
  if (hasFrames && hasRefs) {
    throw new Error("first_frame/last_frame cannot be combined with reference media");
  }
  if (refAudios.length && !refImages.length && !refVideos.length && !hasFrames && !(out.content && out.content.length)) {
    throw new Error("reference_audio requires at least one reference_image or reference_video");
  }

  if (firstFrame) out.first_frame = firstFrame;
  if (lastFrame) out.last_frame = lastFrame;
  if (refImages.length) out.reference_images = refImages;
  if (refVideos.length) out.reference_videos = refVideos;
  if (refAudios.length) out.reference_audios = refAudios;

  if (!out.prompt && !hasFrames && !hasRefs && !(out.content && out.content.length)) {
    throw new Error("prompt or media is required");
  }

  // 2. 任务模式（edit / extend 仅 happywan-官方满血支持）
  const taskType = trimmed(req.omni_reference_task_type || req.task_mode).toLowerCase();
  if (taskType) {
    if ((taskType === "edit" || taskType === "extend") && !spec.allowEditExtend) {
      throw new Error(model + " does not support task type: " + taskType);
    }
    if ((taskType === "edit" || taskType === "extend") && countKlongRefVideos(out) === 0) {
      throw new Error(taskType + " mode requires at least one reference_video");
    }
    if ((taskType === "edit" || taskType === "extend") && hasFrames) {
      throw new Error(taskType + " mode cannot be combined with first_frame/last_frame");
    }
    if (spec.allowEditExtend) out.omni_reference_task_type = taskType;
  }

  // 3. 时长校验与转换
  const rawDuration = req.duration !== undefined ? req.duration : req.seconds;
  if (rawDuration !== undefined && rawDuration !== null && trimmed(rawDuration) !== "") {
    const n = Number(rawDuration);
    if (!Number.isInteger(n)) throw new Error("duration/seconds must be an integer");
    if (n === -1) {
      if (!spec.allowAutoDuration) throw new Error("duration=-1 is only supported by happywan-官方满血");
      if (countKlongRefVideos(out) === 0) throw new Error("duration=-1 requires at least one reference_video");
      out.seconds = -1;
    } else {
      let sec = n;
      if (spec.clampMinSecondsFrom !== undefined && sec === spec.clampMinSecondsFrom) {
        sec = spec.minSeconds;
      }
      if (sec < spec.minSeconds || sec > spec.maxSeconds) {
        throw new Error("duration/seconds must be between " + spec.minSeconds + " and " + spec.maxSeconds + " for " + model);
      }
      out.seconds = sec;
    }
  }

  // 4. 分辨率与比例
  const resTier = explicitResolution(req) || deriveResolutionTierFromSize(req.size);
  if (resTier) {
    if (!spec.resolutions.includes(resTier)) {
      throw new Error("resolution " + resTier + " is not supported by " + model);
    }
    out.resolution = resTier.toLowerCase();
  }
  const ratio = trimmed(req.ratio || req.aspect_ratio);
  if (ratio) out.aspect_ratio = ratio;
  if (!resTier && trimmed(req.size)) out.size = trimmed(req.size);

  // 5. 扩展参数（prompt_extend 小恐龙不支持，忽略不转发）
  const params = plainObject(req.parameters);
  const audioVal = params.audio !== undefined ? booleanValue(params.audio) : booleanValue(req.enable_audio ?? req.generate_audio);
  if (audioVal !== undefined) out.enable_audio = audioVal;
  const watermarkVal = params.watermark !== undefined ? booleanValue(params.watermark) : booleanValue(req.watermark);
  if (watermarkVal !== undefined) out.watermark = watermarkVal;
  const seedRaw = params.seed !== undefined ? params.seed : req.seed;
  if (seedRaw !== undefined && seedRaw !== null && trimmed(seedRaw) !== "") {
    const seed = Number(seedRaw);
    if (Number.isFinite(seed)) out.seed = seed;
  }

  return out;
}

// TD 契约：顶层时长/档位/比例；parameters 只放模型声明过的扩展字段，
// wan3.0-video-prime 不接受任何扩展字段。
function tdRequestBody(req) {
  const body = Object.assign({}, req);
  if (/-prime$/i.test(trimmed(body.model))) {
    body.parameters = {};
    return body;
  }
  const parameters = body.parameters && typeof body.parameters === "object" ? body.parameters : {};
  if (Object.keys(parameters).length) body.parameters = parameters;
  else delete body.parameters;
  return body;
}

// 官方 DashScope：prompt 回到 input，时长/档位/比例回到 parameters。
function dashScopeRequestBody(req, model) {
  const input = {};
  if (trimmed(req.prompt)) input.prompt = trimmed(req.prompt);
  const media = Array.isArray((req.input || {}).media) ? req.input.media : [];
  if (media.length) input.media = media;
  const parameters = Object.assign({}, req.parameters);
  if (req.duration !== undefined) parameters.duration = req.duration;
  if (trimmed(req.resolution)) parameters.resolution = req.resolution;
  if (trimmed(req.ratio)) parameters.ratio = req.ratio;
  const body = { model: model, input: input };
  if (Object.keys(parameters).length) body.parameters = parameters;
  return body;
}

function dashScopeHeaders(ctx) {
  return {
    Authorization: "Bearer " + ctx.apiKey,
    "Content-Type": "application/json",
    "X-DashScope-Async": "enable",
  };
}

// 客户端显式传的 resolution 优先（TD 协议用它定档），大小写不敏感。
function explicitResolution(req) {
  const value = trimmed(req && req.resolution).toUpperCase();
  return RESOLUTION_TIERS.includes(value) ? value : "";
}

// 按名字大小写不敏感地取客户端请求头（Go 侧会规范化成 X-Td-Contract）。
function clientHeader(headers, wanted) {
  if (!headers) return "";
  const target = wanted.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === target) return trimmed(headers[key]);
  }
  return "";
}

function responsesInput(req) {
  const texts = [],
    images = [];
  const input = req.input;
  if (typeof input === "string") texts.push(input);
  else if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === "string") {
        texts.push(item);
        continue;
      }
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const content = item.content === undefined ? [item] : Array.isArray(item.content) ? item.content : [item.content];
      for (const part of content) {
        if (typeof part === "string") {
          texts.push(part);
          continue;
        }
        if (!part || typeof part !== "object" || Array.isArray(part)) continue;
        if (["input_text", "text"].includes(part.type) && typeof part.text === "string") texts.push(part.text);
        if (["input_image", "image_url"].includes(part.type)) {
          let image = part.image_url;
          if (image && typeof image === "object") image = image.url;
          if (trimmed(image)) images.push(trimmed(image));
        }
      }
    }
  }
  return {
    prompt: texts
      .filter(function (text) {
        return trimmed(text);
      })
      .join("\n"),
    images: images,
  };
}

function responsesVideoText(ctx) {
  const artifact = ctx && ctx.artifacts && ctx.artifacts.video;
  const url = trimmed(artifact && artifact.url);
  if (!url) throw new Error("video artifact is unavailable");
  const escaped = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return '<video controls src="' + escaped + '"></video>';
}

function requestValues(req, model) {
  const values = {};
  for (const key of Object.keys(req || {})) {
    // 下划线开头的字段是网关注入的计费元数据（如 _reference_seconds），
    // 只参与计费，不转发给上游。
    if (key.charAt(0) === "_") continue;
    values[key] = req[key];
  }
  values.model = model;
  return values;
}

export function buildSubmitRequest(ctx) {
  const req = ctx.requestBody || {};
  const wire = upstreamWire(ctx);
  if (wire === "klong") {
    const klongBody = klongRequestBody(req, ctx.upstreamModel || ctx.model);
    const headers = {
      Authorization: "Bearer " + ctx.apiKey,
      "Content-Type": "application/json",
    };
    if (ctx && typeof ctx.publicTaskId === "string" && /^[A-Za-z0-9_-]{1,150}$/.test(ctx.publicTaskId)) {
      headers["Idempotency-Key"] = "aliwan3-" + ctx.publicTaskId;
    }
    return {
      url: klongBaseUrl(ctx) + "/v1/videos",
      method: "POST",
      headers: headers,
      body: klongBody,
    };
  }
  // Wan3 允许只给素材不给提示词（纯参考生视频），两种情况有一种即可。
  const media = Array.isArray((req.input || {}).media) ? req.input.media : [];
  if (!String(req.prompt || "").trim() && !media.length) throw new Error("prompt or input.media is required");
  if (wire === "dashscope") {
    return {
      url: ctx.baseUrl + "/api/v1/services/aigc/video-generation/video-synthesis",
      method: "POST",
      headers: dashScopeHeaders(ctx),
      body: dashScopeRequestBody(req, ctx.upstreamModel || ctx.model),
      action: ctx.action,
    };
  }
  const body = tdRequestBody(req);
  const action = ctx.action === "remix" ? "remix" : ctx.action;
  const headers = { Authorization: "Bearer " + ctx.apiKey };
  // 上游靠这个头走 TD 视频协议分支，缺了它会把顶层 duration/resolution
  // 当成非法参数直接 400。客户端走官方 DashScope 协议时不会带这个头，
  // 因此缺省时由插件补上；客户端显式带了别的契约版本则原样透传。
  const contract = clientHeader(ctx.requestHeaders, "X-TD-Contract");
  headers["X-TD-Contract"] = contract || "td.video.v1";
  if (action === "remix") {
    headers["Content-Type"] = "application/json";
    return { url: ctx.baseUrl + "/v1/videos/" + ctx.originTaskId + "/remix", method: "POST", headers, body: requestValues(body, ctx.upstreamModel), action };
  }
  if ((ctx.files || []).length) {
    const parts = [];
    const values = requestValues(body, ctx.upstreamModel);
    for (const key of Object.keys(values)) {
      const value = values[key];
      if (value === undefined || value === null) continue;
      if (typeof value === "object" && !Array.isArray(value)) {
        // multipart 只能放字符串，嵌套对象（metadata、parameters）序列化后带上，
        // 否则这类参数会在带参考图的请求里静默丢失。
        parts.push({ name: key, value: JSON.stringify(value) });
      } else if (typeof value !== "object") {
        parts.push({ name: key, value: value });
      }
    }
    for (const file of ctx.files) parts.push({ name: file.field, fileRef: file.ref, filename: file.filename });
    return { url: ctx.baseUrl + "/v1/videos", method: "POST", headers, bodyType: "multipart", parts };
  }
  headers["Content-Type"] = "application/json";
  return { url: ctx.baseUrl + "/v1/videos", method: "POST", headers, body: requestValues(body, ctx.upstreamModel) };
}

function unwrapKlongBody(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  if (typeof raw.status === "string" && raw.status.trim()) return raw;
  if (raw.data && typeof raw.data === "object" && !Array.isArray(raw.data) && (raw.data.id || raw.data.task_id)) {
    return Object.assign({}, raw, raw.data);
  }
  return raw;
}

function happyWanUsageFactsFromRequest(req, model) {
  const canonical = canonicalHappyWanModel(model);
  const spec = happyWanSpec(canonical);
  if (!spec) return null;

  let resTier = explicitResolution(req) || deriveResolutionTierFromSize(req.size);
  if (!resTier || !spec.resolutions.includes(resTier)) resTier = spec.defaultResolution;

  const hasRefVideo = (function () {
    const media = Array.isArray((req.input || {}).media) ? req.input.media : [];
    for (const item of media) {
      if (item && typeof item === "object" && trimmed(item.type).toLowerCase() === "reference_video") return true;
    }
    if (toStringOrRefList(req.reference_videos).length || toStringOrRefList(req.referenceVideos).length || toStringOrRefList(req.videos).length || toStringOrRefList(req.video_urls).length || toStringOrRefList(req.video).length) {
      return true;
    }
    if (Array.isArray(req.references)) {
      for (const item of req.references) {
        if (item && typeof item === "object" && trimmed(item.type).toLowerCase() === "video") return true;
      }
    }
    if (Array.isArray(req.content)) {
      for (const item of req.content) {
        if (item && typeof item === "object" && trimmed(item.type).toLowerCase() === "video_url") return true;
      }
    }
    return false;
  })();

  if (spec.billing === "per_request_res") {
    return {
      billing: spec.billing,
      model: canonical,
      resolution: resTier,
      requests: 1,
      hasRefVideo: hasRefVideo,
    };
  }

  const rawSec = req.duration !== undefined ? req.duration : req.seconds;
  let seconds = spec.defaultSeconds;
  if (rawSec !== undefined && rawSec !== null && trimmed(rawSec) !== "") {
    const n = Number(rawSec);
    if (spec.allowAutoDuration && n === -1) {
      // 自动时长（-1）按模型最大时长预扣，完成后按实测时长多退少补。
      seconds = spec.maxSeconds;
    } else if (Number.isFinite(n) && n > 0) {
      seconds = Math.min(Math.max(Math.round(n), spec.minSeconds), spec.maxSeconds);
    }
  }
  return {
    billing: spec.billing,
    model: canonical,
    resolution: resTier,
    seconds: seconds,
    video_ref_seconds: 0,
    hasRefVideo: hasRefVideo,
  };
}

function extractKlongMeasuredRefVideoSeconds(saved, body) {
  if (body && typeof body === "object" && body.usage && typeof body.usage === "object") {
    const st = trimmed(body.usage.state).toLowerCase();
    if (st === "provisional") return null;
    if (st === "final" && typeof body.usage.reference_video_seconds === "number" && Number.isFinite(body.usage.reference_video_seconds) && body.usage.reference_video_seconds >= 0) {
      const rawRef = body.usage.reference_video_seconds;
      return rawRef > 0 ? Math.min(Math.max(1, Math.round(rawRef)), 3600) : 0;
    }
  }
  if (saved && saved.hasRefVideo) return null;
  return 0;
}

export function parseSubmitResponse(ctx, resp) {
  const rawBody = resp.body || {};
  const body = upstreamWire(ctx) === "klong" ? unwrapKlongBody(rawBody) : rawBody;
  const output = body.output && typeof body.output === "object" && !Array.isArray(body.output) ? body.output : {};
  // TD/小恐龙上游回 {id}，官方 DashScope 回 {output:{task_id}}。
  const taskId = body.id || body.task_id || output.task_id;
  if (!taskId) throw new Error("task_id is empty");
  const result = { taskId, taskData: body };
  const hwFacts = happyWanUsageFactsFromRequest(ctx.requestBody || {}, ctx.upstreamModel || ctx.model);
  if (hwFacts && upstreamWire(ctx) === "klong") {
    result.state = { klong: hwFacts };
  }
  return result;
}

export function extractUsage(ctx) {
  if (ctx.action === "remix") return {};
  const req = ctx.requestBody || {};
  const hwFacts = happyWanUsageFactsFromRequest(req, ctx.upstreamModel || ctx.model);
  if (hwFacts) {
    if (hwFacts.billing === "per_request_res") {
      return { resolution: hwFacts.resolution, requests: 1 };
    }
    return {
      resolution: hwFacts.resolution,
      seconds: hwFacts.seconds,
      video_ref_seconds: 0,
    };
  }
  // 时长只取客户端声明值，不按模型名推断：自动时长（-1）由需要它的插件
  // 自行换算成预扣秒数，本协议无法确定时沿用 sora 的 4 秒默认，最终结算
  // 以上游返回的 usage 为准。
  let seconds = Number(req.seconds || req.duration || 4);
  if (!Number.isFinite(seconds) || seconds <= 0) seconds = 4;
  // 预扣费口径：成片（输出）+ 参考视频（输入，本地精确探测）。
  // 拆分写入 usage_facts，供任务日志展示输入/输出的计费构成。
  const outputSeconds = Math.min(seconds, 3600);
  const reference = Number(req._reference_seconds || 0);
  const referenceSeconds = Number.isFinite(reference) && reference > 0 ? Math.round(reference * 100) / 100 : 0;
  const totalSeconds = Math.min(outputSeconds + referenceSeconds, 3600);
  const explicit = explicitResolution(req);
  // 没传 resolution 也没传 size 时，沿用 sora 协议的历史默认值 720x1280，
  // 避免计费表达式落到 else 的最贵档；一旦显式给了 resolution 就不再伪造 size。
  const size = trimmed(req.size) || (explicit ? "" : "720x1280");
  const facts = { seconds: totalSeconds, output_seconds: outputSeconds };
  if (referenceSeconds > 0) facts.input_video_seconds = referenceSeconds;
  if (size) facts.size = size;
  // 计费表达式按档位判断，必须把档位一起回传，否则 u("resolution")
  // 取到空值会落到表达式的 else 分支（最贵档）。
  const resolution = explicit || resolutionForSize(size);
  if (resolution) facts.resolution = resolution;
  return facts;
}

export function extractUsageOnComplete(task, taskResult, body) {
  const savedKlong = task && task.state && typeof task.state === "object" && task.state.klong && typeof task.state.klong === "object"
    ? task.state.klong
    : null;
  if (savedKlong) {
    if (!taskResult || taskResult.status !== "SUCCESS") return {};
    const kBody = unwrapKlongBody(body || (task && task.data));
    const spec = happyWanSpec(savedKlong.model);
    let finalRes = savedKlong.resolution || (spec ? spec.defaultResolution : "480P");
    const reportedRes = explicitResolution(kBody);
    if (reportedRes && (!spec || spec.resolutions.includes(reportedRes))) {
      finalRes = reportedRes;
    }
    if (savedKlong.billing === "per_request_res") {
      return { resolution: finalRes, requests: 1 };
    }
    let finalSeconds = Number.isFinite(Number(savedKlong.seconds)) && Number(savedKlong.seconds) > 0 ? Number(savedKlong.seconds) : 5;
    const maxSec = spec ? spec.maxSeconds : 45;
    const candidates = [
      kBody.usage && typeof kBody.usage === "object" ? kBody.usage.seconds : undefined,
      kBody.duration_seconds,
      kBody.seconds,
      kBody.result && typeof kBody.result === "object" ? kBody.result.duration_s : undefined,
    ];
    for (const raw of candidates) {
      if (raw === undefined || raw === null || raw === "") continue;
      const n = Number(typeof raw === "string" ? raw.trim().replace(/s$/i, "").trim() : raw);
      if (Number.isFinite(n) && n > 0 && n <= maxSec) {
        finalSeconds = n;
        break;
      }
    }
    const refSec = extractKlongMeasuredRefVideoSeconds(savedKlong, kBody);
    return {
      resolution: finalRes,
      seconds: finalSeconds,
      video_ref_seconds: refSec !== null ? refSec : 0,
    };
  }

  const facts = {};
  const source = body || {};
  // 最终结算对齐上游口径：优先读响应里的 usage 块。TD 上游用
  // input_seconds/output_seconds，官方 DashScope 用
  // input_video_duration/output_video_duration/duration。
  const usage = source.usage && typeof source.usage === "object" ? source.usage : null;
  const usageUsable = usage !== null && (usage.usage_semantic === undefined || usage.usage_semantic === "final");
  const number = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };
  const inputSeconds = usageUsable ? number(usage.input_seconds ?? usage.input_video_duration) : 0;
  const outputSeconds = usageUsable ? number(usage.output_seconds ?? usage.output_video_duration) : 0;
  const totalSeconds = usageUsable ? number(usage.billable_seconds ?? usage.duration) : 0;
  if (inputSeconds + outputSeconds > 0) {
    facts.seconds = Math.min(inputSeconds + outputSeconds, 3600);
    if (inputSeconds > 0) facts.input_video_seconds = inputSeconds;
    if (outputSeconds > 0) facts.output_seconds = outputSeconds;
  } else if (totalSeconds > 0) {
    facts.seconds = Math.min(totalSeconds, 3600);
  } else {
    const seconds = Number(source.seconds || source.duration || 0);
    if (Number.isFinite(seconds) && seconds > 0) facts.seconds = Math.min(seconds, 3600);
  }
  const explicit = explicitResolution(source);
  const size = trimmed(source.size);
  if (["720x1280", "1280x720", "1792x1024", "1024x1792"].includes(size)) facts.size = size;
  let resolution = explicit || resolutionForSize(size);
  // 官方只回报 SR（如 720），没有档位字段。
  if (!resolution && usage) {
    const sr = Number(usage.SR);
    if (Number.isFinite(sr) && sr > 0) {
      const tier = String(Math.round(sr)) + "P";
      if (RESOLUTION_TIERS.includes(tier)) resolution = tier;
    }
  }
  if (resolution) facts.resolution = resolution;
  return facts;
}

export function buildQueryRequest(ctx) {
  const headers = { Authorization: "Bearer " + ctx.apiKey };
  const wire = upstreamWire(ctx);
  if (wire === "dashscope") {
    return { url: ctx.baseUrl + "/api/v1/tasks/" + encodeURIComponent(ctx.taskId), method: "GET", headers: headers };
  }
  const base = wire === "klong" ? klongBaseUrl(ctx) : ctx.baseUrl;
  return { url: base + "/v1/videos/" + encodeURIComponent(ctx.taskId), method: "GET", headers: headers };
}

export function parseTaskResult(ctx, body) {
  const wire = upstreamWire(ctx);
  const source = wire === "klong" ? unwrapKlongBody(body) : (body && typeof body === "object" ? body : {});
  const output = source.output && typeof source.output === "object" && !Array.isArray(source.output) ? source.output : {};
  // TD/小恐龙上游用顶层 status，官方 DashScope 用 output.task_status。
  const raw = trimmed(output.task_status || source.status).toLowerCase();
  const statuses = {
    queued: "QUEUED",
    pending: "QUEUED",
    submitted: "QUEUED",
    not_start: "QUEUED",
    processing: "IN_PROGRESS",
    in_progress: "IN_PROGRESS",
    running: "IN_PROGRESS",
    delivering: "IN_PROGRESS",
    completed: "SUCCESS",
    succeeded: "SUCCESS",
    success: "SUCCESS",
    failed: "FAILURE",
    failure: "FAILURE",
    error: "FAILURE",
    canceled: "FAILURE",
    cancelled: "FAILURE",
  };
  const mapped = statuses[raw];
  const savedKlong = ctx && ctx.state && typeof ctx.state === "object" && ctx.state.klong && typeof ctx.state.klong === "object"
    ? ctx.state.klong
    : null;
  if (mapped === "SUCCESS" && savedKlong && savedKlong.billing === "per_second_plus_ref") {
    const refSec = extractKlongMeasuredRefVideoSeconds(savedKlong, source);
    if (refSec === null) {
      return {
        status: "IN_PROGRESS",
        progress: "99%",
        taskData: source,
        state: ctx.state,
      };
    }
  }
  const result = { status: mapped || "UNKNOWN" };
  if (savedKlong) {
    result.taskData = source;
    result.state = ctx.state;
  }
  if (!mapped) result.reason = "unrecognized status: " + String(output.task_status || source.status || "");
  const progress = Number(String(source.progress ?? output.progress ?? "").replace(/%$/, ""));
  if (Number.isFinite(progress) && progress > 0 && progress < 100) result.progress = Math.round(progress) + "%";
  const message =
    trimmed(output.message) ||
    trimmed(source.error && typeof source.error === "object" ? source.error.message : source.error) ||
    trimmed(source.fail_reason) ||
    trimmed(source.message);
  if (result.status === "FAILURE") result.reason = message || "task failed";
  return result;
}

export function listArtifacts(task) {
  return task.status === "SUCCESS" ? [{ key: "video", type: "video", mimeType: "video/mp4" }] : [];
}

export function buildContentRequest(ctx) {
  if (ctx.artifactKey !== "video") throw new Error("artifact_not_found");
  const wire = upstreamWire(ctx);
  if (wire === "dashscope") {
    const data = ctx.data && typeof ctx.data === "object" ? ctx.data : {};
    const output = data.output && typeof data.output === "object" && !Array.isArray(data.output) ? data.output : {};
    const url = trimmed(output.video_url) || trimmed(output.videoUrl);
    if (!url) throw new Error("artifact_not_found");
    // 官方结果是对象存储的签名直链，无需渠道凭据。
    return { url: url, method: "GET", credentialless: true };
  }
  const base = wire === "klong" ? klongBaseUrl(ctx) : ctx.baseUrl;
  return {
    url: base + "/v1/videos/" + encodeURIComponent(ctx.upstreamTaskId) + "/content",
    method: (ctx.clientRequest && ctx.clientRequest.method) || "GET",
    headers: { Authorization: "Bearer " + ctx.apiKey },
  };
}

export const protocols = {};

// 动作只用于任务日志与对账展示，不影响计费。多参考素材（多图、参考视频或
// mode=multi_ref）记为 reference_to_video，与百炼插件保持同一口径。
function videoTaskAction(req, hasUploadedReference) {
  const taskType = trimmed(req && (req.omni_reference_task_type || req.task_mode)).toLowerCase();
  if (taskType === "edit") return "video_edit";
  if (taskType === "extend") return "video_extend";
  const input = req && typeof req.input === "object" && !Array.isArray(req.input) ? req.input : {};
  const media = Array.isArray(input.media) ? input.media : [];
  let hasVideo = false;
  let images = 0;
  for (const item of media) {
    const type = item && typeof item === "object" ? String(item.type || "") : "";
    if (type === "reference_video") hasVideo = true;
    else if (type === "reference_image") images += 1;
  }
  if (
    hasVideo ||
    images > 1 ||
    req.mode === "multi_ref" ||
    toStringOrRefList(req.reference_videos).length ||
    toStringOrRefList(req.reference_audios).length ||
    toStringOrRefList(req.reference_images).length ||
    (Array.isArray(req.references) && req.references.length)
  ) {
    return "reference_to_video";
  }
  if (images === 1 || hasUploadedReference || req.input_reference || req.image || req.first_frame || req.firstFrame) return "image_to_video";
  return "text_to_video";
}

const legacyRenderers = {
  openai_video: function (task) {
    const statuses = { NOT_START: "queued", SUBMITTED: "queued", QUEUED: "queued", IN_PROGRESS: "in_progress", SUCCESS: "completed", FAILURE: "failed" };
    const output = {
      id: task.task_id,
      object: "video",
      model: (task.properties || {}).origin_model_name || "",
      status: statuses[task.status] || "unknown",
      progress: Number(String(task.progress || "0").replace("%", "")),
      created_at: Number(task.created_at || 0),
    };
    const completedAt = Number(task.finished_at || task.updated_at || 0);
    if (completedAt > 0) output.completed_at = completedAt;
    if (task.status === "FAILURE") {
      output.error = { code: "video_generation_failed", message: "The video generation task failed." };
    }
    return output;
  },
};

function inferKlongFileMeta(file) {
  const field = trimmed(file && file.field).replace(/\[\]$/, "");
  const rawMime = trimmed(file && file.mimeType).split(";")[0].trim().toLowerCase();
  const fname = trimmed(file && file.filename).toLowerCase();
  if (["video", "video_url", "videos", "reference_videos", "referenceVideos"].includes(field) || rawMime.startsWith("video/") || /\.(mp4|mov|webm|avi|mpeg|mpg)$/.test(fname)) {
    const mime = rawMime.startsWith("video/") ? rawMime : (fname.endsWith(".mov") ? "video/quicktime" : (fname.endsWith(".webm") ? "video/webm" : "video/mp4"));
    return { category: "video", mime: mime, limit: MAX_KLONG_VIDEO_BYTES };
  }
  if (["audio", "audios", "reference_audios", "referenceAudios"].includes(field) || rawMime.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|flac)$/.test(fname)) {
    const mime = rawMime.startsWith("audio/") ? rawMime : (fname.endsWith(".wav") ? "audio/wav" : (fname.endsWith(".m4a") ? "audio/mp4" : "audio/mpeg"));
    return { category: "audio", mime: mime, limit: MAX_KLONG_AUDIO_BYTES };
  }
  let imgMime = rawMime.startsWith("image/") ? rawMime : "image/jpeg";
  if (!rawMime.startsWith("image/")) {
    if (fname.endsWith(".png")) imgMime = "image/png";
    else if (fname.endsWith(".webp")) imgMime = "image/webp";
    else if (fname.endsWith(".gif")) imgMime = "image/gif";
  }
  return { category: "image", mime: imgMime, limit: MAX_KLONG_IMAGE_BYTES };
}

function decodeHappyWanMultipart(ctx) {
  const fields = (ctx.body && ctx.body.fields) || {};
  const req = {};
  const arrayFields = new Set([
    "images", "reference_images", "referenceImages", "image_urls",
    "videos", "reference_videos", "referenceVideos", "video_urls",
    "audios", "reference_audios", "referenceAudios", "audio_urls",
  ]);
  const jsonFields = new Set(["content", "references", "metadata", "parameters"]);
  for (const rawKey of Object.keys(fields)) {
    const key = rawKey.replace(/\[\]$/, "");
    const values = fields[rawKey] || [];
    if (!values.length) continue;
    if (jsonFields.has(key) || (arrayFields.has(key) && values.length === 1 && (trimmed(values[0]).startsWith("[") || trimmed(values[0]).startsWith("{")))) {
      try {
        req[key] = JSON.parse(values[0]);
      } catch (e) {
        throw new Error(key + " must be valid JSON");
      }
    } else if (arrayFields.has(key)) {
      req[key] = values;
    } else {
      if (values.length > 1) throw new Error(key + " must be provided once");
      req[key] = values[0];
    }
  }

  let totalBytes = 0;
  for (const file of (ctx.body && ctx.body.files) || []) {
    const cleanField = trimmed(file && file.field).replace(/\[\]$/, "");
    if (!KLONG_SINGLE_FILE_FIELDS.has(cleanField) && !KLONG_MULTI_FILE_FIELDS.has(cleanField)) {
      throw new Error("unexpected file field: " + (cleanField || "unknown"));
    }
    if (!trimmed(file.ref)) throw new Error("missing uploaded file ref for " + cleanField);
    const info = inferKlongFileMeta(file);
    if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > info.limit) {
      throw new Error("uploaded " + info.category + " exceeds size limit");
    }
    totalBytes += file.size;
    if (totalBytes > MAX_KLONG_TOTAL_UPLOAD_BYTES) {
      throw new Error("total uploaded media size exceeds 200 MiB");
    }
    const placeholder = {
      __fileRef: file.ref,
      encoding: "dataUrl",
      mimeType: info.mime,
      maxBytes: info.limit,
    };
    if (KLONG_SINGLE_FILE_FIELDS.has(cleanField)) {
      if (cleanField === "input_reference" && req.input_reference !== undefined) {
        const prev = req.input_reference;
        delete req.input_reference;
        req.reference_images = toStringOrRefList(req.reference_images).concat([prev, placeholder]);
      } else if (req[cleanField] !== undefined) {
        throw new Error(cleanField + " must be provided once");
      } else {
        req[cleanField] = placeholder;
      }
    } else {
      const targetKey = info.category === "video"
        ? "reference_videos"
        : (info.category === "audio" ? "reference_audios" : "reference_images");
      req[targetKey] = toStringOrRefList(req[targetKey]).concat([placeholder]);
    }
  }

  return normalizeWanBody(req);
}

protocols.openai_video = {
  decodeRequest: function (ctx) {
    if (!ctx.body || (ctx.body.kind !== "json" && ctx.body.kind !== "multipart")) throw new Error("JSON or multipart body required");
    if (ctx.body.kind === "json") {
      if (!ctx.body.value || Array.isArray(ctx.body.value)) throw new Error("JSON object required");
      // 官方风格与站内风格都先归一成 TD 契约，之后的驱动钩子只认这一种形状。
      const req = normalizeWanBody(ctx.body.value);
      const seconds = req.seconds === undefined ? req.duration : req.seconds;
      // -1 为自动时长（wan3.0-video / happywan-官方满血 支持），与 1–3600 一并放行
      if (seconds !== undefined && (!Number.isFinite(Number(seconds)) || (Number(seconds) <= 0 && Number(seconds) !== -1) || Number(seconds) > 3600))
        throw new Error("seconds must be -1 (auto) or between 1 and 3600");
      return {
        kind: "submit",
        model: ctx.model,
        action: videoTaskAction(req, false),
        requestBody: Object.assign({}, req, { model: ctx.model }),
      };
    }
    if (happyWanSpec(ctx.upstreamModel || ctx.model)) {
      const req = decodeHappyWanMultipart(ctx);
      const seconds = req.seconds === undefined ? req.duration : req.seconds;
      if (seconds !== undefined && (!Number.isFinite(Number(seconds)) || (Number(seconds) <= 0 && Number(seconds) !== -1) || Number(seconds) > 3600))
        throw new Error("seconds must be -1 (auto) or between 1 and 3600");
      return {
        kind: "submit",
        model: ctx.model,
        action: videoTaskAction(req, ((ctx.body && ctx.body.files) || []).length > 0),
        requestBody: Object.assign({}, req, { model: ctx.model }),
      };
    }
    const first = function (name) {
      const values = (ctx.body.fields || {})[name] || [];
      if (values.length > 1) throw new Error(name + " must be provided once");
      return values[0];
    };
    const req = {};
    const fields = ctx.body.fields || {};
    for (const name of Object.keys(fields)) {
      req[name] = first(name);
    }
    let hasInputReferenceFile = false;
    for (const file of ctx.body.files || []) {
      if (file.field !== "input_reference") throw new Error("unexpected file field: " + file.field);
      if (hasInputReferenceFile) throw new Error("input_reference must be provided once");
      hasInputReferenceFile = true;
    }
    if (req.metadata !== undefined) {
      let parsed;
      try {
        parsed = JSON.parse(req.metadata);
      } catch (e) {
        throw new Error("metadata must be a JSON object string");
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("metadata must be a JSON object string");
      req.metadata = parsed;
    }
    if (req.seconds !== undefined) req.seconds = Number(req.seconds);
    else if (req.duration !== undefined) req.seconds = Number(req.duration);
    const seconds = req.seconds === undefined ? req.duration : req.seconds;
    // -1 为自动时长（wan3.0-video 支持），与 1–3600 一并放行
    if (seconds !== undefined && (!Number.isFinite(Number(seconds)) || (Number(seconds) <= 0 && Number(seconds) !== -1) || Number(seconds) > 3600))
      throw new Error("seconds must be -1 (auto) or between 1 and 3600");
    return {
      kind: "submit",
      model: ctx.model,
      action: videoTaskAction(req, hasInputReferenceFile),
      requestBody: Object.assign({}, req, { model: ctx.model }),
    };
  },
  render: function (ctx, task) {
    if (task.data && typeof task.data === "object" && !Array.isArray(task.data)) return task.data;
    return legacyRenderers.openai_video(task);
  },
};

// ---- 官方 DashScope 入口 ----
// 入站按 Wan3 官方文档的 shape（input.prompt / parameters.duration 等），
// 出站仍是站内 TD 契约；查询把站内任务对象还原成官方 output 信封。
function dashScopeStatus(status) {
  switch (String(status || "").toUpperCase()) {
    case "NOT_START":
    case "SUBMITTED":
    case "QUEUED":
      return "PENDING";
    case "IN_PROGRESS":
      return "RUNNING";
    case "SUCCESS":
      return "SUCCEEDED";
    case "FAILURE":
      return "FAILED";
    case "CANCELED":
    case "CANCELLED":
      return "CANCELED";
    default:
      return "UNKNOWN";
  }
}

function dashScopeUsage(task) {
  const facts = task && task.data && typeof task.data === "object" ? task.data.usage : null;
  if (!facts || typeof facts !== "object" || Array.isArray(facts)) return null;
  const usage = { video_count: 1 };
  for (const [target, source] of [
    ["duration", "billable_seconds"],
    ["input_video_duration", "input_video_seconds"],
    ["output_video_duration", "output_video_seconds"],
  ]) {
    const value = Number(facts[source]);
    if (Number.isFinite(value) && value >= 0) usage[target] = value;
  }
  // 兼容小恐龙返回的 usage.seconds / usage.reference_video_seconds
  if (usage.output_video_duration === undefined && facts.seconds !== undefined) {
    const outSec = Number(facts.seconds);
    if (Number.isFinite(outSec) && outSec >= 0) usage.output_video_duration = outSec;
  }
  if (usage.input_video_duration === undefined && facts.reference_video_seconds !== undefined) {
    const refSec = Number(facts.reference_video_seconds);
    if (Number.isFinite(refSec) && refSec >= 0) usage.input_video_duration = refSec;
  }
  if (usage.duration === undefined && (usage.output_video_duration !== undefined || usage.input_video_duration !== undefined)) {
    usage.duration = (usage.output_video_duration || 0) + (usage.input_video_duration || 0);
  }
  return Object.keys(usage).length > 1 ? usage : null;
}

export const native = {
  createWanTask: function (ctx) {
    if (!ctx.body || ctx.body.kind !== "json" || !ctx.body.value || typeof ctx.body.value !== "object" || Array.isArray(ctx.body.value))
      throw new Error("JSON object required");
    const req = normalizeWanBody(ctx.body.value);
    if (!trimmed(req.model)) throw new Error("model is required");
    return {
      kind: "submit",
      model: req.model,
      action: videoTaskAction(req, false),
      requestBody: Object.assign({}, req, { model: req.model }),
    };
  },
  wanTaskCreated: function (ctx, task) {
    return {
      request_id: task.task_id,
      output: { task_id: task.task_id, task_status: "PENDING" },
    };
  },
  wanTaskStatus: function (ctx, task) {
    const output = { task_id: task.task_id, task_status: dashScopeStatus(task.status) };
    const artifact = ctx && ctx.artifacts && ctx.artifacts.video;
    if (artifact && trimmed(artifact.url)) output.video_url = artifact.url;
    if (trimmed(task.progress)) output.progress = task.progress;
    if (task.status === "FAILURE") {
      output.code = "VideoGenerationFailed";
      output.message = task.fail_reason || "video generation failed";
    }
    const body = { request_id: task.task_id, output: output };
    const usage = dashScopeUsage(task);
    if (usage) body.usage = usage;
    return body;
  },
};
