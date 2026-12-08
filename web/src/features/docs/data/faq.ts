/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import type { DocPageDef } from '../types'

export const faqPage: DocPageDef = {
  id: 'faq',
  category: 'support',
  title: '常见问题 (FAQ)',
  subtitle:
    '汇总鉴权、模型名称、Base URL 规则、Wan 3.0 视频与语音接口排查指南。',
  sections: [],
  faqs: [
    {
      id: 'faq-invalid-key',
      question: '报错 invalid api key 或无可用渠道怎么办？',
      answers: [
        '检查 API Key 是否完整复制（以 sk- 开头，前后不要带空格或换行）。',
        '打开令牌查询页（https://www.shwll.cn/token/query）确认令牌未过期且剩余额度充足。',
        '确认当前令牌所属的「可用模型分组」包含你要调用的目标模型。',
      ],
    },
    {
      id: 'faq-model-not-found',
      question: '报错 model not found / 模型不存在？',
      answers: [
        '先调用 GET https://www.shwll.cn/v1/models 查看当前令牌可见的模型列表。',
        '模型 ID 严格区分大小写与连字符（例如 wan3.0-video、gpt-image-2.5-flare、qwen-audio-3.1-tts-plus），请与列表保持完全一致。',
      ],
    },
    {
      id: 'faq-base-url',
      question: '客户端填 Base URL 到底要不要带 /v1？',
      answers: [
        'OpenAI 兼容 SDK / 客户端（OpenAI Python/Node SDK、Kimi Code、ZCode、Cline、Continue、Cursor、Codex）：需要带 /v1，填 https://www.shwll.cn/v1。',
        'Anthropic SDK / Claude Code / cc-switch（Claude 页）：不带 /v1，填 https://www.shwll.cn。',
        'Wan 3.0 视频（/api/v1/services/aigc/video-generation/video-synthesis）与 Qwen TTS（/tts/api/v1/services/aigc/multimodal-generation/generation）：直接使用完整接口路径。',
      ],
    },
    {
      id: 'faq-wan3-async',
      question: '调用 Wan 3.0 视频接口报错缺少异步头或参数无效？',
      answers: [
        '创建任务必须携带请求头 X-DashScope-Async: enable。',
        '分辨率 parameters.resolution 必须大写（480P / 720P / 1080P）；duration 为整数 2~30 或 -1。',
        '使用 file 或 link 作为参考素材时，两者互斥，且必须设置 parameters.prompt_extend 为 true。',
      ],
    },
    {
      id: 'faq-tts-url',
      question: 'qwen-audio-3.1-tts-plus 接口路径为什么带 /tts？',
      answers: [
        '本站语音合成独立路由为 https://www.shwll.cn/tts/api/v1/services/aigc/multimodal-generation/generation，请求体与阿里云百炼官方文档一致，返回结果中包含 output.audio.url。',
      ],
    },
    {
      id: 'faq-stream-timeout',
      question: '流式输出断断续续或长文本首字较慢？',
      answers: [
        '长上下文（大输入 Token）或推理类模型的首字延迟较高属于正常现象，建议适当调高客户端超时时间（如 60~120 秒）。',
        '若网络波动导致 SSE 中断，重试即可；视频类异步任务若超时请先用 task_id 查询状态，勿盲目重投。',
      ],
    },
  ],
}
