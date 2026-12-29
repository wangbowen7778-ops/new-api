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

export const BASE_URL = 'https://www.shwll.cn'

export const overviewPage: DocPageDef = {
  id: 'overview',
  category: 'getting-started',
  title: '快速开始与鉴权',
  subtitle:
    '一站式聚合文本对话、图像生成、视频生成（Wan 3.0）与语音合成（Qwen Audio TTS）模型接口，只需一个 sk- 令牌即可全模态调用。',
  badge: 'Start Here',
  sections: [
    {
      id: 'endpoints-overview',
      title: '服务地址与协议总览',
      summary:
        '按模型模态区分对应接口路径。所有接口统一使用控制台创建的 sk- 令牌进行鉴权。',
      extraTables: [
        {
          title: '核心接口一览',
          columns: ['模型类别', '协议风格', '请求地址', '代表模型'],
          rows: [
            [
              '文本对话',
              'OpenAI 兼容',
              `${BASE_URL}/v1/chat/completions`,
              'claude-sonnet-4-5、gpt-4o、gemini-2.5-pro',
            ],
            [
              '文本对话',
              'Claude (Anthropic)',
              `${BASE_URL}/v1/messages`,
              'claude-sonnet-4-5、claude-opus-4',
            ],
            [
              '文本对话',
              'Gemini 原生',
              `${BASE_URL}/v1beta/models/{model}:generateContent`,
              'gemini-2.5-pro、gemini-2.5-flash',
            ],
            [
              '图像生成',
              'OpenAI Images',
              `${BASE_URL}/v1/images/generations`,
              'gpt-image-2.5-flare、gpt-image-1',
            ],
            [
              '图像编辑',
              'OpenAI Images Edit',
              `${BASE_URL}/v1/images/edits`,
              'gpt-image-2.5-flare、gpt-image-1',
            ],
            [
              '视频生成',
              '阿里云百炼 (DashScope)',
              `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`,
              'wan3.0-video、wan3.0-video-prime、happywan-官方满血、happywan、happywan-fixed',
            ],
            [
              '语音合成',
              '百炼多模态 TTS',
              `${BASE_URL}/tts/api/v1/services/aigc/multimodal-generation/generation`,
              'qwen-audio-3.1-tts-plus',
            ],
            [
              '实时语音',
              'Realtime WebSocket',
              'wss://www.shwll.cn/v1/realtime?model={model}',
              'qwen-audio-3.1-realtime-flash',
            ],
            [
              '通用模型列表',
              'OpenAI Models',
              `${BASE_URL}/v1/models`,
              '返回当前令牌可用的全部模型 ID',
            ],
          ],
        },
      ],
      callouts: [
        {
          tone: 'tip',
          title: '关于 Base URL 是否带 /v1 的判断规则',
          items: [
            'OpenAI SDK 与多数 OpenAI 兼容客户端（Kimi Code、ZCode、WorkBuddy、Continue、Cline、Cursor 等）需要填写带 /v1 的地址：https://www.shwll.cn/v1。',
            'Anthropic SDK / Claude Code / cc-switch 不带 /v1，直接填写：https://www.shwll.cn。',
            '阿里云百炼视频（wan3.0）与语音（qwen-audio-3.1-tts-plus）请直接使用完整接口路径，不要额外拼接 /v1。',
          ],
        },
      ],
    },
    {
      id: 'authentication',
      title: '获取令牌与鉴权方式',
      summary:
        '登录站点控制台 → 「令牌」页面 → 新建令牌，复制以 sk- 开头的 API Key。支持三种主流鉴权请求头，效果完全一致。',
      headers: [
        {
          name: 'Authorization',
          value: 'Bearer sk-你的令牌',
          description:
            '通用标准鉴权头（推荐，适用于 OpenAI / 百炼 / 图像 / 语音等全部接口）',
        },
        {
          name: 'x-api-key',
          value: 'sk-你的令牌',
          description: 'Anthropic (Claude) 风格鉴权头',
        },
        {
          name: 'x-goog-api-key',
          value: 'sk-你的令牌',
          description:
            'Google Gemini 风格鉴权头（也支持 URL 参数 ?key=sk-你的令牌）',
        },
      ],
    },
    {
      id: 'models-and-usage',
      title: '查看可用模型与查询用量',
      summary:
        '调用 /v1/models 可获取当前令牌可用的完整模型列表；打开 /token/query 或调用 /api/log/token 可实时查看额度与调用明细。',
      method: 'GET',
      endpoint: `${BASE_URL}/v1/models`,
      protocolTag: 'OpenAI 兼容',
      scenarios: [
        {
          id: 'list-models',
          title: '查询可用模型列表',
          description: '模型 ID 大小写敏感，请以接口实际返回的 id 字段为准。',
          snippets: [
            {
              id: 'models-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1/models' \\
  -H 'Authorization: Bearer sk-你的令牌'`,
            },
            {
              id: 'models-python',
              label: 'Python',
              language: 'python',
              code: `from openai import OpenAI

client = OpenAI(
    api_key="sk-你的令牌",
    base_url="${BASE_URL}/v1",
)

models = client.models.list()
for m in models.data:
    print(m.id)`,
            },
            {
              id: 'models-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: 'sk-你的令牌',
  baseURL: '${BASE_URL}/v1',
})

const models = await client.models.list()
for (const m of models.data) {
  console.log(m.id)
}`,
            },
          ],
          responseExample: `{
  "object": "list",
  "data": [
    { "id": "claude-sonnet-4-5", "object": "model", "owned_by": "anthropic" },
    { "id": "gpt-image-2.5-flare", "object": "model", "owned_by": "openai" },
    { "id": "wan3.0-video", "object": "model", "owned_by": "alibaba" },
    { "id": "qwen-audio-3.1-tts-plus", "object": "model", "owned_by": "alibaba" }
  ]
}`,
        },
        {
          id: 'query-token-logs',
          title: '查询令牌调用日志',
          description:
            '除网页端令牌查询页（https://www.shwll.cn/token/query）外，也支持通过接口拉取明细。',
          snippets: [
            {
              id: 'log-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/api/log/token' \\
  -H 'Authorization: Bearer sk-你的令牌'`,
            },
          ],
        },
      ],
    },
  ],
}
