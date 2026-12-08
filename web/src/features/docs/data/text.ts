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
import { BASE_URL } from './overview'

export const textOpenAIPage: DocPageDef = {
  id: 'text-openai',
  category: 'text',
  title: 'OpenAI 对话接口',
  subtitle:
    '最通用的文本对话接口，兼容 OpenAI 官方协议，可直接调用 GPT、Claude、Gemini、DeepSeek、Qwen 等全部文本模型。',
  badge: '推荐',
  models: ['claude-sonnet-4-5', 'gpt-4o', 'gemini-2.5-pro', 'deepseek-r1'],
  sections: [
    {
      id: 'openai-chat',
      title: '创建对话补全 (Chat Completions)',
      summary:
        '支持标准非流式返回和 SSE 流式输出（stream: true），兼容函数调用、视觉理解与多轮对话。',
      method: 'POST',
      endpoint: `${BASE_URL}/v1/chat/completions`,
      protocolTag: 'OpenAI 兼容',
      headers: [
        {
          name: 'Authorization',
          value: 'Bearer sk-你的令牌',
          description: '平台 API Key',
        },
        {
          name: 'Content-Type',
          value: 'application/json',
          description: 'JSON 请求体',
        },
      ],
      scenarios: [
        {
          id: 'chat-basic',
          title: '基础对话（非流式）',
          description: '等待完整回复后一次性返回 JSON 结果。',
          snippets: [
            {
              id: 'openai-basic-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1/chat/completions' \\
  -H 'Authorization: Bearer sk-你的令牌' \\
  -H 'Content-Type: application/json' \\
  -d '{
  "model": "claude-sonnet-4-5",
  "messages": [
    { "role": "system", "content": "你是一个专业、简洁的技术助手。" },
    { "role": "user", "content": "你好，请用一句话介绍你自己。" }
  ],
  "stream": false
}'`,
            },
            {
              id: 'openai-basic-python',
              label: 'Python',
              language: 'python',
              code: `from openai import OpenAI

client = OpenAI(
    api_key="sk-你的令牌",
    base_url="${BASE_URL}/v1",
)

response = client.chat.completions.create(
    model="claude-sonnet-4-5",
    messages=[
        {"role": "system", "content": "你是一个专业、简洁的技术助手。"},
        {"role": "user", "content": "你好，请用一句话介绍你自己。"},
    ],
)

print(response.choices[0].message.content)`,
            },
            {
              id: 'openai-basic-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: 'sk-你的令牌',
  baseURL: '${BASE_URL}/v1',
})

const response = await client.chat.completions.create({
  model: 'claude-sonnet-4-5',
  messages: [
    { role: 'system', content: '你是一个专业、简洁的技术助手。' },
    { role: 'user', content: '你好，请用一句话介绍你自己。' },
  ],
})

console.log(response.choices[0].message.content)`,
            },
          ],
          responseExample: `{
  "id": "chatcmpl-9x8a7b6c",
  "object": "chat.completion",
  "model": "claude-sonnet-4-5",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "你好！我是一个 AI 助手，随时为你解答技术与创作问题。"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 28,
    "completion_tokens": 22,
    "total_tokens": 50
  }
}`,
        },
        {
          id: 'chat-stream',
          title: '流式输出（SSE）',
          description:
            '设置 stream: true，逐字实时接收生成内容，显著降低首字等待感。',
          snippets: [
            {
              id: 'openai-stream-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1/chat/completions' \\
  -H 'Authorization: Bearer sk-你的令牌' \\
  -H 'Content-Type: application/json' \\
  -d '{
  "model": "claude-sonnet-4-5",
  "messages": [
    { "role": "user", "content": "写一首关于春夜的七言绝句" }
  ],
  "stream": true
}'`,
            },
            {
              id: 'openai-stream-python',
              label: 'Python',
              language: 'python',
              code: `from openai import OpenAI

client = OpenAI(
    api_key="sk-你的令牌",
    base_url="${BASE_URL}/v1",
)

stream = client.chat.completions.create(
    model="claude-sonnet-4-5",
    messages=[{"role": "user", "content": "写一首关于春夜的七言绝句"}],
    stream=True,
)

for chunk in stream:
    delta = chunk.choices[0].delta.content or ""
    print(delta, end="", flush=True)`,
            },
            {
              id: 'openai-stream-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: 'sk-你的令牌',
  baseURL: '${BASE_URL}/v1',
})

const stream = await client.chat.completions.create({
  model: 'claude-sonnet-4-5',
  messages: [{ role: 'user', content: '写一首关于春夜的七言绝句' }],
  stream: true,
})

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? '')
}`,
            },
          ],
        },
      ],
      params: [
        {
          name: 'model',
          type: 'string',
          required: true,
          description:
            '模型 ID，例如 claude-sonnet-4-5、gpt-4o、gemini-2.5-pro',
        },
        {
          name: 'messages',
          type: 'array<object>',
          required: true,
          description:
            '对话消息列表，每项包含 role（system / user / assistant）与 content',
        },
        {
          name: 'stream',
          type: 'boolean',
          defaultValue: 'false',
          description: '是否开启 SSE 流式输出',
        },
        {
          name: 'temperature',
          type: 'number',
          defaultValue: '1.0',
          description: '采样温度（0 ~ 2），越低输出越确定',
        },
        {
          name: 'max_tokens',
          type: 'integer',
          description: '单次回复最大输出 Token 数',
        },
      ],
    },
  ],
}

export const textClaudePage: DocPageDef = {
  id: 'text-claude',
  category: 'text',
  title: 'Claude (Anthropic) 接口',
  subtitle:
    'Anthropic 原生 Messages 协议，完整支持 Prompt Caching、Thinking 推理块与 Claude Code 原生接入。',
  models: ['claude-sonnet-4-5', 'claude-opus-4'],
  sections: [
    {
      id: 'claude-messages',
      title: '创建消息 (Messages)',
      summary:
        '使用 Anthropic 官方 SDK 时，base_url 填 https://www.shwll.cn（不带 /v1），SDK 会自动拼接 /v1/messages。',
      method: 'POST',
      endpoint: `${BASE_URL}/v1/messages`,
      protocolTag: 'Anthropic 原生',
      headers: [
        {
          name: 'x-api-key',
          value: 'sk-你的令牌',
          description: 'Anthropic 鉴权头（也兼容 Authorization: Bearer）',
        },
        {
          name: 'anthropic-version',
          value: '2023-06-01',
          description: '必填，Anthropic 协议版本号',
        },
        {
          name: 'content-type',
          value: 'application/json',
          description: 'JSON 请求体',
        },
      ],
      scenarios: [
        {
          id: 'claude-basic',
          title: '标准对话调用',
          description: 'max_tokens 为 Anthropic 协议必填参数。',
          snippets: [
            {
              id: 'claude-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1/messages' \\
  -H 'x-api-key: sk-你的令牌' \\
  -H 'anthropic-version: 2023-06-01' \\
  -H 'content-type: application/json' \\
  -d '{
  "model": "claude-sonnet-4-5",
  "max_tokens": 1024,
  "messages": [
    { "role": "user", "content": "你好，请用一句话介绍你自己。" }
  ]
}'`,
            },
            {
              id: 'claude-python',
              label: 'Python',
              language: 'python',
              code: `from anthropic import Anthropic

client = Anthropic(
    api_key="sk-你的令牌",
    base_url="${BASE_URL}",  # 注意不带 /v1
)

message = client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    messages=[
        {"role": "user", "content": "你好，请用一句话介绍你自己。"}
    ],
)

print(message.content[0].text)`,
            },
            {
              id: 'claude-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: 'sk-你的令牌',
  baseURL: '${BASE_URL}', // 注意不带 /v1
})

