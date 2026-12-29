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

const WAN3_ENDPOINT = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`
const WAN3_TASK_ENDPOINT = `${BASE_URL}/api/v1/tasks/{task_id}`

const GLASS_AD_PROMPT =
  '一支高端智能眼镜产品广告，整体风格极简、未来感、时尚高级，光影克制，画面以黑色、银灰色、冰蓝色为主色调，局部点缀柔和白光与参数UI图形。开场在纯黑背景中，一副智能眼镜从黑暗中缓缓浮现，镜腿边缘掠过精致高光，镜框轮廓在冷冽边缘光下被勾勒出来，镜头超近距离掠过镜片、鼻托、转轴、镜腿与材质细节，展现金属与高性能复合材料的细腻质感，表面处理高级克制，线条轻薄流畅。随后产品在空中缓慢旋转，画面以极简动态图形同步展示核心参数信息。随后镜头快速收拢，所有零件精准回归组装成完整产品，切换到年轻模特佩戴展示，模特五官立体、气质自信，穿着简洁高级的都市时尚服装，在极简空间和城市光影环境中自然转头、抬手、行走、微笑，镜头从正面、侧面、斜后方展示眼镜佩戴状态，突出轻薄贴合、时尚轮廓与日常百搭属性。结尾在纯色背景中，产品悬浮定格，镜头缓慢推进到品牌logo和核心slogan，整体音乐极简电子氛围配合精准鼓点，节奏干净有力，画面质感高级、克制、纯粹，具有强烈品牌记忆点和国际化科技审美。'

const MULTI_REF_PROMPT_JSON =
  '视频1抱着图3，在图4的椅子上弹奏一支舒缓的乡村民谣，并说道：\\"今天的阳光真好。\\"图1手中拿着图2，路过视频1，把手中的图2放到视频1旁边的桌子上，并说道：\\"真好听，能不能再唱一遍\\"。'

const FIRST_LAST_FRAME_PROMPT =
  '清晨太阳刚刚升起，在南瓜地里面，有一颗小南瓜上面挂着露珠，突然小南瓜咔擦一声，出现了裂缝，从裂缝中透出金光，小南瓜伴随着金光裂开，出现一团白雾，一只小兔子在南瓜裂开的南瓜中央出现。'

export const videoWan3Page: DocPageDef = {
  id: 'video-wan3',
  category: 'video',
  title: 'Wan 3.0 视频生成（百炼官方协议）',
  subtitle:
    '全面对齐阿里云百炼（DashScope）官方 Wan 3.0 接口规范。支持文生视频、首帧图生视频、首尾帧生视频、多模态参考生视频、视频风格转换以及文档生视频。',
  badge: '阿里云官方参数',
  models: ['wan3.0-video', 'wan3.0-video-prime'],
  sections: [
    {
      id: 'wan3-submit',
      title: '创建视频生成任务',
      summary:
        '异步提交视频生成任务，必须携带请求头 X-DashScope-Async: enable。提交成功后返回 task_id，再通过任务查询接口轮询获取最终视频地址。',
      method: 'POST',
      endpoint: WAN3_ENDPOINT,
      protocolTag: 'DashScope 异步协议',
      headers: [
        {
          name: 'X-DashScope-Async',
          value: 'enable',
          description: '必填，开启百炼异步任务模式',
        },
        {
          name: 'Authorization',
          value: 'Bearer sk-你的令牌',
          description: '平台 API Key（对应百炼示例中的 $DASHSCOPE_API_KEY）',
        },
        {
          name: 'Content-Type',
          value: 'application/json',
          description: 'JSON 请求体',
        },
      ],
      callouts: [
        {
          tone: 'tip',
          title: '与阿里云百炼官方文档无缝迁移',
          items: [
            '本站完全兼容百炼官方请求体与响应结构，直接将官方域名 https://{WorkspaceId}.cn-beijing.maas.aliyuncs.com 替换为 https://www.shwll.cn，并将 $DASHSCOPE_API_KEY 替换为本站 sk- 令牌即可运行。',
            '同时兼容 /ali/api/v1/services/aigc/video-generation/video-synthesis 路径前缀。',
          ],
        },
        {
          tone: 'warning',
          title: '素材组合互斥规则',
          items: [
            '首尾帧模式（first_frame / last_frame）不能与参考素材（reference_image / reference_video / reference_audio / file / link）混用。',
            'file 与 link 互斥，单次请求最多二选一传入 1 个，且必须显式设置 parameters.prompt_extend 为 true。',
            '数字与布尔值请严格使用 JSON 原生类型（如 10、true），不要写成字符串。',
          ],
        },
      ],
      scenarios: [
        {
          id: 'wan3-t2v',
          title: '场景一：文生视频 (Text-to-Video)',
          description:
            '仅传入 input.prompt，不传 input.media，直接通过文本生成高清视频。',
          badge: '文生视频',
          snippets: [
            {
              id: 'wan3-t2v-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "wan3.0-video",
    "input": {
        "prompt": "一只小猫在月光下的屋顶上奔跑，城市的霓虹灯在远处闪烁，电影级画质，流畅运镜。"
    },
    "parameters": {
        "resolution": "480P",
        "ratio": "adaptive",
        "duration": 5,
        "prompt_extend": true
    }
}'`,
            },
            {
              id: 'wan3-t2v-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "wan3.0-video",
        "input": {
            "prompt": "一只小猫在月光下的屋顶上奔跑，城市的霓虹灯在远处闪烁，电影级画质，流畅运镜。"
        },
        "parameters": {
            "resolution": "480P",
            "ratio": "adaptive",
            "duration": 5,
            "prompt_extend": True,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print("task_id:", resp.json()["output"]["task_id"])`,
            },
            {
              id: 'wan3-t2v-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'wan3.0-video',
    input: {
      prompt: '一只小猫在月光下的屋顶上奔跑，城市的霓虹灯在远处闪烁，电影级画质，流畅运镜。',
    },
    parameters: {
      resolution: '480P',
      ratio: 'adaptive',
      duration: 5,
      prompt_extend: true,
    },
  }),
})

const data = await resp.json()
console.log('task_id:', data.output.task_id)`,
            },
          ],
          responseExample: `{
  "output": {
    "task_status": "PENDING",
    "task_id": "0385dc79-5ff8-4d82-bcb6-xxxxxx"
  },
  "request_id": "4909100c-7b5a-9f92-bfe5-xxxxxx"
}`,
        },
        {
          id: 'wan3-first-frame',
          title: '场景二：首帧图生视频 (Image-to-Video)',
          description:
            '在 input.media 中传入单张 first_frame 图片，结合提示词让静态首帧动起来。',
          badge: '首帧图生视频',
          snippets: [
            {
              id: 'wan3-ff-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "wan3.0-video",
    "input": {
        "prompt": "一只猫在草地上奔跑",
        "media": [
            {
                "type": "first_frame",
                "url": "https://cdn.translate.alibaba.com/r/wanx-demo-1.png"
            }
        ]
    },
    "parameters": {
        "resolution": "480P",
        "ratio": "adaptive",
        "duration": 5,
        "prompt_extend": true
    }
}'`,
            },
            {
              id: 'wan3-ff-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "wan3.0-video",
        "input": {
            "prompt": "一只猫在草地上奔跑",
            "media": [
                {
                    "type": "first_frame",
                    "url": "https://cdn.translate.alibaba.com/r/wanx-demo-1.png",
                }
            ],
        },
        "parameters": {
            "resolution": "480P",
            "ratio": "adaptive",
            "duration": 5,
            "prompt_extend": True,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'wan3-ff-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'wan3.0-video',
    input: {
      prompt: '一只猫在草地上奔跑',
      media: [
        {
          type: 'first_frame',
          url: 'https://cdn.translate.alibaba.com/r/wanx-demo-1.png',
        },
      ],
    },
    parameters: {
      resolution: '480P',
      ratio: 'adaptive',
      duration: 5,
      prompt_extend: true,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
        {
          id: 'wan3-first-last-frame',
          title: '场景三：首尾帧生视频 (First & Last Frame)',
          description:
            '同时传入 first_frame 与 last_frame，精准控制视频的起始画面与结束画面过渡。',
          badge: '首尾帧',
          snippets: [
            {
              id: 'wan3-flf-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "wan3.0-video",
    "input": {
        "prompt": "${FIRST_LAST_FRAME_PROMPT}",
        "media": [
            {
                "type": "first_frame",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260414/welyei/wan2.7-i2v-first-frame.webp"
            },
            {
                "type": "last_frame",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260414/zongha/wan2.7-i2v-last-frame.webp"
            }
        ]
    },
    "parameters": {
        "resolution": "480P",
        "ratio": "adaptive",
        "duration": 5,
        "prompt_extend": true
    }
}'`,
            },
            {
              id: 'wan3-flf-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "wan3.0-video",
        "input": {
            "prompt": "${FIRST_LAST_FRAME_PROMPT}",
            "media": [
                {
                    "type": "first_frame",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260414/welyei/wan2.7-i2v-first-frame.webp",
                },
                {
                    "type": "last_frame",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260414/zongha/wan2.7-i2v-last-frame.webp",
                },
            ],
        },
        "parameters": {
            "resolution": "480P",
            "ratio": "adaptive",
            "duration": 5,
            "prompt_extend": True,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'wan3-flf-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'wan3.0-video',
    input: {
      prompt: '${FIRST_LAST_FRAME_PROMPT}',
      media: [
        {
          type: 'first_frame',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260414/welyei/wan2.7-i2v-first-frame.webp',
        },
        {
          type: 'last_frame',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260414/zongha/wan2.7-i2v-last-frame.webp',
        },
      ],
    },
    parameters: {
      resolution: '480P',
      ratio: 'adaptive',
      duration: 5,
      prompt_extend: true,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
        {
          id: 'wan3-multi-ref',
          title: '场景四：多图与视频参考生视频 (Reference-to-Video)',
          description:
            '在 input.media 中组合多个 reference_image 与 reference_video，在提示词中按同类型顺序通过「视频1」「图1」「图2」「图3」「图4」引用对应角色、道具与背景。',
          badge: '多模态参考',
          snippets: [
            {
              id: 'wan3-ref-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "wan3.0-video",
    "input": {
        "prompt": "${MULTI_REF_PROMPT_JSON}",
        "media": [
            {
                "type": "reference_image",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg"
            },
            {
                "type": "reference_video",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qigswt/wan-r2v-role2.mp4"
            },
            {
                "type": "reference_image",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/rtjeqf/wan-r2v-object3.png"
            },
            {
                "type": "reference_image",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qpzxps/wan-r2v-object4.png"
            },
            {
                "type": "reference_image",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/wfjikw/wan-r2v-backgroud5.png"
            }
        ]
    },
    "parameters": {
        "resolution": "480P",
        "ratio": "adaptive",
        "duration": 5,
        "prompt_extend": true
    }
}'`,
            },
            {
              id: 'wan3-ref-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "wan3.0-video",
        "input": {
            "prompt": '视频1抱着图3，在图4的椅子上弹奏一支舒缓的乡村民谣，并说道："今天的阳光真好。"图1手中拿着图2，路过视频1，把手中的图2放到视频1旁边的桌子上，并说道："真好听，能不能再唱一遍"。',
            "media": [
                {
                    "type": "reference_image",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg",
                },
                {
                    "type": "reference_video",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qigswt/wan-r2v-role2.mp4",
                },
                {
                    "type": "reference_image",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/rtjeqf/wan-r2v-object3.png",
                },
                {
                    "type": "reference_image",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qpzxps/wan-r2v-object4.png",
                },
                {
                    "type": "reference_image",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/wfjikw/wan-r2v-backgroud5.png",
                },
            ],
        },
        "parameters": {
            "resolution": "480P",
            "ratio": "adaptive",
            "duration": 5,
            "prompt_extend": True,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'wan3-ref-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'wan3.0-video',
    input: {
      prompt:
        '视频1抱着图3，在图4的椅子上弹奏一支舒缓的乡村民谣，并说道："今天的阳光真好。"图1手中拿着图2，路过视频1，把手中的图2放到视频1旁边的桌子上，并说道："真好听，能不能再唱一遍"。',
      media: [
        {
          type: 'reference_image',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg',
        },
        {
          type: 'reference_video',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qigswt/wan-r2v-role2.mp4',
        },
        {
          type: 'reference_image',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/rtjeqf/wan-r2v-object3.png',
        },
        {
          type: 'reference_image',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qpzxps/wan-r2v-object4.png',
        },
        {
          type: 'reference_image',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/wfjikw/wan-r2v-backgroud5.png',
        },
      ],
    },
    parameters: {
      resolution: '480P',
      ratio: 'adaptive',
      duration: 5,
      prompt_extend: true,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
        {
          id: 'wan3-video-edit',
          title: '场景五：视频风格转换 / 视频编辑 (Video Style Edit)',
          description:
            '传入单个 reference_video 并描述编辑指令（如风格转换、局部替换），直接对原视频进行重绘。',
          badge: '视频编辑',
          snippets: [
            {
              id: 'wan3-edit-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "wan3.0-video",
    "input": {
        "prompt": "将整个画面转换为黏土风格",
        "media": [
            {
                "type": "reference_video",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260402/ldnfdf/wan2.7-videoedit-style-change.mp4"
            }
        ]
    },
    "parameters": {
        "resolution": "720P",
        "prompt_extend": true
    }
}'`,
            },
            {
              id: 'wan3-edit-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "wan3.0-video",
        "input": {
            "prompt": "将整个画面转换为黏土风格",
            "media": [
                {
                    "type": "reference_video",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260402/ldnfdf/wan2.7-videoedit-style-change.mp4",
                }
            ],
        },
        "parameters": {
            "resolution": "720P",
            "prompt_extend": True,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'wan3-edit-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'wan3.0-video',
    input: {
      prompt: '将整个画面转换为黏土风格',
      media: [
        {
          type: 'reference_video',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260402/ldnfdf/wan2.7-videoedit-style-change.mp4',
        },
      ],
    },
    parameters: {
      resolution: '720P',
      prompt_extend: true,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
        {
          id: 'wan3-file-link',
          title: '场景六：文档 / 网页链接生视频 (File / Link)',
          description:
            '直接传入 PPTX / PDF / DOCX 等文档（type: "file"）或公开网页链接（type: "link"），由模型自动解析内容生成宣传片。使用此能力时必须设置 parameters.prompt_extend = true。',
          badge: '文档生视频',
          snippets: [
            {
              id: 'wan3-file-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "wan3.0-video",
    "input": {
        "prompt": "${GLASS_AD_PROMPT}",
        "media": [
            {
                "type": "file",
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260806/ebapmr/glass.pptx"
            }
        ]
    },
    "parameters": {
        "resolution": "480P",
        "ratio": "adaptive",
        "duration": 10,
        "prompt_extend": true
    }
}'`,
            },
            {
              id: 'wan3-file-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "wan3.0-video",
        "input": {
            "prompt": "${GLASS_AD_PROMPT}",
            "media": [
                {
                    "type": "file",
                    "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260806/ebapmr/glass.pptx",
                }
            ],
        },
        "parameters": {
            "resolution": "480P",
            "ratio": "adaptive",
            "duration": 10,
            "prompt_extend": True,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'wan3-file-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'wan3.0-video',
    input: {
      prompt: '${GLASS_AD_PROMPT}',
      media: [
        {
          type: 'file',
          url: 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260806/ebapmr/glass.pptx',
        },
      ],
    },
    parameters: {
      resolution: '480P',
      ratio: 'adaptive',
      duration: 10,
      prompt_extend: true,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
      ],
      paramTableTitle: '请求体参数说明（阿里云官方规范）',
      params: [
        {
          name: 'model',
          type: 'string',
          required: true,
          description: '模型名称：wan3.0-video 或 wan3.0-video-prime',
        },
        {
          name: 'input.prompt',
          type: 'string',
          description:
            '文本提示词（与 input.media 至少提供一项），支持中英文，最长 20,000 字符',
        },
        {
          name: 'input.media',
          type: 'array<object>',
          description:
            '多模态参考素材数组，最多 20 项；每项包含 type 与 url（公网可访问 HTTP/HTTPS 链接）',
        },
        {
          name: 'parameters.resolution',
          type: 'string',
          defaultValue: '1080P',
          description: '分辨率档位（大写）：480P、720P、1080P',
        },
        {
          name: 'parameters.ratio',
          type: 'string',
          defaultValue: 'adaptive',
          description:
            '画面宽高比：adaptive（自动适配）、16:9、9:16、1:1、4:3、3:4、21:9',
        },
        {
          name: 'parameters.duration',
          type: 'integer',
          defaultValue: '5',
          description:
            '生成视频时长（秒），支持 2 ~ 30 的整数；传 -1 表示由模型智能决定时长（自动时长）',
        },
        {
          name: 'parameters.prompt_extend',
          type: 'boolean',
          defaultValue: 'true',
          description:
            '是否开启大模型智能提示词改写与扩写；使用 file / link 素材时必须为 true',
        },
        {
          name: 'parameters.audio',
          type: 'boolean',
          defaultValue: 'true',
          description: '是否同步生成环境音、音效与人声',
        },
        {
          name: 'parameters.seed',
          type: 'integer',
          defaultValue: '-1',
          description: '随机数种子，范围 -1 ~ 2147483647，-1 表示随机',
        },
        {
          name: 'parameters.watermark',
          type: 'boolean',
          defaultValue: 'false',
          description: '是否在输出视频中叠加水印',
        },
      ],
      extraTables: [
        {
          title: 'input.media 素材类型与数量上限',
          columns: ['type 取值', '数量上限', '用途与约束说明'],
          rows: [
            ['first_frame', '1', '首帧图片，用于图生视频或首尾帧起始画面'],
            [
              'last_frame',
              '1',
              '尾帧图片，必须与 first_frame 成对传入，不可单独使用',
            ],
            ['reference_image', '10', '参考图片（人物、商品、风格、场景参考）'],
            [
              'reference_video',
              '5',
              '参考视频（单段 1~15 秒，总时长 ≤15 秒，需可读取时长）',
            ],
            [
              'reference_audio',
              '5',
              '参考音频（单段 1~15 秒，总时长 ≤15 秒，用于对白/音色/BGM）',
            ],
            [
              'file',
              '1',
              '参考文档（.pptx / .pdf / .docx / .xlsx 等），与 link 互斥，需 prompt_extend=true',
            ],
            ['link', '1', '公开网页链接，与 file 互斥，需 prompt_extend=true'],
          ],
        },
      ],
    },
  ],
}

export const videoHappyWanPage: DocPageDef = {
  id: 'video-happywan',
  category: 'video',
  title: 'HappyWan 视频生成（百炼官方协议）',
  subtitle:
    '复用与 Wan 3.0 一致的阿里云百炼（DashScope）异步协议调用 HappyWan 全系长视频模型，支持 4~45 秒超长镜头、首尾帧过渡、50 图 + 10 视频 + 10 音频多模态参考以及视频编辑与延长。',
  badge: '45秒长视频',
  models: ['happywan-官方满血', 'happywan', 'happywan-fixed'],
  sections: [
    {
      id: 'happywan-models',
      title: 'HappyWan 型号对比与选型',
      summary:
        '三款型号共用同一套 DashScope 异步提交与任务查询接口，按业务对时长、分辨率、编辑/延长与计费方式的诉求选择对应模型。',
      extraTables: [
        {
          title: 'HappyWan 三款型号核心规格',
          columns: [
            '模型名称 (model)',
            '计费方式',
            '时长范围',
            '分辨率档位',
            '多模态参考上限',
            '首尾帧 & 编辑延长',
          ],
          rows: [
            [
              'happywan-官方满血',
              '按秒计费（含参考视频按实测秒数叠加）',
              '4~45 秒（含参考视频支持 -1 自动匹配）',
              '480P / 720P（默认）/ 1080P',
              '50 图 + 10 视频 + 10 音频（合计 ≤ 70，单段 2~45s）',
              '支持首尾帧 + 视频编辑（edit）+ 视频延长（extend）',
            ],
            [
              'happywan',
              '按秒计费（含参考视频按实测秒数叠加）',
              '4~45 秒',
              '480P（默认）/ 720P / 1080P',
              '50 图 + 10 视频 + 10 音频（合计 ≤ 70，单段 1.8~45.2s）',
              '支持首尾帧（仅常规生成，不含 edit / extend）',
            ],
            [
              'happywan-fixed',
              '纯按条一口价（携带参考视频不加收）',
              '5~45 秒同价（传 4 自动按 5 秒处理）',
              '480P / 720P（默认）',
              '50 图 + 10 视频 + 10 音频（合计 ≤ 70，单段 ≤ 45s）',
              '支持首尾帧（仅常规生成，不含 edit / extend）',
            ],
          ],
        },
      ],
    },
    {
      id: 'happywan-submit',
      title: '创建 HappyWan 视频生成任务',
      summary:
        '与 Wan 3.0 相同，异步提交任务需携带 X-DashScope-Async: enable 请求头。提交成功后返回 task_id，再通过「异步任务查询与结果下载」接口轮询获取成片。',
      method: 'POST',
      endpoint: WAN3_ENDPOINT,
      protocolTag: 'DashScope 异步协议',
      headers: [
        {
          name: 'X-DashScope-Async',
          value: 'enable',
          description: '必填，开启百炼异步任务模式',
        },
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
      callouts: [
        {
          tone: 'tip',
          title: '素材传入与本地文件直传',
          items: [
            'DashScope 协议下，input.media[].url 支持公网 HTTP(S) URL 与 Base64 Data URL。',
            '如需直接上传本地文件（multipart/form-data），也可调用 POST https://www.shwll.cn/v1/videos 传入 first_frame / last_frame / reference_images / reference_videos / reference_audios 字段。',
          ],
        },
        {
          tone: 'warning',
          title: '使用限制与计费说明',
          items: [
            '首尾帧（first_frame / last_frame）不能与参考素材（reference_image / reference_video / reference_audio）混用；传尾帧必须同时传首帧。',
            '不能仅单独传入参考音频（reference_audio），传音频时须至少附带 1 张参考图或 1 段参考视频。',
            'HappyWan 暂不支持 file（文档生视频）和 link（网页链接生视频），该能力请使用 Wan 3.0。',
            'happywan-官方满血 携带参考视频并传 duration: -1 时，提交阶段按 45 秒预扣额度，任务完成后按实测输出秒数与参考视频秒数自动多退少补。',
          ],
        },
      ],
      scenarios: [
        {
          id: 'happywan-t2v',
          title: '场景一：文生视频 (Text-to-Video)',
          description:
            '仅传入 input.prompt，支持生成 4~45 秒连续长镜头。',
          badge: '文生视频',
          snippets: [
            {
              id: 'happywan-t2v-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "happywan",
    "input": {
        "prompt": "清晨薄雾笼罩的高山湖泊，阳光穿透云层洒在水面，航拍缓慢推进，电影级画质"
    },
    "parameters": {
        "resolution": "720P",
        "ratio": "16:9",
        "duration": 10,
        "audio": true
    }
}'`,
            },
            {
              id: 'happywan-t2v-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "happywan",
        "input": {
            "prompt": "清晨薄雾笼罩的高山湖泊，阳光穿透云层洒在水面，航拍缓慢推进，电影级画质"
        },
        "parameters": {
            "resolution": "720P",
            "ratio": "16:9",
            "duration": 10,
            "audio": True,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print("task_id:", resp.json()["output"]["task_id"])`,
            },
            {
              id: 'happywan-t2v-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'happywan',
    input: {
      prompt:
        '清晨薄雾笼罩的高山湖泊，阳光穿透云层洒在水面，航拍缓慢推进，电影级画质',
    },
    parameters: {
      resolution: '720P',
      ratio: '16:9',
      duration: 10,
      audio: true,
    },
  }),
})

const data = await resp.json()
console.log('task_id:', data.output.task_id)`,
            },
          ],
          responseExample: `{
  "output": {
    "task_status": "PENDING",
    "task_id": "0385dc79-5ff8-4d82-bcb6-xxxxxx"
  },
  "request_id": "4909100c-7b5a-9f92-bfe5-xxxxxx"
}`,
        },
        {
          id: 'happywan-first-last-frame',
          title: '场景二：首尾帧生视频 (First & Last Frame)',
          description:
            'HappyWan 全系均支持首尾帧过渡，长镜头（20~45 秒）可选用 happywan-fixed 享受纯按条一口价。',
          badge: '首尾帧',
          snippets: [
            {
              id: 'happywan-flf-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "happywan-fixed",
    "input": {
        "prompt": "镜头从清晨阳光洒满的古镇石板路平滑延时过渡到华灯初上的夜景",
        "media": [
            {
                "type": "first_frame",
                "url": "https://example.com/morning.jpg"
            },
            {
                "type": "last_frame",
                "url": "https://example.com/night.jpg"
            }
        ]
    },
    "parameters": {
        "resolution": "720P",
        "ratio": "16:9",
        "duration": 15
    }
}'`,
            },
            {
              id: 'happywan-flf-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "happywan-fixed",
        "input": {
            "prompt": "镜头从清晨阳光洒满的古镇石板路平滑延时过渡到华灯初上的夜景",
            "media": [
                {"type": "first_frame", "url": "https://example.com/morning.jpg"},
                {"type": "last_frame", "url": "https://example.com/night.jpg"},
            ],
        },
        "parameters": {
            "resolution": "720P",
            "ratio": "16:9",
            "duration": 15,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'happywan-flf-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'happywan-fixed',
    input: {
      prompt: '镜头从清晨阳光洒满的古镇石板路平滑延时过渡到华灯初上的夜景',
      media: [
        { type: 'first_frame', url: 'https://example.com/morning.jpg' },
        { type: 'last_frame', url: 'https://example.com/night.jpg' },
      ],
    },
    parameters: {
      resolution: '720P',
      ratio: '16:9',
      duration: 15,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
        {
          id: 'happywan-multi-ref',
          title: '场景三：多模态参考生视频（多图 + 参考视频 + 参考音频）',
          description:
            '最多可组合 50 张参考图、10 段参考视频和 10 段参考音频（合计 ≤ 70），用于多角色一致性编排与长镜头演绎。',
          badge: '多模态参考',
          snippets: [
            {
              id: 'happywan-ref-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "happywan",
    "input": {
        "prompt": "参考@图1中的主角造型与@图2的场景色调，结合@视频1的运镜节奏与背景音乐完成长镜头演绎",
        "media": [
            {
                "type": "reference_image",
                "url": "https://example.com/character.jpg"
            },
            {
                "type": "reference_image",
                "url": "https://example.com/scene.jpg"
            },
            {
                "type": "reference_video",
                "url": "https://example.com/motion_ref.mp4"
            },
            {
                "type": "reference_audio",
                "url": "https://example.com/bgm_clip.mp3"
            }
        ]
    },
    "parameters": {
        "resolution": "1080P",
        "ratio": "16:9",
        "duration": 10
    }
}'`,
            },
            {
              id: 'happywan-ref-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "happywan",
        "input": {
            "prompt": "参考@图1中的主角造型与@图2的场景色调，结合@视频1的运镜节奏与背景音乐完成长镜头演绎",
            "media": [
                {"type": "reference_image", "url": "https://example.com/character.jpg"},
                {"type": "reference_image", "url": "https://example.com/scene.jpg"},
                {"type": "reference_video", "url": "https://example.com/motion_ref.mp4"},
                {"type": "reference_audio", "url": "https://example.com/bgm_clip.mp3"},
            ],
        },
        "parameters": {
            "resolution": "1080P",
            "ratio": "16:9",
            "duration": 10,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'happywan-ref-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'happywan',
    input: {
      prompt:
        '参考@图1中的主角造型与@图2的场景色调，结合@视频1的运镜节奏与背景音乐完成长镜头演绎',
      media: [
        { type: 'reference_image', url: 'https://example.com/character.jpg' },
        { type: 'reference_image', url: 'https://example.com/scene.jpg' },
        { type: 'reference_video', url: 'https://example.com/motion_ref.mp4' },
        { type: 'reference_audio', url: 'https://example.com/bgm_clip.mp3' },
      ],
    },
    parameters: {
      resolution: '1080P',
      ratio: '16:9',
      duration: 10,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
        {
          id: 'happywan-edit-extend',
          title: '场景四：视频编辑与视频延长（happywan-官方满血专属）',
          description:
            '通过 parameters.reference_task_type 指定 "edit"（视频编辑）或 "extend"（视频延长），支持 duration: -1 自动匹配参考视频时长与 ratio: "adaptive" 自动跟随原画幅。',
          badge: '编辑 / 延长',
          snippets: [
            {
              id: 'happywan-edit-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${WAN3_ENDPOINT}' \\
    -H 'X-DashScope-Async: enable' \\
    -H "Authorization: Bearer sk-你的令牌" \\
    -H 'Content-Type: application/json' \\
    -d '{
    "model": "happywan-官方满血",
    "input": {
        "prompt": "将@视频1中人物的外套替换为@图1中的酒红色风衣，背景改为黄昏雨后的霓虹街道，保持原有动作和运镜节奏不变",
        "media": [
            {
                "type": "reference_video",
                "url": "https://example.com/source_clip.mp4"
            },
            {
                "type": "reference_image",
                "url": "https://example.com/red_coat.png"
            }
        ]
    },
    "parameters": {
        "reference_task_type": "edit",
        "resolution": "720P",
        "ratio": "adaptive",
        "duration": -1
    }
}'`,
            },
            {
              id: 'happywan-edit-python',
              label: 'Python',
              language: 'python',
              code: `import requests

resp = requests.post(
    "${WAN3_ENDPOINT}",
    headers={
        "X-DashScope-Async": "enable",
        "Authorization": "Bearer sk-你的令牌",
        "Content-Type": "application/json",
    },
    json={
        "model": "happywan-官方满血",
        "input": {
            "prompt": "将@视频1中人物的外套替换为@图1中的酒红色风衣，背景改为黄昏雨后的霓虹街道，保持原有动作和运镜节奏不变",
            "media": [
                {"type": "reference_video", "url": "https://example.com/source_clip.mp4"},
                {"type": "reference_image", "url": "https://example.com/red_coat.png"},
            ],
        },
        "parameters": {
            "reference_task_type": "edit",
            "resolution": "720P",
            "ratio": "adaptive",
            "duration": -1,
        },
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json())`,
            },
            {
              id: 'happywan-edit-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const resp = await fetch('${WAN3_ENDPOINT}', {
  method: 'POST',
  headers: {
    'X-DashScope-Async': 'enable',
    Authorization: 'Bearer sk-你的令牌',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'happywan-官方满血',
    input: {
      prompt:
        '将@视频1中人物的外套替换为@图1中的酒红色风衣，背景改为黄昏雨后的霓虹街道，保持原有动作和运镜节奏不变',
      media: [
        { type: 'reference_video', url: 'https://example.com/source_clip.mp4' },
        { type: 'reference_image', url: 'https://example.com/red_coat.png' },
      ],
    },
    parameters: {
      reference_task_type: 'edit',
      resolution: '720P',
      ratio: 'adaptive',
      duration: -1,
    },
  }),
})

console.log(await resp.json())`,
            },
          ],
        },
      ],
      paramTableTitle: '请求体参数说明（DashScope 官方协议规范）',
      params: [
        {
          name: 'model',
          type: 'string',
          required: true,
          description:
            '模型名称：happywan-官方满血、happywan 或 happywan-fixed',
        },
        {
          name: 'input.prompt',
          type: 'string',
          description:
            '文本提示词（与 input.media 至少提供一项）；happywan-官方满血 最长 20,000 字符，happywan-fixed 常规 15,000 / 首尾帧 5,000，happywan 常规 10,000 / 首尾帧 5,000',
        },
        {
          name: 'input.media',
          type: 'array<object>',
          description:
            '多模态素材数组，合计最多 70 项；每项包含 type 与 url（支持公网 URL 或 Base64 Data URL）',
        },
        {
          name: 'parameters.reference_task_type',
          type: 'string',
          defaultValue: 'auto',
          description:
            '任务模式（仅 happywan-官方满血 支持 edit / extend）：auto、generate、reference、edit、extend；edit / extend 须携带参考视频且不可与首尾帧混用',
        },
        {
          name: 'parameters.resolution',
          type: 'string',
          defaultValue: '720P / 480P',
          description:
            '分辨率档位：happywan-官方满血 支持 480P / 720P（默认）/ 1080P；happywan 支持 480P（默认）/ 720P / 1080P；happywan-fixed 仅支持 480P / 720P（默认）',
        },
        {
          name: 'parameters.ratio',
          type: 'string',
          defaultValue: 'adaptive',
          description:
            '画面宽高比：16:9、9:16、1:1、4:3、3:4、21:9；happywan 与 happywan-官方满血 另支持 adaptive（happywan-fixed 传 adaptive 自动回退 16:9）',
        },
        {
          name: 'parameters.duration',
          type: 'integer',
          defaultValue: '5',
          description:
            '视频时长（秒）：happywan / happywan-官方满血 支持 4~45（happywan-官方满血 带参考视频时额外支持 -1 自动匹配）；happywan-fixed 支持 5~45 同价（传 4 自动按 5 秒处理）',
        },
        {
          name: 'parameters.audio',
          type: 'boolean',
          defaultValue: 'true',
          description: '是否同步生成原生音轨（环境音、音效与人声）',
        },
        {
          name: 'parameters.seed',
          type: 'integer',
          description: '可选随机数种子，用于复现画面效果',
        },
        {
          name: 'parameters.watermark',
          type: 'boolean',
          defaultValue: 'false',
          description: '是否在输出视频中叠加水印',
        },
      ],
      extraTables: [
        {
          title: 'input.media 素材类型与数量上限（HappyWan 全系）',
          columns: ['type 取值', '数量上限', '用途与约束说明'],
          rows: [
            ['first_frame', '1', '首帧图片，用于图生视频或首尾帧起始画面'],
            [
              'last_frame',
              '1',
              '尾帧图片，必须与 first_frame 成对传入，不可与参考素材混用',
            ],
            [
              'reference_image',
              '50',
              '参考图片（单张 ≤ 30 MB，边长 240~8000 px，不额外收费）',
            ],
            [
              'reference_video',
              '10',
              '参考视频（happywan-官方满血 单段 2~45s，happywan / happywan-fixed 单段 1.8~45.2s，URL ≤ 200 MB）',
            ],
            [
              'reference_audio',
              '10',
              '参考音频（不可单独传入，须至少附带 1 张参考图或 1 段参考视频，不额外收费）',
            ],
          ],
        },
      ],
    },
  ],
}

export const videoWan3QueryPage: DocPageDef = {
  id: 'video-wan3-query',
  category: 'video',
  title: '异步任务查询与结果下载',
  subtitle:
    '根据视频创建接口返回的 task_id 轮询任务状态，待任务状态变为 SUCCEEDED 后即可提取 video_url 下载成片。适用于 Wan 3.0 与 HappyWan 全系模型。',
  models: [
    'wan3.0-video',
    'wan3.0-video-prime',
    'happywan-官方满血',
    'happywan',
    'happywan-fixed',
  ],
  sections: [
    {
      id: 'wan3-task-query',
      title: '查询任务结果 (GET /api/v1/tasks/{task_id})',
      summary:
        '建议每 5~10 秒轮询一次，直到 task_status 为 SUCCEEDED 或 FAILED。请勿在超时后盲目重复创建新任务。',
      method: 'GET',
      endpoint: WAN3_TASK_ENDPOINT,
      protocolTag: 'DashScope 任务查询',
      headers: [
        {
          name: 'Authorization',
          value: 'Bearer sk-你的令牌',
          description: '与提交任务时一致的平台 API Key',
        },
      ],
      scenarios: [
        {
          id: 'wan3-poll',
          title: '轮询任务状态与获取视频地址',
          description:
            '将路径中的 {task_id} 替换为创建任务返回的 output.task_id。',
          snippets: [
            {
              id: 'wan3-query-curl',
              label: 'cURL',
              language: 'curl',
              code: `curl --location '${BASE_URL}/api/v1/tasks/0385dc79-5ff8-4d82-bcb6-xxxxxx' \\
    -H 'Authorization: Bearer sk-你的令牌'`,
            },
            {
              id: 'wan3-query-python',
              label: 'Python',
              language: 'python',
              code: `import time
import requests

task_id = "0385dc79-5ff8-4d82-bcb6-xxxxxx"
url = f"${BASE_URL}/api/v1/tasks/{task_id}"
headers = {"Authorization": "Bearer sk-你的令牌"}

while True:
    resp = requests.get(url, headers=headers, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    status = data["output"]["task_status"]
    print("status:", status)

    if status == "SUCCEEDED":
        print("video_url:", data["output"]["video_url"])
        break
    if status in ("FAILED", "CANCELED"):
        print("failed:", data["output"].get("message"))
        break

    time.sleep(5)`,
            },
            {
              id: 'wan3-query-node',
              label: 'Node.js',
              language: 'nodejs',
              code: `const taskId = '0385dc79-5ff8-4d82-bcb6-xxxxxx'
const url = \`${BASE_URL}/api/v1/tasks/\${taskId}\`

while (true) {
  const resp = await fetch(url, {
    headers: { Authorization: 'Bearer sk-你的令牌' },
  })
  const data = await resp.json()
  const status = data.output?.task_status
  console.log('status:', status)

  if (status === 'SUCCEEDED') {
    console.log('video_url:', data.output.video_url)
    break
  }
  if (status === 'FAILED' || status === 'CANCELED') {
    console.error('failed:', data.output?.message)
    break
  }

  await new Promise((r) => setTimeout(r, 5000))
}`,
            },
          ],
          responseExample: `{
  "request_id": "4909100c-7b5a-9f92-bfe5-xxxxxx",
  "output": {
    "task_id": "0385dc79-5ff8-4d82-bcb6-xxxxxx",
    "task_status": "SUCCEEDED",
    "submit_time": "2026-12-08 00:30:12.104",
    "scheduled_time": "2026-12-08 00:30:15.220",
    "end_time": "2026-12-08 00:31:48.891",
    "video_url": "https://dashscope-result.oss-cn-beijing.aliyuncs.com/.../output.mp4",
    "actual_prompt": "..."
  },
  "usage": {
    "video_duration": 10,
    "video_ratio": "standard",
    "video_count": 1
  }
}`,
        },
      ],
      extraTables: [
        {
          title: 'task_status 状态流转说明',
          columns: ['状态值', '含义', '建议处理'],
          rows: [
            ['PENDING', '排队等待中', '保持轮询（建议间隔 5~10 秒）'],
            ['RUNNING', '模型正在渲染生成', '保持轮询，请勿重复提交'],
            ['SUCCEEDED', '生成成功', '读取 output.video_url 并尽快下载转存'],
            [
              'FAILED',
              '生成失败',
              '停止轮询，检查 output.code 与 output.message',
            ],
            ['CANCELED', '任务已取消', '停止轮询'],
          ],
        },
      ],
    },
  ],
}
