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
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ModelMarquee } from '../model-marquee'

describe('ModelMarquee', () => {
  it('renders both the model ecosystem track and the AI app ecosystem track', () => {
    render(<ModelMarquee />)

    expect(screen.getAllByText('OpenAI').length).toBe(2)
    expect(screen.getAllByText('Claude').length).toBe(2)
    expect(screen.getAllByText('Gemini').length).toBe(2)
    expect(screen.getAllByText('DeepSeek').length).toBe(2)
    expect(screen.getAllByText('Cherry Studio').length).toBe(2)
    expect(screen.getAllByText('LangChain').length).toBe(2)
    expect(screen.getAllByText('Roo Code').length).toBe(2)
    expect(screen.getAllByText('Cline').length).toBe(2)
  })
})
