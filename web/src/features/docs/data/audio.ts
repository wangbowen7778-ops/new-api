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
const REALTIME_WS_ENDPOINT =
  'wss://www.shwll.cn/v1/realtime?model=qwen-audio-3.1-realtime-flash'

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
  "output": {
    "audio": {
      "expires_at": 1796814107,
      "id": "audio_20dec20e-a62c-9fd1-b37f-0ef4b5445713",
      "url": "http://dashscope-result-bj.oss-cn-beijing.aliyuncs.com/.../audio.wav?Expires=..."
    }
  },
  "request_id": "task_g1TSFCBENKOV8ZQM6ywfYvY7YV7Gjm9Y"
}`,
        },
        {
          id: 'qwen-tts-instruction',
          title: '指令控制（语气 / 风格 / 方言）',
          description:
            '通过 input.instruction 用自然语言控制说话语气、情感或方言；接口同步返回 JSON 中的 output.audio.url（如需低延迟实时流式语音，请使用「实时语音对话」WebSocket 接口）。',
          badge: '指令控制',
          snippets: [
            {
              id: 'tts-inst-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${TTS_ENDPOINT}' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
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
              id: 'tts-inst-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${TTS_ENDPOINT}",
    headers={
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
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
    timeout=60,
)
resp.raise_for_status()
audio_url = resp.json()["output"]["audio"]["url"]
print("Audio URL:", audio_url)`,
            },
            {
              id: 'tts-inst-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${TTS_ENDPOINT}', {
  method: 'POST',
  headers: {
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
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

const data = await resp.json()
console.log('Audio URL:', data.output?.audio?.url)`,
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

export const audioRealtimePage: DocPageDef = {
  id: 'audio-realtime',
  category: 'audio',
  title: '实时语音对话 (Realtime WebSocket)',
  subtitle:
    '基于 WebSocket 双向事件流接入 qwen-audio-3.1-realtime-flash，实现低延迟全双工实时语音交互、实时音频推流与文本/音频同步输出。',
  badge: 'qwen-audio-3.1-realtime-flash',
  models: ['qwen-audio-3.1-realtime-flash'],
  sections: [
    {
      id: 'qwen-realtime-ws',
      title: '建立 WebSocket 实时语音连接',
      summary:
        '通过查询参数 ?model= 指定实时语音模型，握手阶段携带 Authorization: Bearer sk-你的令牌。连接建立后即可收发 JSON 事件进行全双工对话。',
      method: 'GET',
      endpoint: REALTIME_WS_ENDPOINT,
      protocolTag: 'Realtime WebSocket',
      headers: [
        {
          name: 'Authorization',
          value: 'Bearer sk-你的令牌',
          description: '必填，在 WebSocket 握手请求头中传入平台 API Key',
        },
        {
          name: 'Upgrade / Connection',
          value: 'websocket / Upgrade',
          description: '标准 WebSocket 协议升级头（客户端库自动附加）',
        },
      ],
      scenarios: [
        {
          id: 'realtime-text-to-audio',
          title: '场景一：文本触发实时语音回复',
          description:
            '连接后发送 session.update 配置输出模态（text + audio），再发送 conversation.item.create 与 response.create，即可流式接收音频分片（PCM Base64）与同步转写文本。',
          badge: '快速验证',
          snippets: [
            {
              id: 'realtime-py',
              label: 'Python',
              language: 'python',
              code: `import asyncio
import base64
import json
import websockets

URL = "${REALTIME_WS_ENDPOINT}"
API_KEY = "sk-你的令牌"

async def main():
    headers = {"Authorization": f"Bearer {API_KEY}"}
    audio_chunks = []

    async with websockets.connect(URL, additional_headers=headers) as ws:
        # 1. 配置会话（同时输出文本与语音）
        await ws.send(json.dumps({
            "type": "session.update",
            "session": {
                "modalities": ["text", "audio"],
                "instructions": "请用简短自然的一句话回答。",
            },
        }, ensure_ascii=False))

        # 2. 发送用户消息并触发生成
        await ws.send(json.dumps({
            "type": "conversation.item.create",
            "item": {
                "type": "message",
                "role": "user",
                "content": [{"type": "input_text", "text": "你好，请用一句话简单介绍一下你自己。"}],
            },
        }, ensure_ascii=False))
        await ws.send(json.dumps({"type": "response.create"}))

        # 3. 接收实时音频分片、字幕与用量统计
        async for raw in ws:
            event = json.loads(raw)
            etype = event.get("type")
            if etype == "response.audio.delta":
                audio_chunks.append(base64.b64decode(event["delta"]))
            elif etype == "response.audio_transcript.delta":
                print(event.get("delta", ""), end="", flush=True)
            elif etype == "response.done":
                print("\\nUsage:", json.dumps(event.get("response", {}).get("usage"), ensure_ascii=False))
                break
            elif etype == "error":
                print("Error:", event)
                break

    if audio_chunks:
        with open("reply.pcm", "wb") as f:
            f.write(b"".join(audio_chunks))
        print("Saved PCM audio to reply.pcm")

asyncio.run(main())`,
            },
            {
              id: 'realtime-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import fs from 'node:fs/promises'
import WebSocket from 'ws'

const ws = new WebSocket('${REALTIME_WS_ENDPOINT}', {
  headers: { Authorization: 'Bearer sk-你的令牌' },
})

const audioChunks = []

ws.on('open', () => {
  ws.send(JSON.stringify({
    type: 'session.update',
    session: {
      modalities: ['text', 'audio'],
      instructions: '请用简短自然的一句话回答。',
    },
  }))
  ws.send(JSON.stringify({
    type: 'conversation.item.create',
    item: {
      type: 'message',
      role: 'user',
      content: [{ type: 'input_text', text: '你好，请用一句话简单介绍一下你自己。' }],
    },
  }))
  ws.send(JSON.stringify({ type: 'response.create' }))
})

ws.on('message', async (raw) => {
  const event = JSON.parse(raw.toString())
  if (event.type === 'response.audio.delta' && event.delta) {
    audioChunks.push(Buffer.from(event.delta, 'base64'))
  } else if (event.type === 'response.audio_transcript.delta') {
    process.stdout.write(event.delta ?? '')
  } else if (event.type === 'response.done') {
    console.log('\\nUsage:', JSON.stringify(event.response?.usage))
    if (audioChunks.length > 0) {
      await fs.writeFile('reply.pcm', Buffer.concat(audioChunks))
    }
    ws.close()
  } else if (event.type === 'error') {
    console.error('Error:', event)
    ws.close()
  }
})`,
            },
            {
              id: 'realtime-cli',
              label: 'websocat (CLI)',
              language: 'bash',
              code: `# 使用 websocat 建立交互式 WebSocket 会话
websocat -H="Authorization: Bearer sk-你的令牌" \\
  "${REALTIME_WS_ENDPOINT}"

# 连接成功后，依次粘贴以下 JSON 回车发送：
{"type":"session.update","session":{"modalities":["text","audio"]}}
{"type":"conversation.item.create","item":{"type":"message","role":"user","content":[{"type":"input_text","text":"你好，请自我介绍"}]}}
{"type":"response.create"}`,
            },
          ],
          responseExample: `{
  "type": "response.done",
  "response": {
    "id": "resp_0192837465",
    "status": "completed",
    "usage": {
      "total_tokens": 119,
      "input_tokens": 30,
      "output_tokens": 89,
      "input_tokens_details": {
        "text_tokens": 30
      },
      "output_tokens_details": {
        "text_tokens": 19,
        "audio_tokens": 70
      }
    }
  }
}`,
        },
        {
          id: 'realtime-audio-stream',
          title: '场景二：实时语音推流对话（麦克风 / PCM 音频输入）',
          description:
            '将本地或麦克风采集的 PCM 音频（16kHz / 单声道 / 16-bit）按块 Base64 编码后，通过 input_audio_buffer.append 持续推送，再发送 commit 与 response.create 触发模型回复。',
          badge: '语音输入',
          snippets: [
            {
              id: 'realtime-audio-py',
              label: 'Python',
              language: 'python',
              code: `import asyncio
import base64
import json
import websockets

URL = "${REALTIME_WS_ENDPOINT}"
API_KEY = "sk-你的令牌"

async def stream_audio(pcm_path: str):
    headers = {"Authorization": f"Bearer {API_KEY}"}
    async with websockets.connect(URL, additional_headers=headers) as ws:
        await ws.send(json.dumps({
            "type": "session.update",
            "session": {
                "modalities": ["text", "audio"],
                "input_audio_format": "pcm16",
                "output_audio_format": "pcm16",
            },
        }))

        # 分块推送 PCM 音频（每块 3200 字节 ≈ 100ms @ 16kHz 16-bit 单声道）
        with open(pcm_path, "rb") as f:
            while chunk := f.read(3200):
                await ws.send(json.dumps({
                    "type": "input_audio_buffer.append",
                    "audio": base64.b64encode(chunk).decode("ascii"),
                }))
                await asyncio.sleep(0.05)

        await ws.send(json.dumps({"type": "input_audio_buffer.commit"}))
        await ws.send(json.dumps({"type": "response.create"}))

        async for raw in ws:
            event = json.loads(raw)
            if event.get("type") == "response.audio_transcript.delta":
                print(event.get("delta", ""), end="", flush=True)
            elif event.get("type") == "response.done":
                print("\\nDone:", event.get("response", {}).get("usage"))
                break

asyncio.run(stream_audio("input_16k.pcm"))`,
            },
            {
              id: 'realtime-audio-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import fs from 'node:fs'
import WebSocket from 'ws'

const ws = new WebSocket('${REALTIME_WS_ENDPOINT}', {
  headers: { Authorization: 'Bearer sk-你的令牌' },
})

ws.on('open', async () => {
  ws.send(JSON.stringify({
    type: 'session.update',
    session: {
      modalities: ['text', 'audio'],
      input_audio_format: 'pcm16',
      output_audio_format: 'pcm16',
    },
  }))

  const stream = fs.createReadStream('./input_16k.pcm', { highWaterMark: 3200 })
  for await (const chunk of stream) {
    ws.send(JSON.stringify({
      type: 'input_audio_buffer.append',
      audio: chunk.toString('base64'),
    }))
  }

  ws.send(JSON.stringify({ type: 'input_audio_buffer.commit' }))
  ws.send(JSON.stringify({ type: 'response.create' }))
})

ws.on('message', (raw) => {
  const event = JSON.parse(raw.toString())
  if (event.type === 'response.audio_transcript.delta') {
    process.stdout.write(event.delta ?? '')
  } else if (event.type === 'response.done') {
    console.log('\\nDone:', event.response?.usage)
    ws.close()
  }
})`,
            },
          ],
        },
      ],
      extraTables: [
        {
          title: '常用 WebSocket 事件一览',
          columns: ['事件类型', '方向', '说明'],
          rows: [
            [
              'session.update',
              '客户端 → 服务端',
              '更新会话参数（modalities、instructions、音色与音频格式）',
            ],
            [
              'input_audio_buffer.append',
              '客户端 → 服务端',
              '追加 Base64 编码的 PCM 实时音频输入分片',
            ],
            [
              'input_audio_buffer.commit',
              '客户端 → 服务端',
              '提交当前音频缓冲并结束本轮语音输入（非 VAD 模式必填）',
            ],
            [
              'conversation.item.create',
              '客户端 → 服务端',
              '插入文本或音频对话消息条目',
            ],
            [
              'response.create',
              '客户端 → 服务端',
              '触发模型生成回复（文本 / 实时语音）',
            ],
            [
              'response.audio.delta',
              '服务端 → 客户端',
              '实时下发的 Base64 PCM 音频分片',
            ],
            [
              'response.audio_transcript.delta',
              '服务端 → 客户端',
              '实时下发的语音回复对应字幕文本增量',
            ],
            [
              'response.done',
              '服务端 → 客户端',
              '本轮回复完成，携带 input_tokens_details / output_tokens_details 计费用量',
            ],
          ],
        },
      ],
      callouts: [
        {
          tone: 'info',
          title: '计费与连接说明',
          items: [
            '按实际消耗的文本输入/输出 Token 与音频输入/输出 Token 分项计费，每轮 response.done 返回精确用量明细。',
            '长连接保持期间若长时间无交互可能触发空闲断开，建议客户端实现断线重连并在重连后重新发送 session.update。',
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
