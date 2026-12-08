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

export const imageGenerationPage: DocPageDef = {
  id: 'image-generation',
  category: 'image',
  title: '文生图 (Image Generation)',
  subtitle:
    '使用 gpt-image-2.5-flare 等最新图像模型，通过标准 OpenAI Images 接口同步生成高分辨率图片。',
  badge: 'gpt-image-2.5-flare',
  models: ['gpt-image-2.5-flare', 'gpt-image-1', 'dall-e-3'],
  sections: [
    {
      id: 'images-generations',
      title: '文本生成图片',
      summary:
        '同步返回生成的图片 URL 或 Base64 数据（b64_json）。支持自定义尺寸、清晰度质量、背景透明度与输出张数。',
      method: 'POST',
      endpoint: `${BASE_URL}/v1/images/generations`,
      protocolTag: 'OpenAI Images',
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
          id: 'gpt-image-25-flare-t2i',
          title: 'gpt-image-2.5-flare 文生图',
          description: '传入提示词与尺寸参数，直接生成商业级图像。',
          badge: '推荐模型',
          snippets: [
            {
              id: 'img-gen-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1/images/generations' \\
  -H 'Authorization: Bearer sk-你的令牌' \\
  -H 'Content-Type: application/json' \\
  -d '{
  "model": "gpt-image-2.5-flare",
  "prompt": "极简工业风智能手表产品海报，金属拉丝质感，冷色调 studio 灯光，8K 商业摄影",
  "n": 1,
  "size": "1024x1024",
  "quality": "high"
}'`,
            },
            {
              id: 'img-gen-python',
              label: 'Python',
              language: 'python',
              code: `import base64
from openai import OpenAI

client = OpenAI(
    api_key="sk-你的令牌",
    base_url="${BASE_URL}/v1",
)

result = client.images.generate(
    model="gpt-image-2.5-flare",
    prompt="极简工业风智能手表产品海报，金属拉丝质感，冷色调 studio 灯光，8K 商业摄影",
    size="1024x1024",
    quality="high",
    n=1,
)

image_item = result.data[0]
if getattr(image_item, "url", None):
    print("Image URL:", image_item.url)
elif getattr(image_item, "b64_json", None):
    with open("output.png", "wb") as f:
        f.write(base64.b64decode(image_item.b64_json))
    print("Saved to output.png")`,
            },
            {
              id: 'img-gen-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import fs from 'node:fs/promises'
import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: 'sk-你的令牌',
  baseURL: '${BASE_URL}/v1',
})

const result = await client.images.generate({
  model: 'gpt-image-2.5-flare',
  prompt: '极简工业风智能手表产品海报，金属拉丝质感，冷色调 studio 灯光，8K 商业摄影',
  size: '1024x1024',
  quality: 'high',
  n: 1,
})

const item = result.data?.[0]
if (item?.url) {
  console.log('Image URL:', item.url)
} else if (item?.b64_json) {
  await fs.writeFile('output.png', Buffer.from(item.b64_json, 'base64'))
  console.log('Saved to output.png')
}`,
            },
          ],
          responseExample: `{
  "created": 1765000000,
  "data": [
    {
      "url": "https://cdn.example.com/images/generated-sample.png",
      "revised_prompt": "Minimalist industrial smartwatch product poster..."
    }
  ]
}`,
        },
      ],
      params: [
        {
          name: 'model',
          type: 'string',
          required: true,
          description: '生图模型 ID，如 gpt-image-2.5-flare、gpt-image-1',
        },
        {
          name: 'prompt',
          type: 'string',
          required: true,
          description:
            '画面描述提示词，支持中英文，建议包含主体、材质、构图与光影细节',
        },
        {
          name: 'size',
          type: 'string',
          defaultValue: '1024x1024',
          description:
            '输出分辨率，常用 1024x1024、1536x1024（横版）、1024x1536（竖版）或 auto',
        },
        {
          name: 'quality',
          type: 'string',
          defaultValue: 'auto',
          description: '图像质量档位：low、medium、high 或 auto',
        },
        {
          name: 'n',
          type: 'integer',
          defaultValue: '1',
          description: '单次生成的图片数量（通常为 1 ~ 4）',
        },
        {
          name: 'response_format',
          type: 'string',
          description:
            '部分模型支持指定 url 或 b64_json；gpt-image 系列可能默认返回 url 或 b64_json，建议代码同时兼容两者',
        },
        {
          name: 'background',
          type: 'string',
          defaultValue: 'auto',
          description: '背景模式：transparent（透明背景）、opaque 或 auto',
        },
      ],
      callouts: [
        {
          tone: 'info',
          title: '返回格式兼容提示',
          items: [
            '不同上游渠道可能返回 data[].url 或 data[].b64_json，建议业务代码同时兼容两种字段（参考上方 Python / Node.js 示例）。',
            '返回的临时图片 URL 通常存在有效期，如需长期保存请及时下载转存到自己的对象存储。',
          ],
        },
      ],
    },
  ],
}

export const imageEditPage: DocPageDef = {
  id: 'image-edit',
  category: 'image',
  title: '图生图与图像编辑 (Image Edit)',
  subtitle:
    '上传参考图或蒙版（multipart/form-data），基于原图进行局部重绘、风格迁移或商品换背景。',
  models: ['gpt-image-2.5-flare', 'gpt-image-1'],
  sections: [
    {
      id: 'images-edits',
      title: '参考图编辑 / 重绘',
      summary:
        '使用 multipart/form-data 上传本地图片文件，配合 prompt 描述编辑要求。',
      method: 'POST',
      endpoint: `${BASE_URL}/v1/images/edits`,
      protocolTag: 'OpenAI Images',
      headers: [
        {
          name: 'Authorization',
          value: 'Bearer sk-你的令牌',
          description: '平台 API Key',
        },
        {
          name: 'Content-Type',
          value: 'multipart/form-data',
          description: '表单上传图片文件',
        },
      ],
      scenarios: [
        {
          id: 'gpt-image-edit',
          title: '参考图编辑示例',
          description: '传入一张或多张参考图，按提示词修改背景、光影或细节。',
          snippets: [
            {
              id: 'img-edit-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/v1/images/edits' \\
  -H 'Authorization: Bearer sk-你的令牌' \\
  -F 'model=gpt-image-2.5-flare' \\
  -F 'image[]=@./product.png' \\
  -F 'prompt=将产品放置在纯黑反光大理石台面上，增加冷蓝色轮廓光' \\
  -F 'size=1024x1024'`,
            },
            {
              id: 'img-edit-python',
              label: 'Python',
              language: 'python',
              code: `import base64
from openai import OpenAI

client = OpenAI(
    api_key="sk-你的令牌",
    base_url="${BASE_URL}/v1",
)

with open("product.png", "rb") as img:
    result = client.images.edit(
        model="gpt-image-2.5-flare",
        image=img,
        prompt="将产品放置在纯黑反光大理石台面上，增加冷蓝色轮廓光",
        size="1024x1024",
    )

item = result.data[0]
if getattr(item, "url", None):
    print("Image URL:", item.url)
elif getattr(item, "b64_json", None):
    with open("edited.png", "wb") as f:
        f.write(base64.b64decode(item.b64_json))`,
            },
            {
              id: 'img-edit-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `import fs from 'node:fs'
import OpenAI, { toFile } from 'openai'

const client = new OpenAI({
  apiKey: 'sk-你的令牌',
  baseURL: '${BASE_URL}/v1',
})

const imageFile = await toFile(fs.createReadStream('./product.png'), 'product.png', {
  type: 'image/png',
})

const result = await client.images.edit({
  model: 'gpt-image-2.5-flare',
  image: imageFile,
  prompt: '将产品放置在纯黑反光大理石台面上，增加冷蓝色轮廓光',
  size: '1024x1024',
})

console.log(result.data?.[0])`,
            },
          ],
        },
      ],
      params: [
        {
          name: 'model',
          type: 'string',
          required: true,
          description: '图像编辑模型 ID，如 gpt-image-2.5-flare',
        },
        {
          name: 'image',
          type: 'file / file[]',
          required: true,
          description: '原始参考图片文件（PNG / JPEG / WebP）',
        },
        {
          name: 'prompt',
          type: 'string',
          required: true,
          description: '编辑指令描述',
        },
        {
          name: 'mask',
          type: 'file',
          description: '可选蒙版 PNG（透明区域表示需要重绘的位置）',
        },
        {
          name: 'size',
          type: 'string',
          defaultValue: '1024x1024',
          description: '输出图片尺寸',
        },
      ],
    },
  ],
}
