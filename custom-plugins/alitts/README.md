# 百炼语音合成插件（alitts）

百炼同步 TTS 的插件实现，**按官方输入字符规则计费**，不依赖宿主改代码。

实时对话模型（`qwen-audio-3.1-realtime-flash`）走 WebSocket，插件体系接管不了，不在本插件范围内。

## 为什么用任务插件

纯 relay（provider）插件被框架禁止声明 `usageSchema`，没法提供计费量；任务插件可以。百炼 TTS 是同步接口，用「提交即完成」（`immediate SUCCESS`）就能套进任务体系：插件算出字符数交给宿主，宿主按任务表达式结算，分组倍率、任务日志、定价页展示都和普通任务一致。

## 导入与启用

控制台 → 插件 → 上传，key `alitts`，源码为本目录的 `plugin.js`。
声明了 `channelTypes: [17]`，导入后自动接管阿里百炼渠道上这三个模型的调用：

```
qwen-audio-3.1-tts-plus
qwen-audio-3.1-tts-flash
qwen3-tts-flash
```

## 调用

```
POST {BASE_URL}/tts/api/v1/services/aigc/multimodal-generation/generation
Authorization: Bearer <本站令牌>
Content-Type: application/json

{
  "model": "qwen3-tts-flash",
  "input": { "text": "你好，欢迎使用。", "voice": "Cherry", "format": "wav" }
}
```

返回百炼原样的信封：

```json
{"request_id": "...", "output": {"audio": {"url": "https://...wav", "id": "...", "expires_at": 1796719804}}}
```

`input.text_prompt` 也兼容（官方旧写法）。路径固定带 `/tts` 前缀，因为 `/api/v1/services/aigc/multimodal-generation/generation` 已被内置 alibaba 插件占用给图片模型。

## 计费

字符折算按官方规则：**汉字（含日韩汉字）2 字符**，字母、数字、标点、空格、日文假名、韩文字母各 1 字符，SSML 标签不计。插件把这个字符数作为 `characters` 用量交给宿主。

在「模型定价 → 计费表达式」里配（系数即每百万字符的价格，按北京价）：

```
qwen-audio-3.1-tts-plus   →  u("characters") * 140
qwen3-tts-flash           →  u("characters") * 80
qwen-audio-3.1-tts-flash  →  按 token 计费，需另配 u("characters") 与 token 的换算系数
```

分组折扣由 `group_ratio` 自动乘，实际售价 = 官方价 × 分组倍率。

示例：2000 字符（约 1000 个汉字）按 `u("characters") * 140` 结算 = 0.28，即 0.28 元。

## 注意

- 渠道上的模型名必须与上游一致。当前上游实际只有 `qwen3-tts-flash` / `qwen3-tts-flash-realtime`，配 `qwen-audio-3.1-tts-plus` 需要在渠道里加 model_mapping，否则上游认不出。
- 音频地址是对象存储的签名直链，过期后需要重新合成；插件把 `expires_at` 一并存进任务数据。
- 结果只保留音频 URL，不代理音频字节；需要站内直链再加一个取件接口。
