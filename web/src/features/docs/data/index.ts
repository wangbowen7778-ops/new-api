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
import type { DocCategoryDef, DocPageDef, DocPageId } from '../types'
import { audioOpenAIPage, audioRealtimePage, audioTtsPage } from './audio'
import { clientsCliPage, clientsIdePage } from './clients'
import { faqPage } from './faq'
import { imageEditPage, imageGenerationPage } from './image'
import { overviewPage } from './overview'
import { textClaudePage, textGeminiPage, textOpenAIPage } from './text'
import { videoHappyWanPage, videoWan3Page, videoWan3QueryPage } from './video'

export const DOC_CATEGORIES: DocCategoryDef[] = [
  {
    id: 'getting-started',
    labelKey: 'Quick Start',
    pages: ['overview'],
  },
  {
    id: 'text',
    labelKey: 'Text Models',
    pages: ['text-openai', 'text-claude', 'text-gemini'],
  },
  {
    id: 'image',
    labelKey: 'Image Models',
    pages: ['image-generation', 'image-edit'],
  },
  {
    id: 'video',
    labelKey: 'Video Models',
    pages: ['video-wan3', 'video-happywan', 'video-wan3-query'],
  },
  {
    id: 'audio',
    labelKey: 'Audio & TTS',
    pages: ['audio-tts', 'audio-realtime', 'audio-openai'],
  },
  {
    id: 'clients',
    labelKey: 'Client Guides',
    pages: ['clients-cli', 'clients-ide'],
  },
  {
    id: 'support',
    labelKey: 'FAQ',
    pages: ['faq'],
  },
]

export const DOC_PAGES: DocPageDef[] = [
  overviewPage,
  textOpenAIPage,
  textClaudePage,
  textGeminiPage,
  imageGenerationPage,
  imageEditPage,
  videoWan3Page,
  videoHappyWanPage,
  videoWan3QueryPage,
  audioTtsPage,
  audioRealtimePage,
  audioOpenAIPage,
  clientsCliPage,
  clientsIdePage,
  faqPage,
]

export const DOC_PAGES_MAP: Record<DocPageId, DocPageDef> = Object.fromEntries(
  DOC_PAGES.map((page) => [page.id, page])
) as Record<DocPageId, DocPageDef>

export function isValidDocPageId(
  value: string | null | undefined
): value is DocPageId {
  if (!value) return false
  return Object.hasOwn(DOC_PAGES_MAP, value)
}
