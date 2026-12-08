# Wan3 官方协议插件（aliwan3）

入站统一阿里官方 DashScope 协议，出站按渠道配置转成对应上游的线协议：

- 官方协议上游（阿里百炼 / DashScope 兼容网关）→ 官方 body 直达
- 站内 TD 契约上游（自建或中转网关）→ `/v1/videos` + `X-TD-Contract: td.video.v1`

纯插件实现，**不需要改任何宿主代码**：判断依据只有渠道的 `other` 配置、
渠道 Base URL 和 `ctx.upstream`。

## 导入

控制台 → 插件 → 上传，key `aliwan3`，源码为本目录的 `plugin.js`。
上传后按渠道启用：插件声明了 `channelTypes: [1, 17]`，OpenAI 型渠道和阿里百炼渠道
都能绑定；不启用的渠道行为不变。

停用或删除插件即回退到内置插件（type=1 回 sora，type=17 回 alibaba）。

## 上游线协议怎么选

按优先级：

1. 「任务插件」类型（61）渠道：编辑页的「上游视频协议」下拉框（`auto` / `dashscope` / `td`）
2. 内置类型渠道（1 / 17）的 `other.video_wire`，值 `dashscope` 或 `td`
3. 未指定时按渠道 Base URL：含 `dashscope` 或 `aliyuncs.com` → 官方协议
4. 其余 → 站内 TD 契约

第 1 项由 `meta.channelConfig` 声明，只在绑定插件的任务插件渠道上渲染；内置渠道类型保留
自己的渠道表单，`ctx.config` 为空，只能走 `other`（控制台无输入框，需通过渠道 API 写入）。

渠道 other 是一个 JSON 字符串，在渠道编辑页的「其他设置」里加：

```json
{"video_wire": "dashscope"}
```

同一插件可以同时服务两类渠道：官方协议的渠道不用配（域名自动识别），
指向自建网关的渠道配 `{"video_wire": "td"}` 或直接留空走默认。

## 入站接口

| 入口 | 说明 |
|---|---|
| `POST /api/v1/services/aigc/video-generation/video-synthesis` | 官方 DashScope 风格，返回 `{request_id, output:{task_id, task_status:"PENDING"}}` |
| `GET /api/v1/tasks/{task_id}` | 返回 `output.task_status` / `video_url` / `usage` |
| `POST /ai-open-platform-api/api/v1/services/aigc/video-generation/video-synthesis` | 前置反代不剥前缀时使用 |
| `GET /ai-open-platform-api/api/v1/tasks/{task_id}` | 同上 |
| `POST /v1/videos` | 官方风格和站内风格都能吃 |

`X-DashScope-Async: enable` 不需要特别处理，路由命中即提交。

## 字段映射

| 官方写法 | 站内 TD 契约 |
|---|---|
| `input.prompt` | 顶层 `prompt` |
| `parameters.duration` / `parameters.seconds` | 顶层 `duration`（数字；`-1` 保留为自动时长） |
| `parameters.resolution` | 顶层 `resolution`（统一大写补 `P`，也能从 `size` 反推） |
| `parameters.ratio` | 顶层 `ratio` |
| `input.media` | 原样保留 |
| `input.img_url` / `first_frame_url` / `last_frame_url` / `audio_url` | 折成 `input.media[]` 的 `first_frame` / `last_frame` / `reference_audio` |
| `parameters.audio` / `prompt_extend` / `seed` / `watermark` | 保留在 `parameters`（TD 出站时 `-prime` 清空为 `{}`） |
| 未给 `mode` | 按素材推导 `text_to_video` / `image_to_video` / `first_last_frame` / `multi_ref` |

出站到官方协议时反向还原：`prompt` 回 `input.prompt`，`duration/resolution/ratio` 回
`parameters`，并带 `X-DashScope-Async: enable`。

## 计费

`usageSchema` 与内置 sora 一致（`seconds` / `resolution` / `size`）。
在阿里百炼渠道启用本插件后，`wan3.0-video` 的计价 provider 从 `alibaba` 变成
`aliwan3`，需要在模型定价里为该 provider 配一条表达式（可直接沿用现有表达式），
否则提交会返回 `400 model_price_error`。
