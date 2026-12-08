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
import { ArrowLeft, ArrowRight, Menu } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { PublicLayout } from '@/components/layout'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

import { DocsSidebar } from './components/docs-sidebar'
import { EndpointSection } from './components/endpoint-section'
import {
  DOC_CATEGORIES,
  DOC_PAGES,
  DOC_PAGES_MAP,
  isValidDocPageId,
} from './data'
import type { DocPageId } from './types'

function resolveInitialPageId(): DocPageId {
  if (typeof window === 'undefined') return 'overview'
  const hash = window.location.hash.replace(/^#/, '')
  if (isValidDocPageId(hash)) return hash
  return 'overview'
}

export function DocsPage() {
  const { t } = useTranslation()
  const [activePageId, setActivePageId] =
    useState<DocPageId>(resolveInitialPageId)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const activePage = DOC_PAGES_MAP[activePageId]

  const activeCategory = useMemo(
    () =>
      DOC_CATEGORIES.find((cat) => cat.id === activePage.category) ??
      DOC_CATEGORIES[0],
    [activePage.category]
  )

  const { prevPage, nextPage } = useMemo(() => {
    const index = DOC_PAGES.findIndex((page) => page.id === activePageId)
    return {
      prevPage: index > 0 ? DOC_PAGES[index - 1] : null,
      nextPage:
        index >= 0 && index < DOC_PAGES.length - 1
          ? DOC_PAGES[index + 1]
          : null,
    }
  }, [activePageId])

  const quickAnchors = useMemo(() => {
    const anchors: Array<{ id: string; label: string }> = []
    for (const section of activePage.sections) {
      if (section.scenarios && section.scenarios.length > 1) {
        for (const scenario of section.scenarios) {
          anchors.push({
            id: scenario.id,
            label: scenario.badge ?? scenario.title,
          })
        }
      } else {
        anchors.push({ id: section.id, label: section.title })
      }
    }
    return anchors
  }, [activePage])

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '')
      if (isValidDocPageId(hash)) {
        setActivePageId(hash)
      }
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const handleSelectPage = (pageId: DocPageId) => {
    setActivePageId(pageId)
    setMobileNavOpen(false)
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${pageId}`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <PublicLayout>
      <div className='mx-auto w-full max-w-7xl px-2 py-4 sm:px-4 lg:px-6'>
        {/* Top Modality Category Bar */}
        <div className='border-border/70 bg-card/60 mb-6 flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 shadow-xs'>
          <div className='flex min-w-0 items-center gap-1.5 overflow-x-auto'>
            {DOC_CATEGORIES.map((category) => {
              const isSelected = category.id === activePage.category
              const firstPageId = category.pages[0]
              return (
                <Button
                  key={category.id}
                  type='button'
                  size='sm'
                  variant={isSelected ? 'default' : 'ghost'}
                  className={cn(
                    'h-8 shrink-0 rounded-lg px-3 text-xs font-medium',
                    !isSelected && 'text-muted-foreground hover:text-foreground'
                  )}
                  onClick={() => {
                    if (firstPageId) handleSelectPage(firstPageId)
                  }}
                >
                  {t(category.labelKey)}
                </Button>
              )
            })}
          </div>

          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger
              render={
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-8 shrink-0 gap-1.5 lg:hidden'
                  aria-label={t('Documentation Navigation')}
                >
                  <Menu className='size-4' aria-hidden='true' />
                  <span>{t('Menu')}</span>
                </Button>
              }
            />
            <SheetContent side='left' className='w-72 overflow-y-auto p-4'>
              <SheetHeader className='mb-4 p-0 text-left'>
                <SheetTitle>{t('API Documentation')}</SheetTitle>
              </SheetHeader>
              <DocsSidebar
                activePageId={activePageId}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectPage={handleSelectPage}
              />
            </SheetContent>
          </Sheet>
        </div>

        <div className='flex items-start gap-7'>
          {/* Desktop Sticky Sidebar */}
          <aside className='border-border/70 bg-card/50 sticky top-20 hidden max-h-[calc(100vh-6rem)] w-64 shrink-0 overflow-y-auto rounded-2xl border p-4 shadow-xs lg:block'>
            <DocsSidebar
              activePageId={activePageId}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectPage={handleSelectPage}
            />
          </aside>

          {/* Main Documentation Content */}
          <article className='min-w-0 flex-1 space-y-6'>
            {/* Page Hero Header */}
            <header className='border-border/70 bg-card space-y-4 rounded-2xl border p-5 shadow-xs sm:p-7'>
              <div className='flex flex-wrap items-center gap-2'>
                <Badge variant='secondary' className='font-medium'>
                  {t(activeCategory.labelKey)}
                </Badge>
                {activePage.badge && (
                  <Badge variant='outline' className='font-mono text-xs'>
                    {activePage.badge}
                  </Badge>
                )}
              </div>

              <div className='space-y-2'>
                <h1 className='text-foreground text-2xl font-bold tracking-tight sm:text-3xl'>
                  {activePage.title}
                </h1>
                <p className='text-muted-foreground text-sm leading-relaxed sm:text-base'>
                  {activePage.subtitle}
                </p>
              </div>

              {activePage.models && activePage.models.length > 0 && (
                <div className='flex flex-wrap items-center gap-2 pt-1'>
                  <span className='text-muted-foreground text-xs font-medium'>
                    {t('Models')}:
                  </span>
                  {activePage.models.map((modelName) => (
                    <div
                      key={modelName}
                      className='border-border/70 bg-muted/40 inline-flex items-center gap-1 rounded-md border py-0.5 pr-1 pl-2 font-mono text-xs'
                    >
                      <span>{modelName}</span>
                      <CopyButton
                        value={modelName}
                        size='icon'
                        variant='ghost'
                        className='size-5'
                        iconClassName='size-3'
                        tooltip={t('Copy')}
                        successTooltip={t('Copied!')}
                      />
                    </div>
                  ))}
                </div>
              )}

              {quickAnchors.length > 1 && (
                <div className='border-border/60 flex flex-wrap items-center gap-2 border-t pt-3'>
                  <span className='text-muted-foreground text-xs'>
                    {t('On this page')}:
                  </span>
                  {quickAnchors.map((anchor) => (
                    <a
                      key={anchor.id}
                      href={`#${anchor.id}`}
                      onClick={(event) => {
                        event.preventDefault()
                        document
                          .querySelector(`#${CSS.escape(anchor.id)}`)
                          ?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          })
                      }}
                      className='bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-2.5 py-1 text-xs transition-colors'
                    >
                      {anchor.label}
                    </a>
                  ))}
                </div>
              )}
            </header>

            {/* Endpoint & Content Sections */}
            {activePage.sections.map((section) => (
              <EndpointSection key={section.id} section={section} />
            ))}

            {/* FAQ Accordion */}
            {activePage.faqs && activePage.faqs.length > 0 && (
              <div className='border-border/70 bg-card rounded-2xl border px-5 py-3 shadow-xs sm:px-7'>
                <Accordion defaultValue={[activePage.faqs[0].id]}>
                  {activePage.faqs.map((faq) => (
                    <AccordionItem key={faq.id} value={faq.id}>
                      <AccordionTrigger className='py-4 text-sm font-semibold sm:text-base'>
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className='text-muted-foreground list-disc space-y-1.5 pl-5 text-sm leading-relaxed'>
                          {faq.answers.map((answer) => (
                            <li key={answer}>{answer}</li>
                          ))}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            )}

            {/* Prev / Next Footer Navigation */}
            <footer className='border-border/70 grid grid-cols-1 gap-3 border-t pt-5 sm:grid-cols-2'>
              {prevPage ? (
                <button
                  type='button'
                  onClick={() => handleSelectPage(prevPage.id)}
                  className='border-border/70 bg-card hover:border-primary/40 hover:bg-muted/30 flex items-center gap-3 rounded-xl border p-4 text-left transition-colors'
                >
                  <ArrowLeft
                    className='text-muted-foreground size-4 shrink-0'
                    aria-hidden='true'
                  />
                  <div className='min-w-0'>
                    <div className='text-muted-foreground text-xs'>
                      {t('Previous')}
                    </div>
                    <div className='text-foreground truncate text-sm font-medium'>
                      {prevPage.title}
                    </div>
                  </div>
                </button>
              ) : (
                <div />
              )}

              {nextPage && (
                <button
                  type='button'
                  onClick={() => handleSelectPage(nextPage.id)}
                  className='border-border/70 bg-card hover:border-primary/40 hover:bg-muted/30 flex items-center justify-end gap-3 rounded-xl border p-4 text-right transition-colors'
                >
                  <div className='min-w-0'>
                    <div className='text-muted-foreground text-xs'>
                      {t('Next')}
                    </div>
                    <div className='text-foreground truncate text-sm font-medium'>
                      {nextPage.title}
                    </div>
                  </div>
                  <ArrowRight
                    className='text-muted-foreground size-4 shrink-0'
                    aria-hidden='true'
                  />
                </button>
              )}
            </footer>
          </article>
        </div>
      </div>
    </PublicLayout>
  )
}
