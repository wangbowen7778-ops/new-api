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

export const clientsCliPage: DocPageDef = {
  id: 'clients-cli',
  category: 'clients',
  title: 'CLI 工具接入（Claude Code / Codex / Kimi）',
  subtitle:
    '覆盖 Claude Code、cc-switch 多配置切换、ChatGPT Codex、Kimi Code 与 CodeBuddy 终端工具的配置方法。',
  sections: [
    {
      id: 'claude-code-cc-switch',
      title: 'Claude Code & cc-switch 接入',
      summary:
        '推荐使用图形化工具 cc-switch（github.com/farion1231/cc-switch）一键管理并切换 Claude Code、Codex 等多套配置，也支持环境变量直接启动。',
      steps: [
        {
          title: '1. 在 cc-switch 中新增 Claude 供应商',
          description:
            '打开 cc-switch → 「供应商 / Providers」→ 新增配置：Base URL 填 https://www.shwll.cn（注意不带 /v1），Token 填你的 sk- 令牌。',
          table: {
            columns: ['字段', '填写内容'],
            rows: [
              ['名称 Name', 'shwll（自定义）'],
              ['Base URL', BASE_URL],
              ['API Key / Token', 'sk-你的令牌'],
            ],
          },
          image: {
            src: '/docs-content/claude-provider.png',
            alt: '选择 Claude 供应商',
          },
        },
        {
          title: '2. 添加自定义配置并切换生效',
          description:
            '填写完成后保存配置，在列表点击该条目即可生效，随后重启 claude 切换模型。',
          image: {
            src: '/docs-content/claude-custom-config.png',
            alt: '添加 Claude 自定义配置',
          },
        },
        {
          title: '3. 切换模型与 cc-switch 总览',
          description:
            '在 Claude Code 中使用 /model 选择目标模型即可开始使用。',
          image: {
            src: '/docs-content/claude-model-switch.png',
            alt: '保存配置并切换模型',
          },
        },
        {
          title: '备选：通过环境变量直接接入 Claude Code',
          description:
            '如不使用 cc-switch，可直接在终端设置 ANTHROPIC_BASE_URL 与 ANTHROPIC_AUTH_TOKEN。',
          code: [
            {
              id: 'cc-bash',
              label: 'macOS / Linux',
              language: 'bash',
              code: `export ANTHROPIC_BASE_URL=${BASE_URL}
export ANTHROPIC_AUTH_TOKEN=sk-你的令牌
claude`,
            },
            {
              id: 'cc-ps',
              label: 'PowerShell',
              language: 'bash',
              code: `$env:ANTHROPIC_BASE_URL = "${BASE_URL}"
$env:ANTHROPIC_AUTH_TOKEN = "sk-你的令牌"
claude`,
            },
          ],
          image: {
            src: '/docs-content/cc-switch.png',
            alt: 'cc-switch 多配置管理界面',
          },
        },
      ],
    },
    {
      id: 'codex-cli',
      title: 'ChatGPT 桌面版 / Codex 接入',
      summary:
        '在 cc-switch 的「Codex」管理页新建供应商配置即可实现官方订阅与本站一键切换。',
      steps: [
        {
          title: '配置 Codex 供应商',
          description:
            'Base URL 填 https://www.shwll.cn/v1，保存后重启 Codex / ChatGPT 桌面端即可。本站原生支持 /v1/responses。',
          table: {
            columns: ['字段', '填写内容'],
            rows: [
              ['Base URL', `${BASE_URL}/v1`],
              ['API Key / Token', 'sk-你的令牌'],
              ['模型', '以 /v1/models 实际返回为准'],
            ],
          },
          image: {
            src: '/docs-content/codex-provider.png',
            alt: 'Codex 供应商配置',
          },
        },
      ],
      callouts: [
        {
          tone: 'tip',
          title: 'Codex 进阶提示',
          items: [
            '若个别模型在 Responses 格式下报错，可在 cc-switch「设置 → 路由」开启 Codex 接管转为 Chat Completions。',
            'kimi-k3 模型需走 Chat Completions 协议并开启路由。',
          ],
        },
      ],
    },
    {
      id: 'kimi-code',
      title: 'Kimi Code 接入',
      summary:
        '编辑 ~/.kimi/config.toml（Windows 为 C:\\Users\\<用户名>\\.kimi\\config.toml）添加 OpenAI 兼容 provider。',
      steps: [
        {
          title: '配置 config.toml',
          code: [
            {
              id: 'kimi-toml',
              label: 'config.toml',
              language: 'toml',
              code: `[providers.shwll]
type = "openai"
base_url = "${BASE_URL}/v1"
api_key = "sk-你的令牌"

[models.shwll-model]
provider = "shwll"
model = "claude-sonnet-4-5"

default_model = "shwll-model"`,
            },
            {
              id: 'kimi-env',
              label: '环境变量临时切换',
              language: 'bash',
              code: `export KIMI_MODEL_NAME="shwll-model"
export KIMI_MODEL_API_KEY="sk-你的令牌"
export KIMI_MODEL_BASE_URL="${BASE_URL}/v1"
kimi`,
            },
          ],
        },
      ],
    },
    {
      id: 'codebuddy',
      title: 'CodeBuddy Code CLI 接入',
      summary:
        '腾讯云 CodeBuddy 终端工具（npm install -g @tencent-ai/codebuddy-code），编辑 ~/.codebuddy/models.json 即可热重载生效。',
      steps: [
        {
          title: '编辑 ~/.codebuddy/models.json',
          code: [
            {
              id: 'codebuddy-json',
              label: 'models.json',
              language: 'json',
              code: `{
  "models": [
    {
      "id": "claude-sonnet-4-5",
      "name": "Claude Sonnet 4.5",
      "vendor": "ShwllAPI",
      "url": "${BASE_URL}/v1/chat/completions",
      "apiKey": "sk-你的令牌",
      "maxInputTokens": 128000,
      "maxOutputTokens": 8192,
      "supportsToolCall": true,
      "supportsImages": false,
      "supportsReasoning": true
    }
  ],
  "availableModels": ["claude-sonnet-4-5"]
}`,
            },
          ],
        },
      ],
    },
  ],
}

