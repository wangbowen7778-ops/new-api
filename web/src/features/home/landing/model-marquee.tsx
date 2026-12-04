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
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

interface MarqueeItem {
  id: string
  name: string
  iconKey: string
}

const MODEL_ECOSYSTEM: readonly MarqueeItem[] = [
  { id: 'openai', name: 'OpenAI', iconKey: 'OpenAI' },
  { id: 'claude', name: 'Claude', iconKey: 'Claude.Color' },
  { id: 'gemini', name: 'Gemini', iconKey: 'Gemini.Color' },
  { id: 'deepseek', name: 'DeepSeek', iconKey: 'DeepSeek.Color' },
  { id: 'qwen', name: 'Qwen', iconKey: 'Qwen.Color' },
  { id: 'grok', name: 'Grok', iconKey: 'Grok' },
  { id: 'glm', name: 'GLM', iconKey: 'Zhipu.Color' },
  { id: 'kimi', name: 'Kimi', iconKey: 'Kimi.Color' },
  { id: 'doubao', name: 'Doubao', iconKey: 'Doubao.Color' },
  { id: 'mistral', name: 'Mistral', iconKey: 'Mistral.Color' },
  { id: 'meta', name: 'Meta', iconKey: 'Meta.Color' },
  { id: 'midjourney', name: 'Midjourney', iconKey: 'Midjourney' },
  { id: 'suno', name: 'Suno', iconKey: 'Suno' },
] as const

const APP_ECOSYSTEM: readonly MarqueeItem[] = [
  { id: 'cherry-studio', name: 'Cherry Studio', iconKey: 'CherryStudio.Color' },
  { id: 'n8n', name: 'n8n', iconKey: 'N8n.Color' },
  { id: 'roo-code', name: 'Roo Code', iconKey: 'RooCode' },
  { id: 'coze', name: 'Coze', iconKey: 'Coze' },
  { id: 'langchain', name: 'LangChain', iconKey: 'LangChain.Color' },
  { id: 'cline', name: 'Cline', iconKey: 'Cline' },
  { id: 'openwebui', name: 'OpenWebUI', iconKey: 'OpenWebUI' },
  { id: 'dify', name: 'Dify', iconKey: 'Dify.Color' },
  { id: 'lobechat', name: 'LobeChat', iconKey: 'LobeHub.Color' },
  { id: 'cursor', name: 'Cursor', iconKey: 'Cursor' },
  { id: 'trae', name: 'Trae', iconKey: 'Trae.Color' },
  { id: 'windsurf', name: 'Windsurf', iconKey: 'Windsurf' },
] as const

function MarqueeTrack(props: {
  items: readonly MarqueeItem[]
  reverse?: boolean
  durationSec: number
}) {
  return (
    <div className='landing-marquee-mask group relative overflow-hidden py-2'>
      <div
        className={cn(
          'landing-marquee-track flex w-max items-center',
          props.reverse && 'landing-marquee-track-reverse'
        )}
        style={{ animationDuration: `${props.durationSec}s` }}
      >
        {[0, 1].map((copyIndex) => (
          <div
            aria-hidden={copyIndex === 1}
            className='flex shrink-0 items-center gap-10 pr-10 sm:gap-14 sm:pr-14'
            key={copyIndex}
          >
            {props.items.map((item) => (
              <div
                className='landing-marquee-item flex shrink-0 items-center gap-2.5 select-none'
                key={`${copyIndex}-${item.id}`}
              >
                <span
                  aria-hidden
                  className='landing-marquee-icon flex size-7 items-center justify-center'
                >
                  {getLobeIcon(item.iconKey, 22)}
                </span>
                <span className='text-[15px] font-semibold tracking-tight text-[#667085] transition-colors duration-300 sm:text-base'>
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Infinite dual-track marquee showcasing supported model ecosystems and
 * compatible AI apps/clients, with soft edge fades and hover-to-color focus.
 */
export function ModelMarquee() {
  const { t } = useTranslation()

  return (
    <section className='border-y border-[#101828]/8 bg-white/50 py-14 backdrop-blur-sm sm:py-16 lg:py-20'>
      <div className='mx-auto max-w-7xl px-5 sm:px-8 lg:px-10'>
        <AnimateInView once={false}>
          <p className='text-center text-sm font-semibold tracking-tight text-[#475467] sm:text-base'>
            {t('Connect leading model ecosystems through one gateway')}
          </p>
        </AnimateInView>

        <AnimateInView className='mt-8 flex flex-col gap-5 sm:mt-10 sm:gap-6' delay={100} once={false}>
          <MarqueeTrack durationSec={36} items={MODEL_ECOSYSTEM} />
          <MarqueeTrack durationSec={44} items={APP_ECOSYSTEM} reverse />
        </AnimateInView>
      </div>
    </section>
  )
}