const message = await client.messages.create({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: '你好，请用一句话介绍你自己。' }],
})

console.log(message.content[0])`,
            },
          ],
        },
      ],
      params: [
        {
          name: 'model',
          type: 'string',
          required: true,
          description: 'Claude 模型 ID，例如 claude-sonnet-4-5',
        },
        {
          name: 'max_tokens',
          type: 'integer',
          required: true,
          description: '最大输出 Token 数（Anthropic 协议必填）',
        },
        {
          name: 'messages',
          type: 'array<object>',
          required: true,
          description: '消息数组，包含 role（user / assistant）与 content',
        },
        {
          name: 'system',
          type: 'string',
          description: '系统提示词（独立于 messages 外传入）',
        },
        {
          name: 'stream',
          type: 'boolean',
          defaultValue: 'false',
          description: '是否开启流式事件输出',
        },
      ],
    },
  ],
}

export const textGeminiPage: DocPageDef = {
  id: 'text-gemini',
  category: 'text',
  title: 'Gemini 原生接口',
  subtitle:
    'Google Gemini 原生 v1beta 接口，支持 generateContent 与 streamGenerateContent，也支持通过 OpenAI 协议互通调用。',
  models: ['gemini-2.5-pro', 'gemini-2.5-flash'],
  sections: [
    {
      id: 'gemini-generate',
      title: '生成内容 (generateContent)',
      summary: '支持通过 x-goog-api-key 请求头或 URL 查询参数 ?key= 传递令牌。',
      method: 'POST',
      endpoint: `${BASE_URL}/v1beta/models/{model}:generateContent`,
      protocolTag: 'Gemini 原生',
      headers: [
        {
          name: 'x-goog-api-key',
          value: 'sk-你的令牌',
          description: 'Gemini 鉴权头（也可使用 ?key=sk-你的令牌）',
        },
        {
          name: 'Content-Type',
          value: 'application/json',
          description: 'JSON 请求体',
        },
      ],
      scenarios: [
        {
          id: 'gemini-basic',
          title: '文本生成示例',
          description: '调用 gemini-2.5-pro 进行单轮或多轮对话。',
          snippets: [
            {
              id: 'gemini-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1beta/models/gemini-2.5-pro:generateContent' \\
  -H 'x-goog-api-key: sk-你的令牌' \\
  -H 'Content-Type: application/json' \\
  -d '{
  "contents": [
    {
      "role": "user",
      "parts": [{ "text": "你好，请用一句话介绍你自己。" }]
    }
  ]
}'`,
            },
            {
              id: 'gemini-python',
              label: 'Python',
              language: 'python',
              code: `import requests

url = "${BASE_URL}/v1beta/models/gemini-2.5-pro:generateContent"
headers = {
    "x-goog-api-key": "sk-你的令牌",
    "Content-Type": "application/json",
}
payload = {
    "contents": [
        {"role": "user", "parts": [{"text": "你好，请用一句话介绍你自己。"}]}
    ]
}

resp = requests.post(url, headers=headers, json=payload, timeout=60)
resp.raise_for_status()
print(resp.json()["candidates"][0]["content"]["parts"][0]["text"])`,
            },
            {
              id: 'gemini-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch(
  '${BASE_URL}/v1beta/models/gemini-2.5-pro:generateContent',
  {
    method: 'POST',
    headers: {
      'x-goog-api-key': 'sk-你的令牌',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        { role: 'user', parts: [{ text: '你好，请用一句话介绍你自己。' }] },
      ],
    }),
  }
)

const data = await resp.json()
console.log(data.candidates[0].content.parts[0].text)`,
            },
          ],
        },
      ],
      params: [
        {
          name: 'contents',
          type: 'array<object>',
          required: true,
          description: '对话内容列表，每项包含 role 与 parts 数组',
        },
        {
          name: 'generationConfig',
          type: 'object',
          description: '可选生成配置，如 temperature、maxOutputTokens、topP',
        },
      ],
    },
  ],
}
