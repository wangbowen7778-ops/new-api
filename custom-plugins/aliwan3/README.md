# Wan3 / HappyWan 官方协议插件（aliwan3）

入站统一阿里官方 DashScope 协议（也兼容 `/v1/videos`），出站按渠道配置转成对应上游的线协议：

- 官方协议上游（阿里百炼 / DashScope 兼容网关）→ 官方 body 直达
- 站内 TD 契约上游（自建或中转网关）→ `/v1/videos` + `X-TD-Contract: td.video.v1`
- 小恐龙上游（`https://api.klong.lat`，仅 HappyWan 系列）→ `/v1/videos`（小恐龙平铺字段）

纯插件实现，**不需要改任何宿主代码**：判断依据只有渠道的 `upstream_wire` / `other` 配置、
渠道 Base URL 和 `ctx.upstream`。

## 导入

控制台 → 插件 → 上传，key `aliwan3`，源码为本目录的 `plugin.js`。
上传后按渠道启用：插件声明了 `channelTypes: [1, 17]`，也支持「任务插件」类型（61）渠道。
小恐龙渠道建议新建「任务插件」类型（61）渠道，绑定 `aliwan3`：
- Base URL：`https://api.klong.lat`
- 上游视频协议：`auto`（自动按域名识别）或显式选 `小恐龙 (/v1/videos)`
- 模型：配置 `happywan-官方满血`、`happywan`、`happywan-fixed`（无需配 Wan3 模型，不影响现有 Wan3 渠道）

停用或删除插件即回退到内置插件（type=1 回 sora，type=17 回 alibaba）。

## 上游线协议怎么选

按优先级：

1. 「任务插件」类型（61）渠道：编辑页的「上游视频协议」下拉框（`auto` / `dashscope` / `td` / `klong`）
2. 内置类型渠道（1 / 17）的 `other.video_wire`，值 `dashscope`、`td` 或 `klong`
3. 未指定时按渠道 Base URL：
   - 含 `klong.lat` 或 `klong-ai.com` → 小恐龙（`klong`）
   - 含 `dashscope` 或 `aliyuncs.com` → 官方协议（`dashscope`）
4. 其余 → 站内 TD 契约（`td`）

第 1 项由 `meta.channelConfig` 声明，只在绑定插件的任务插件渠道上渲染；内置渠道类型保留
自己的渠道表单，`ctx.config` 为空，只能走 `other`（控制台无输入框，需通过渠道 API 写入）。

渠道 other 是一个 JSON 字符串，在渠道编辑页的「其他设置」里加：

```json
{"video_wire": "dashscope"}
```

同一插件可以同时服务三类渠道：官方协议和小恐龙渠道按域名自动识别，
指向自建 TD 网关的渠道配 `{"video_wire": "td"}` 或直接留空走默认。

## 入站接口

| 入口 | 说明 |
|---|---|
| `POST /api/v1/services/aigc/video-generation/video-synthesis` | 官方 DashScope 风格，返回 `{request_id, output:{task_id, task_status:"PENDING"}}` |
| `GET /api/v1/tasks/{task_id}` | 返回 `output.task_status` / `video_url` / `usage` |
| `POST /ai-open-platform-api/api/v1/services/aigc/video-generation/video-synthesis` | 前置反代不剥前缀时使用 |
| `GET /ai-open-platform-api/api/v1/tasks/{task_id}` | 同上 |
| `POST /v1/videos` | 官方风格、TD 风格及 HappyWan `multipart/form-data` 本地文件直传均可使用 |

`X-DashScope-Async: enable` 不需要特别处理，路由命中即提交。

## 字段映射

| 官方写法 | 站内 TD 契约 | 小恐龙（HappyWan） |
|---|---|---|
| `input.prompt` | 顶层 `prompt` | 顶层 `prompt` |
| `parameters.duration` / `parameters.seconds` | 顶层 `duration`（`-1` 保留） | 顶层 `seconds`（`happywan-官方满血` 支持 `-1`；`happywan-fixed` 传 `4` 自动升 `5`） |
| `parameters.resolution` | 顶层 `resolution`（大写补 `P`） | 顶层 `resolution`（小写 `480p`/`720p`/`1080p`） |
| `parameters.ratio` | 顶层 `ratio` | 顶层 `aspect_ratio` |
| `parameters.reference_task_type` | — | `omni_reference_task_type`（`edit`/`extend` 仅 `happywan-官方满血`） |
| `input.media`（`first_frame` / `last_frame` / `reference_*`） | 原样保留在 `input.media` | 拆为 `first_frame` / `last_frame` / `reference_images` / `reference_videos` / `reference_audios`（不支持 `file`/`link`） |
| `parameters.audio` / `watermark` / `seed` | 保留在 `parameters`（`-prime` 清空） | `enable_audio` / `watermark` / `seed`（`prompt_extend` 自动忽略） |

出站到官方协议时反向还原：`prompt` 回 `input.prompt`，`duration/resolution/ratio` 回
`parameters`，并带 `X-DashScope-Async: enable`。

## 计费

- **Wan 3.0**（`wan3.0-video`、`wan3.0-video-prime`）：沿用根级 `usageSchema`（`seconds` / `resolution` / `size`），不受任何影响。
- **HappyWan 按秒**（`happywan`、`happywan-官方满血`）：使用独立 `usageProfiles`（`resolution` / `seconds` / `video_ref_seconds`），`-1` 自动时长按 45 秒预扣，完成后按小恐龙回报的实测输出秒数与参考视频秒数多退少补。
- **HappyWan 按条**（`happywan-fixed`）：使用独立 `usageProfiles`（`resolution` / `requests`，支持 `480P` / `720P` 一口价，5–45 秒同价且参考视频不加收）。
