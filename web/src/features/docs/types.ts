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

export type CodeLanguage =
  | 'curl'
  | 'python'
  | 'nodejs'
  | 'json'
  | 'bash'
  | 'toml'

export type CodeSnippet = {
  id: string
  label: string
  language: CodeLanguage
  code: string
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export type ParamSpec = {
  name: string
  type: string
  required?: boolean
  defaultValue?: string
  description: string
}

export type CalloutTone = 'info' | 'warning' | 'tip'

export type DocCallout = {
  tone: CalloutTone
  title?: string
  items: string[]
}

export type DocScenario = {
  id: string
  title: string
  description: string
  badge?: string
  snippets: CodeSnippet[]
  responseExample?: string
}

export type DocEndpointSection = {
  id: string
  title: string
  summary: string
  method?: HttpMethod
  endpoint?: string
  protocolTag?: string
  headers?: Array<{ name: string; value: string; description: string }>
  scenarios?: DocScenario[]
  params?: ParamSpec[]
  paramTableTitle?: string
  extraTables?: Array<{
    title: string
    columns: string[]
    rows: string[][]
  }>
  callouts?: DocCallout[]
  steps?: Array<{
    title: string
    description?: string
    code?: CodeSnippet[]
    image?: { src: string; alt: string }
    table?: { columns: string[]; rows: string[][] }
  }>
}

export type DocFaqItem = {
  id: string
  question: string
  answers: string[]
}

export type DocPageId =
  | 'overview'
  | 'text-openai'
  | 'text-claude'
  | 'text-gemini'
  | 'image-generation'
  | 'image-edit'
  | 'video-wan3'
  | 'video-happywan'
  | 'video-wan3-query'
  | 'audio-tts'
  | 'audio-realtime'
  | 'audio-openai'
  | 'clients-cli'
  | 'clients-ide'
  | 'faq'

export type DocCategoryId =
  | 'getting-started'
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'clients'
  | 'support'

export type DocPageDef = {
  id: DocPageId
  category: DocCategoryId
  title: string
  subtitle: string
  badge?: string
  models?: string[]
  sections: DocEndpointSection[]
  faqs?: DocFaqItem[]
}

export type DocCategoryDef = {
  id: DocCategoryId
  labelKey: string
  pages: DocPageId[]
}