export const clientsIdePage: DocPageDef = {
  id: 'clients-ide',
  category: 'clients',
  title: 'IDE 与桌面客户端接入',
  subtitle:
    '支持 ZCode、TRAE、WorkBuddy、VSCode（Continue / Cline）与 Cursor 编辑器。',
  sections: [
    {
      id: 'zcode',
      title: 'ZCode 接入',
      summary:
        '打开 ZCode → 「设置 → 模型设置」→ 「添加供应商 / Add provider」。',
      steps: [
        {
          title: '填写供应商信息并添加模型 ID',
          table: {
            columns: ['字段', '填写内容'],
            rows: [
              ['Name', 'shwll（自定义）'],
              ['Base URL', `${BASE_URL}/v1`],
              ['API Key', 'sk-你的令牌'],
              ['API format', 'Chat Completions'],
            ],
          },
          image: {
            src: '/docs-content/zcode-provider.png',
            alt: 'ZCode 供应商配置',
          },
        },
      ],
    },
    {
      id: 'trae',
      title: 'TRAE 接入',
      summary:
        '打开 TRAE → 设置（Ctrl + ,）→ 模型 → 添加模型 → 选择「自定义配置」。',
      steps: [
        {
          title: '填写自定义模型配置',
          description:
            '部分版本要求写完整路径（/v1/chat/completions），以界面提示为准。',
          table: {
            columns: ['字段', '填写内容'],
            rows: [
              ['API 格式', 'OpenAI'],
              ['自定义请求地址', `${BASE_URL}/v1`],
              ['模型 ID', 'claude-sonnet-4-5 等'],
              ['API 密钥', 'sk-你的令牌'],
            ],
          },
          image: {
            src: '/docs-content/trae.png',
            alt: 'TRAE 自定义模型配置',
          },
        },
      ],
    },
    {
      id: 'vscode-cursor',
      title: 'VSCode (Continue / Cline) & Cursor',
      summary:
        '在对应插件或编辑器的 OpenAI Compatible 设置中填入本站 Base URL 与令牌。',
      steps: [
        {
          title: 'Continue (~/.continue/config.json) / Cline / Cursor',
          code: [
            {
              id: 'continue-json',
              label: 'Continue config.json',
              language: 'json',
              code: `{
  "models": [
    {
      "title": "ShwllAPI",
      "provider": "openai",
      "model": "claude-sonnet-4-5",
      "apiKey": "sk-你的令牌",
      "apiBase": "${BASE_URL}/v1"
    }
  ]
}`,
            },
          ],
          table: {
            columns: ['客户端', 'Base URL', '备注'],
            rows: [
              [
                'Cline (OpenAI Compatible)',
                `${BASE_URL}/v1`,
                'Model ID 填目标模型名',
              ],
              [
                'Cursor (Override OpenAI API)',
                `${BASE_URL}/v1`,
                '在 Settings → Models 开启 Override',
              ],
              ['WorkBuddy', `${BASE_URL}/v1`, '保存后需完全退出并重启应用'],
            ],
          },
        },
      ],
    },
  ],
}
