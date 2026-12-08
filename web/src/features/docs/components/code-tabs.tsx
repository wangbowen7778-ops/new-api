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
import { Terminal } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

import type { CodeSnippet } from '../types'

type CodeTabsProps = {
  snippets: CodeSnippet[]
  responseExample?: string
  className?: string
}

export function CodeTabs(props: CodeTabsProps) {
  const { t } = useTranslation()
  const [selectedId, setSelectedId] = useState<string>(
    props.snippets[0]?.id ?? ''
  )

  const activeSnippet =
    props.snippets.find((item) => item.id === selectedId) ?? props.snippets[0]

  if (!activeSnippet) return null

  return (
    <div className={cn('space-y-3', props.className)}>
      <div className='border-border/80 bg-muted/30 overflow-hidden rounded-xl border'>
        <Tabs
          value={activeSnippet.id}
          onValueChange={(value) => {
            if (typeof value === 'string') setSelectedId(value)
          }}
          className='gap-0'
        >
          <div className='border-border/70 bg-muted/60 flex items-center justify-between gap-2 border-b px-3 py-2'>
            <div className='flex min-w-0 items-center gap-2'>
              <Terminal
                className='text-muted-foreground size-3.5 shrink-0'
                aria-hidden='true'
              />
              {props.snippets.length > 1 ? (
                <TabsList className='bg-background/70 h-7 p-0.5'>
                  {props.snippets.map((snippet) => (
                    <TabsTrigger
                      key={snippet.id}
                      value={snippet.id}
                      className='h-6 px-2.5 text-xs'
                    >
                      {snippet.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              ) : (
                <span className='text-muted-foreground font-mono text-xs font-medium'>
                  {activeSnippet.label}
                </span>
              )}
            </div>
            <CopyButton
              value={activeSnippet.code}
              size='sm'
              variant='ghost'
              className='text-muted-foreground hover:text-foreground h-7 gap-1.5 px-2 text-xs'
              iconClassName='size-3.5'
              tooltip={t('Copy code')}
              successTooltip={t('Copied!')}
            >
              <span>{t('Copy')}</span>
            </CopyButton>
          </div>

          {props.snippets.map((snippet) => (
            <TabsContent key={snippet.id} value={snippet.id} className='mt-0'>
              <pre className='bg-card/60 text-foreground max-h-[440px] overflow-auto p-4 font-mono text-[13px] leading-relaxed'>
                <code>{snippet.code}</code>
              </pre>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {props.responseExample && (
        <div className='border-border/70 bg-muted/20 overflow-hidden rounded-xl border'>
          <div className='border-border/60 bg-muted/45 flex items-center justify-between border-b px-3 py-1.5'>
            <span className='text-muted-foreground font-mono text-xs font-medium'>
              {t('Response Example')} (JSON)
            </span>
            <CopyButton
              value={props.responseExample}
              size='sm'
              variant='ghost'
              className='text-muted-foreground hover:text-foreground h-7 gap-1 px-2 text-xs'
              iconClassName='size-3.5'
              tooltip={t('Copy')}
              successTooltip={t('Copied!')}
            />
          </div>
          <pre className='text-foreground/90 max-h-72 overflow-auto p-4 font-mono text-xs leading-relaxed'>
            <code>{props.responseExample}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
