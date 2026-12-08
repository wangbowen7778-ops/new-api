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
    '使用 qwen-audio-3.1-tts-plus 旗舰语音合成模型，支持精品系统音色、自然语言指令控制（语气/方言）与高采样率输出。',
  badge: 'qwen-audio-3.1-tts-plus',
  models: ['qwen-audio-3.1-tts-plus'],
  sections: [
    {
      id: 'qwen-tts-generation',
      title: '千问语音合成接口',
      summary:
        '通过本站语音合成接口调用 qwen-audio-3.1-tts-plus。注意 3.1 系列必须使用专属系统音色（如 longanlingxin_v3.1、longanhuan_v3.1），不可混用旧版 Cherry 等音色。',
      method: 'POST',
      endpoint: TTS_ENDPOINT,
      protocolTag: '阿里云百炼 Qwen Audio 3.1',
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
        {
          name: 'X-DashScope-SSE',
          value: 'enable',
          description: '可选，仅在需要流式 SSE 分片返回音频时携带',
        },
      ],
      scenarios: [
        {
          id: 'qwen-tts-basic',
          title: '标准语音合成（非流式）',
          description:
            '指定待合成文本与 3.1 专属系统音色，同步返回音频地址或音频数据。',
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
        "text": "欢迎使用阿里云百炼语音合成大模型。",
        "voice": "longanlingxin_v3.1",
        "format": "wav",
        "sample_rate": 24000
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
        "text": "欢迎使用阿里云百炼语音合成大模型。",
        "voice": "longanlingxin_v3.1",
        "format": "wav",
        "sample_rate": 24000,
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
      text: '欢迎使用阿里云百炼语音合成大模型。',
      voice: 'longanlingxin_v3.1',
      format: 'wav',
      sample_rate: 24000,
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
    "characters": 18
  }
}`,
        },
        {
          id: 'qwen-tts-instruction',
          title: '指令控制与流式输出（SSE）',
          description:
            '通过 input.instruction 用自然语言控制语气、情感或方言；添加请求头 X-DashScope-SSE: enable 可开启流式分片返回。',
          badge: '指令控制 / SSE',
          snippets: [
            {
              id: 'tts-sse-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --no-buffer --location '${TTS_ENDPOINT}' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -H 'X-DashScope-SSE: enable' \\
    -d '{
    "model": "qwen-audio-3.1-tts-plus",
    "input": {
        "text": "今天的阳光真好，我们一起出去散散步吧。",
        "voice": "longanhuan_v3.1",
        "instruction": "请用轻松愉悦、略带笑意的自然语气朗读",
        "format": "wav",
        "sample_rate": 24000
    }
}'`,
            },
            {
              id: 'tts-sse-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${TTS_ENDPOINT}",
    headers={
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
        "X-DashScope-SSE": "enable",
    },
    json={
        "model": "qwen-audio-3.1-tts-plus",
        "input": {
            "text": "今天的阳光真好，我们一起出去散散步吧。",
            "voice": "longanhuan_v3.1",
            "instruction": "请用轻松愉悦、略带笑意的自然语气朗读",
            "format": "wav",
            "sample_rate": 24000,
        },
    },
    stream=True,
    timeout=60,
)
resp.raise_for_status()
for line in resp.iter_lines(decode_unicode=True):
    if line:
        print(line)`,
            },
            {
              id: 'tts-sse-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${TTS_ENDPOINT}', {
  method: 'POST',
  headers: {
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
    'X-DashScope-SSE': 'enable',
  },
  body: JSON.stringify({
    model: 'qwen-audio-3.1-tts-plus',
    input: {
      text: '今天的阳光真好，我们一起出去散散步吧。',
      voice: 'longanhuan_v3.1',
      instruction: '请用轻松愉悦、略带笑意的自然语气朗读',
      format: 'wav',
      sample_rate: 24000,
    },
  }),
})

for await (const chunk of resp.body ?? []) {
  process.stdout.write(new TextDecoder().decode(chunk))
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
          description: '语音合成模型 ID，固定填写 qwen-audio-3.1-tts-plus',
        },
        {
          name: 'input.text',
          type: 'string',
          required: true,
          description:
            '待合成文本，支持中英文、标点停顿及内联情感标签（如 [excited]、[whispers]、[sighing]）',
        },
        {
          name: 'input.voice',
          type: 'string',
          required: true,
          description:
            '3.1 专属系统音色 ID（区分大小写，见下表），或自定义复刻/音色设计 ID',
        },
        {
          name: 'input.format',
          type: 'string',
          defaultValue: 'wav',
          description: '输出音频格式：wav、mp3、pcm、opus',
        },
        {
          name: 'input.sample_rate',
          type: 'integer',
          defaultValue: '24000',
          description: '音频采样率（Hz），常用 24000、22050 等',
        },
        {
          name: 'input.instruction',
          type: 'string',
          description:
            '可选自然语言指令，用于控制说话风格、情感、语调或方言（如“请用温和的语气朗读”）',
        },
        {
          name: 'input.rate / volume / pitch',
          type: 'number',
          description: '可选语速、音量与音高微调参数',
        },
      ],
      extraTables: [
        {
          title: 'qwen-audio-3.1-tts-plus 官方系统音色列表',
          columns: ['voice 参数值', '音色名称', '性别', '适用场景与特性'],
          rows: [
            [
              'longanlingxin_v3.1',
              '龙安灵心_v3.1',
              '女',
              '温柔细腻，支持 SSML / 指令控制 / 时间戳，适合有声书与情感陪伴',
            ],
            [
              'xunanchuan_v3.1',
              '许南川',
              '男',
              '磁性沉稳，支持 SSML / 指令控制 / 时间戳，适合旁白、故事与角色演绎',
            ],
            [
              'longanhuan_v3.1',
              '龙安欢_v3.1',
              '女',
              '生动活泼，支持 SSML / 指令控制 / 时间戳，适合欢快语调与内容创作',
            ],
            [
              'longanfengyue_v3.1',
              '龙安风悦_v3.1',
              '女',
              '标准普通话、高清晰度，适合专业配音与品牌标杆音色',
            ],
          ],
        },
      ],
      callouts: [
        {
          tone: 'warning',
          title: '常见报错排查提示',
          items: [
            '音色不可跨模型混用：qwen-audio-3.1-tts-plus 仅支持上表 3.1 专属音色或对应的声音复刻 ID，传入旧版 qwen3-tts-flash 的 Cherry 等音色会直接报错。',
            '返回的 output.audio.url 为临时签名链接，建议下载后转存到业务存储中。',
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
