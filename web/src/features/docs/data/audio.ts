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

const TTS_ENDPOINT = `${BASE_URL}/tts/api/v1/services/aigc/multimodal-generation/generation`

export const audioTtsPage: DocPageDef = {
  id: 'audio-tts',
  category: 'audio',
  title: 'Qwen 语音合成 (TTS)',
  subtitle:
    '使用 qwen-audio-3.1-tts-plus 等千问多模态语音合成模型，支持多语种、自然拟人音色与高质量音频输出。',
  badge: 'qwen-audio-3.1-tts-plus',
  models: ['qwen-audio-3.1-tts-plus', 'qwen3-tts-flash'],
  sections: [
    {
      id: 'qwen-tts-generation',
      title: '多模态语音合成接口',
      summary:
        '通过百炼多模态生成接口同步合成语音，返回音频直链（output.audio.url）或音频数据。注意本站语音路径带有 /tts 前缀。',
      method: 'POST',
      endpoint: TTS_ENDPOINT,
      protocolTag: '百炼多模态 TTS',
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
          id: 'qwen-tts-basic',
          title: '文本转语音 (qwen-audio-3.1-tts-plus)',
          description:
            '指定待合成文本、音色（voice）与语种（language_type），同步获取合成后的语音文件。',
          badge: '推荐',
          snippets: [
            {
              id: 'tts-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${TTS_ENDPOINT}' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "qwen-audio-3.1-tts-plus",
    "input": {
        "text": "欢迎使用 ShwllAPI 语音合成服务，让每一段文字都拥有自然生动的声音。",
        "voice": "Cherry",
        "language_type": "Chinese"
    }
}'`,
            },
            {
              id: 'tts-python',
              label: 'Python',
              language: 'python',
              code: `import requests

url = "${TTS_ENDPOINT}"
headers = {
    "Authorization": "Bearer sk-你的令牌",
    "Content-Type": "application/json",
}
payload = {
    "model": "qwen-audio-3.1-tts-plus",
    "input": {
        "text": "欢迎使用 ShwllAPI 语音合成服务，让每一段文字都拥有自然生动的声音。",
        "voice": "Cherry",
        "language_type": "Chinese",
    },
}

resp = requests.post(url, headers=headers, json=payload, timeout=60)
resp.raise_for_status()
data = resp.json()

audio_url = data["output"]["audio"]["url"]
print("Audio URL:", audio_url)

# 下载到本地音频文件
audio_bytes = requests.get(audio_url, timeout=60).content
with open("speech.wav", "wb") as f:
    f.write(audio_bytes)
print("Saved to speech.wav")`,
            },
            {
              id: 'tts-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import fs from 'node:fs/promises'

const resp = await fetch('${TTS_ENDPOINT}', {
  method: 'POST',
  headers: {
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'qwen-audio-3.1-tts-plus',
    input: {
      text: '欢迎使用 ShwllAPI 语音合成服务，让每一段文字都拥有自然生动的声音。',
      voice: 'Cherry',
      language_type: 'Chinese',
    },
  }),
})

const data = await resp.json()
const audioUrl = data.output?.audio?.url
console.log('Audio URL:', audioUrl)

if (audioUrl) {
  const audioResp = await fetch(audioUrl)
  const buf = Buffer.from(await audioResp.arrayBuffer())
  await fs.writeFile('speech.wav', buf)
  console.log('Saved to speech.wav')
}`,
            },
          ],
          responseExample: `{
  "request_id": "8a72c5e0-1b23-4d56-9f01-xxxxxx",
  "output": {
    "finish_reason": "stop",
    "audio": {
      "url": "https://dashscope-result.oss-cn-beijing.aliyuncs.com/.../audio.wav",
      "id": "audio_0192837465",
      "expires_at": 1765086400
    }
  },
  "usage": {
    "characters": 36
  }
}`,
        },
      ],
      params: [
        {
          name: 'model',
          type: 'string',
          required: true,
          description: '语音合成模型 ID，例如 qwen-audio-3.1-tts-plus',
        },
        {
          name: 'input.text',
          type: 'string',
          required: true,
          description: '需要转换为语音的文本内容，支持中英混合与标点停顿控制',
        },
        {
          name: 'input.voice',
          type: 'string',
          required: true,
          defaultValue: 'Cherry',
          description: '发音人音色名称，如 Cherry、Serena、Ethan、Chelsie 等',
        },
        {
          name: 'input.language_type',
          type: 'string',
          defaultValue: 'Chinese',
          description: '目标语种：Chinese、English、Japanese、Korean、Auto 等',
        },
      ],
      callouts: [
        {
          tone: 'info',
          title: '音频下载与有效期提醒',
          items: [
            '返回的 output.audio.url 为带签名的临时链接（可查看 expires_at 字段），建议立即下载并转存到业务存储中。',
            '本站专属路由为 /tts/api/v1/services/aigc/multimodal-generation/generation，请求体与阿里云百炼官方文档完全一致。',
          ],
        },
      ],
    },
  ],
}

export const audioOpenAIPage: DocPageDef = {
  id: 'audio-openai',
  category: 'audio',
  title: 'OpenAI 语音接口 (Speech & Whisper)',
  subtitle:
    '兼容 OpenAI 标准语音合成（/v1/audio/speech）与语音转文字（/v1/audio/transcriptions）。',
  models: ['tts-1', 'tts-1-hd', 'whisper-1'],
  sections: [
    {
      id: 'openai-speech',
      title: 'OpenAI 兼容语音合成',
      summary:
        '直接返回二进制音频流（MP3 / WAV / Opus 等），适配所有 OpenAI SDK。',
      method: 'POST',
      endpoint: `${BASE_URL}/v1/audio/speech`,
      protocolTag: 'OpenAI Audio',
      scenarios: [
        {
          id: 'openai-tts',
          title: '生成音频流并保存为 MP3',
          description: '响应体直接为音频字节流，使用 --output 保存即可。',
          snippets: [
            {
              id: 'oa-tts-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1/audio/speech' \\
  -H 'Authorization: Bearer sk-你的令牌' \\
  -H 'Content-Type: application/json' \\
  -d '{
  "model": "tts-1",
  "input": "你好，这是通过 OpenAI 兼容接口生成的语音。",
  "voice": "alloy",
  "response_format": "mp3"
}' \\
  --output speech.mp3`,
            },
            {
              id: 'oa-tts-python',
              label: 'Python',
              language: 'python',
              code: `from openai import OpenAI

client = OpenAI(
    api_key="sk-你的令牌",
    base_url="${BASE_URL}/v1",
)

with client.audio.speech.with_streaming_response.create(
    model="tts-1",
    voice="alloy",
    input="你好，这是通过 OpenAI 兼容接口生成的语音。",
) as response:
    response.stream_to_file("speech.mp3")`,
            },
            {
              id: 'oa-tts-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import fs from 'node:fs/promises'
import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: 'sk-你的令牌',
  baseURL: '${BASE_URL}/v1',
})

const mp3 = await client.audio.speech.create({
  model: 'tts-1',
  voice: 'alloy',
  input: '你好，这是通过 OpenAI 兼容接口生成的语音。',
})

const buffer = Buffer.from(await mp3.arrayBuffer())
await fs.writeFile('speech.mp3', buffer)`,
            },
          ],
        },
      ],
    },
  ],
}
