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
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { DocsPage } from '../index'

vi.mock('@/components/layout', () => ({
  PublicLayout: (props: { children: ReactNode }) => (
    <div data-testid='public-layout'>{props.children}</div>
  ),
}))

beforeEach(() => {
  window.history.replaceState(null, '', '/docs')
  window.scrollTo = vi.fn()
})

afterEach(() => {
  cleanup()
})

test('switches across Video (Wan 3.0), Image (gpt-image-2.5-flare), and Audio (qwen-audio-3.1-tts-plus) categories', async () => {
  const user = userEvent.setup()
  render(<DocsPage />)

  // Default page is overview
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    '快速开始与鉴权'
  )

  // Switch to Video Models (Wan 3.0 Aliyun DashScope format)
  await user.click(screen.getByRole('button', { name: 'Video Models' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Wan 3.0 视频生成（百炼官方协议）'
  )
  expect(
    screen.getByText(
      'https://www.shwll.cn/api/v1/services/aigc/video-generation/video-synthesis'
    )
  ).toBeInTheDocument()
  expect(screen.getByText('X-DashScope-Async')).toBeInTheDocument()
  expect(screen.getByText(/glass\.pptx/)).toBeInTheDocument()

  // Switch to HappyWan page inside Video Models
  await user.click(
    screen.getByRole('button', { name: 'HappyWan 视频生成（百炼官方协议）' })
  )
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'HappyWan 视频生成（百炼官方协议）'
  )
  expect(screen.getAllByText('happywan-官方满血').length).toBeGreaterThan(0)
  expect(screen.getAllByText('happywan-fixed').length).toBeGreaterThan(0)

  // Switch to Image Models (gpt-image-2.5-flare)
  await user.click(screen.getByRole('button', { name: 'Image Models' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    '文生图 (Image Generation)'
  )
  expect(
    screen.getByText('https://www.shwll.cn/v1/images/generations')
  ).toBeInTheDocument()
  expect(screen.getAllByText('gpt-image-2.5-flare').length).toBeGreaterThan(0)

  // Switch to Audio & TTS (qwen-audio-3.1-tts-plus & qwen-audio-3.1-realtime-flash)
  await user.click(screen.getByRole('button', { name: 'Audio & TTS' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Qwen 语音合成 (TTS)'
  )
  expect(
    screen.getByText(
      'https://www.shwll.cn/tts/api/v1/services/aigc/multimodal-generation/generation'
    )
  ).toBeInTheDocument()
  expect(screen.getAllByText('qwen-audio-3.1-tts-plus').length).toBeGreaterThan(
    0
  )

  await user.click(
    screen.getByRole('button', { name: '实时语音对话 (Realtime WebSocket)' })
  )
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    '实时语音对话 (Realtime WebSocket)'
  )
  expect(
    screen.getByText(
      'wss://www.shwll.cn/v1/realtime?model=qwen-audio-3.1-realtime-flash'
    )
  ).toBeInTheDocument()
  expect(
    screen.getAllByText('qwen-audio-3.1-realtime-flash').length
  ).toBeGreaterThan(0)
})

test('switches code examples between cURL, Python, and Node.js tabs', async () => {
  const user = userEvent.setup()
  window.history.replaceState(null, '', '/docs#image-generation')
  render(<DocsPage />)

  // cURL is visible by default
  expect(screen.getByText(/curl --location/)).toBeInTheDocument()

  // Switch to Python tab
  await user.click(screen.getByRole('tab', { name: 'Python' }))
  expect(screen.getByText(/client\.images\.generate/)).toBeInTheDocument()

  // Switch to Node.js tab
  await user.click(screen.getByRole('tab', { name: 'Node.js' }))
  expect(screen.getByText(/import OpenAI from 'openai'/)).toBeInTheDocument()
})

test('filters sidebar pages by model name and shows empty message when unmatched', async () => {
  const user = userEvent.setup()
  render(<DocsPage />)

  const searchInput = screen.getByPlaceholderText('Search docs or models...')
  await user.type(searchInput, 'qwen-audio-3.1-tts-plus')

  expect(
    screen.getByRole('button', { name: 'Qwen 语音合成 (TTS)' })
  ).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: '文生图 (Image Generation)' })
  ).not.toBeInTheDocument()

  await user.clear(searchInput)
  await user.type(searchInput, 'non-existent-model-xyz')
  expect(
    screen.getByText('No matching documentation found')
  ).toBeInTheDocument()
})
