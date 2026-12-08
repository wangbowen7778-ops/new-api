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
import {
  AudioLines,
  BookOpen,
  HelpCircle,
  Image as ImageIcon,
  Laptop,
  MessageSquareText,
  Search,
  Video,
} from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import { DOC_CATEGORIES, DOC_PAGES_MAP } from '../data'
import type { DocCategoryId, DocPageId } from '../types'

function CategoryIcon(props: { category: DocCategoryId }) {
  const iconClass = 'size-4 shrink-0 text-muted-foreground'
  switch (props.category) {
    case 'getting-started':
      return <BookOpen className={iconClass} aria-hidden='true' />
    case 'text':
      return <MessageSquareText className={iconClass} aria-hidden='true' />
    case 'image':
      return <ImageIcon className={iconClass} aria-hidden='true' />
    case 'video':
      return <Video className={iconClass} aria-hidden='true' />
    case 'audio':
      return <AudioLines className={iconClass} aria-hidden='true' />
    case 'clients':
      return <Laptop className={iconClass} aria-hidden='true' />
    case 'support':
      return <HelpCircle className={iconClass} aria-hidden='true' />
  }
}

type DocsSidebarProps = {
  activePageId: DocPageId
  searchQuery: string
  onSearchChange: (value: string) => void
  onSelectPage: (pageId: DocPageId) => void
}

export function DocsSidebar(props: DocsSidebarProps) {
  const { t } = useTranslation()

  const filteredCategories = useMemo(() => {
    const query = props.searchQuery.trim().toLowerCase()
    if (!query) return DOC_CATEGORIES

    return DOC_CATEGORIES.map((category) => {
      const matchedPages = category.pages.filter((pageId) => {
        const page = DOC_PAGES_MAP[pageId]
        const haystack = [
          page.title,
          page.subtitle,
          page.badge ?? '',
          ...(page.models ?? []),
          ...page.sections.map((s) => `${s.title} ${s.endpoint ?? ''}`),
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(query)
      })
      return { ...category, pages: matchedPages }
    }).filter((category) => category.pages.length > 0)
  }, [props.searchQuery])

  return (
    <nav aria-label={t('Documentation Navigation')} className='space-y-4'>
      <div className='relative'>
        <Search
          className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2'
          aria-hidden='true'
        />
        <Input
          value={props.searchQuery}
          onChange={(event) => props.onSearchChange(event.target.value)}
          placeholder={t('Search docs or models...')}
          className='h-8 pl-8 text-xs'
          aria-label={t('Search docs or models...')}
        />
      </div>

      {filteredCategories.length === 0 ? (
        <p className='text-muted-foreground px-2 py-6 text-center text-xs'>
          {t('No matching documentation found')}
        </p>
      ) : (
        <div className='space-y-5'>
          {filteredCategories.map((category) => (
            <div key={category.id} className='space-y-1.5'>
              <div className='flex items-center gap-2 px-2'>
                <CategoryIcon category={category.id} />
                <span className='text-muted-foreground text-xs font-semibold tracking-wider uppercase'>
                  {t(category.labelKey)}
                </span>
              </div>
              <div className='space-y-0.5'>
                {category.pages.map((pageId) => {
                  const page = DOC_PAGES_MAP[pageId]
                  const isActive = props.activePageId === pageId
                  return (
                    <button
                      key={pageId}
                      type='button'
                      onClick={() => props.onSelectPage(pageId)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors',
                        isActive
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                      )}
                    >
                      <span className='truncate'>{page.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </nav>
  )
}
