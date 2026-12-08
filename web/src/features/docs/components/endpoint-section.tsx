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
import { AlertTriangle, Info, Lightbulb } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

import type { CalloutTone, DocEndpointSection, HttpMethod } from '../types'
import { CodeTabs } from './code-tabs'

const METHOD_BADGE_CLASSES: Record<HttpMethod, string> = {
  GET: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400',
  POST: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  PUT: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  DELETE: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
}

function CalloutIcon(props: { tone: CalloutTone }) {
  if (props.tone === 'warning') {
    return (
      <AlertTriangle
        className='text-amber-600 dark:text-amber-400'
        aria-hidden='true'
      />
    )
  }
  if (props.tone === 'tip') {
    return (
      <Lightbulb
        className='text-emerald-600 dark:text-emerald-400'
        aria-hidden='true'
      />
    )
  }
  return <Info className='text-sky-600 dark:text-sky-400' aria-hidden='true' />
}

type EndpointSectionProps = {
  section: DocEndpointSection
}

export function EndpointSection(props: EndpointSectionProps) {
  const { t } = useTranslation()
  const section = props.section

  return (
    <section
      id={section.id}
      className='border-border/70 bg-card scroll-mt-24 space-y-6 rounded-2xl border p-5 shadow-xs sm:p-7'
    >
      <div className='space-y-2'>
        <div className='flex flex-wrap items-center gap-2.5'>
          <h2 className='text-foreground text-lg font-semibold tracking-tight sm:text-xl'>
            {section.title}
          </h2>
          {section.protocolTag && (
            <Badge variant='secondary' className='font-normal'>
              {section.protocolTag}
            </Badge>
          )}
        </div>
        <p className='text-muted-foreground text-sm leading-relaxed'>
          {section.summary}
        </p>
      </div>

      {section.endpoint && (
        <div className='border-border/80 bg-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5'>
          <div className='flex min-w-0 flex-1 items-center gap-2.5'>
            {section.method && (
              <Badge
                variant='outline'
                className={cn(
                  'shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-semibold',
                  METHOD_BADGE_CLASSES[section.method]
                )}
              >
                {section.method}
              </Badge>
            )}
            <code className='text-foreground min-w-0 truncate font-mono text-xs sm:text-[13px]'>
              {section.endpoint}
            </code>
          </div>
          <CopyButton
            value={section.endpoint}
            size='sm'
            variant='ghost'
            className='text-muted-foreground hover:text-foreground h-7 px-2 text-xs'
            iconClassName='size-3.5'
            tooltip={t('Copy URL')}
            successTooltip={t('Copied!')}
          />
        </div>
      )}

      {section.headers && section.headers.length > 0 && (
        <div className='space-y-2.5'>
          <h3 className='text-foreground text-sm font-semibold'>
            {t('Request Headers')}
          </h3>
          <div className='border-border/70 overflow-hidden rounded-xl border'>
            <Table>
              <TableHeader className='bg-muted/40'>
                <TableRow className='hover:bg-transparent'>
                  <TableHead className='h-9 px-3 text-xs'>Header</TableHead>
                  <TableHead className='h-9 px-3 text-xs'>
                    {t('Example Value')}
                  </TableHead>
                  <TableHead className='h-9 px-3 text-xs'>
                    {t('Description')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className='[&>tr]:h-auto'>
                {section.headers.map((header) => (
                  <TableRow key={header.name}>
                    <TableCell className='px-3 py-2.5 font-mono text-xs font-medium'>
                      {header.name}
                    </TableCell>
                    <TableCell className='px-3 py-2.5 font-mono text-xs'>
                      <code className='bg-muted rounded px-1.5 py-0.5'>
                        {header.value}
                      </code>
                    </TableCell>
                    <TableCell className='text-muted-foreground px-3 py-2.5 text-xs whitespace-normal'>
                      {header.description}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {section.callouts && section.callouts.length > 0 && (
        <div className='space-y-3'>
          {section.callouts.map((callout) => (
            <Alert
              key={`${section.id}-${callout.tone}-${callout.title ?? callout.items[0] ?? ''}`}
              className={cn(
                'rounded-xl px-4 py-3',
                callout.tone === 'warning' &&
                  'border-amber-500/30 bg-amber-500/5',
                callout.tone === 'tip' &&
                  'border-emerald-500/30 bg-emerald-500/5',
                callout.tone === 'info' && 'border-sky-500/30 bg-sky-500/5'
              )}
            >
              <CalloutIcon tone={callout.tone} />
              {callout.title && (
                <AlertTitle className='text-sm font-semibold'>
                  {callout.title}
                </AlertTitle>
              )}
              <AlertDescription className='mt-1 space-y-1.5 text-xs leading-relaxed sm:text-sm'>
                <ul className='list-disc space-y-1 pl-4'>
                  {callout.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {section.scenarios && section.scenarios.length > 0 && (
        <div className='space-y-6'>
          {section.scenarios.map((scenario) => (
            <div
              key={scenario.id}
              id={scenario.id}
              className='scroll-mt-24 space-y-3'
            >
              <div className='space-y-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <h3 className='text-foreground text-base font-semibold'>
                    {scenario.title}
                  </h3>
                  {scenario.badge && (
                    <Badge variant='outline' className='text-xs font-normal'>
                      {scenario.badge}
                    </Badge>
                  )}
                </div>
                <p className='text-muted-foreground text-sm'>
                  {scenario.description}
                </p>
              </div>
              <CodeTabs
                snippets={scenario.snippets}
                responseExample={scenario.responseExample}
              />
            </div>
          ))}
        </div>
      )}

      {section.params && section.params.length > 0 && (
        <div className='space-y-2.5'>
          <h3 className='text-foreground text-sm font-semibold'>
            {section.paramTableTitle ?? t('Request Parameters')}
          </h3>
          <div className='border-border/70 overflow-hidden rounded-xl border'>
            <Table>
              <TableHeader className='bg-muted/40'>
                <TableRow className='hover:bg-transparent'>
                  <TableHead className='h-9 px-3 text-xs'>
                    {t('Parameter')}
                  </TableHead>
                  <TableHead className='h-9 px-3 text-xs'>
                    {t('Type')}
                  </TableHead>
                  <TableHead className='h-9 px-3 text-xs'>
                    {t('Required')}
                  </TableHead>
                  <TableHead className='h-9 px-3 text-xs'>
                    {t('Default')}
                  </TableHead>
                  <TableHead className='h-9 px-3 text-xs'>
                    {t('Description')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className='[&>tr]:h-auto'>
                {section.params.map((param) => (
                  <TableRow key={param.name}>
                    <TableCell className='px-3 py-2.5 font-mono text-xs font-medium'>
                      {param.name}
                    </TableCell>
                    <TableCell className='text-muted-foreground px-3 py-2.5 font-mono text-xs'>
                      {param.type}
                    </TableCell>
                    <TableCell className='px-3 py-2.5 text-xs'>
                      {param.required ? (
                        <Badge
                          variant='destructive'
                          className='h-5 text-[11px]'
                        >
                          {t('Required')}
                        </Badge>
                      ) : (
                        <span className='text-muted-foreground'>
                          {t('Optional')}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className='px-3 py-2.5 font-mono text-xs'>
                      {param.defaultValue ? (
                        <code className='bg-muted rounded px-1.5 py-0.5'>
                          {param.defaultValue}
                        </code>
                      ) : (
                        <span className='text-muted-foreground'>—</span>
                      )}
                    </TableCell>
                    <TableCell className='text-muted-foreground px-3 py-2.5 text-xs whitespace-normal'>
                      {param.description}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {section.extraTables && section.extraTables.length > 0 && (
        <div className='space-y-4'>
          {section.extraTables.map((extraTable) => (
            <div key={extraTable.title} className='space-y-2.5'>
              <h3 className='text-foreground text-sm font-semibold'>
                {extraTable.title}
              </h3>
              <div className='border-border/70 overflow-hidden rounded-xl border'>
                <Table>
                  <TableHeader className='bg-muted/40'>
                    <TableRow className='hover:bg-transparent'>
                      {extraTable.columns.map((col) => (
                        <TableHead key={col} className='h-9 px-3 text-xs'>
                          {col}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody className='[&>tr]:h-auto'>
                    {extraTable.rows.map((row) => (
                      <TableRow key={row.join('|')}>
                        {row.map((cell, cellIndex) => (
                          <TableCell
                            key={`${extraTable.columns[cellIndex] ?? cellIndex}-${cell}`}
                            className={cn(
                              'px-3 py-2.5 text-xs whitespace-normal',
                              cellIndex === 0
                                ? 'font-mono font-medium'
                                : 'text-muted-foreground'
                            )}
                          >
                            {cell}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          ))}
        </div>
      )}

      {section.steps && section.steps.length > 0 && (
        <div className='space-y-5'>
          {section.steps.map((step) => (
            <div
              key={`${section.id}-${step.title}`}
              className='border-border/60 bg-muted/20 space-y-3 rounded-xl border p-4'
            >
              <h3 className='text-foreground text-sm font-semibold'>
                {step.title}
              </h3>
              {step.description && (
                <p className='text-muted-foreground text-sm leading-relaxed'>
                  {step.description}
                </p>
              )}
              {step.table && (
                <div className='border-border/70 bg-card overflow-hidden rounded-lg border'>
                  <Table>
                    <TableHeader className='bg-muted/40'>
                      <TableRow className='hover:bg-transparent'>
                        {step.table.columns.map((col) => (
                          <TableHead key={col} className='h-9 px-3 text-xs'>
                            {col}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody className='[&>tr]:h-auto'>
                      {step.table.rows.map((row) => (
                        <TableRow key={row.join('|')}>
                          {row.map((cell, cellIndex) => (
                            <TableCell
                              key={`${step.table?.columns[cellIndex] ?? cellIndex}-${cell}`}
                              className={cn(
                                'px-3 py-2 text-xs whitespace-normal',
                                cellIndex === 0
                                  ? 'font-medium'
                                  : 'text-muted-foreground font-mono'
                              )}
                            >
                              {cell}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              {step.code && step.code.length > 0 && (
                <CodeTabs snippets={step.code} />
              )}
              {step.image && (
                <div className='pt-1'>
                  <a
                    href={step.image.src}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='border-border/70 block overflow-hidden rounded-lg border transition-opacity hover:opacity-95'
                  >
                    <img
                      src={step.image.src}
                      alt={step.image.alt}
                      loading='lazy'
                      className='max-h-96 w-auto max-w-full cursor-zoom-in object-contain'
                    />
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
