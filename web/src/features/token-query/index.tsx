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
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface TokenLog {
  id?: number
  created_at?: number
  model_name?: string
  prompt_tokens?: number
  completion_tokens?: number
  quota?: number
  use_time?: number
}

/** `/api/log/token` answers 200 with success=false for an unknown token. */
async function fetchTokenLogs(token: string): Promise<TokenLog[]> {
  const res = await fetch('/api/log/token', {
    headers: { Authorization: `Bearer ${token.trim()}` },
  })
  const body = await res.json().catch(() => null)
  if (!body || body.success !== true) {
    throw new Error(body?.message || 'Invalid token')
  }
  return Array.isArray(body.data) ? body.data : []
}

function formatTime(seconds?: number): string {
  if (!seconds) return '-'
  return new Date(seconds * 1000).toLocaleString()
}

/**
 * Public token lookup page: a customer pastes an API key and sees the calls
 * that key made, without signing in. Backed by GET /api/log/token, which
 * authenticates the key itself.
 */
export function TokenQueryPage() {
  const { t } = useTranslation()
  const [token, setToken] = useState('')
  const [logs, setLogs] = useState<TokenLog[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!token.trim()) return
    setLoading(true)
    setError('')
    setLogs(null)
    try {
      setLogs(await fetchTokenLogs(token))
    } catch (err) {
      setError((err as Error).message || t('Query failed'))
    } finally {
      setLoading(false)
    }
  }

  const totalCalls = logs?.length ?? 0
  const totalTokens =
    logs?.reduce(
      (sum, l) => sum + (l.prompt_tokens ?? 0) + (l.completion_tokens ?? 0),
      0
    ) ?? 0
  const totalQuota = logs?.reduce((sum, l) => sum + (l.quota ?? 0), 0) ?? 0

  return (
    <PublicLayout>
      <div className='mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8'>
        <h1 className='text-2xl font-semibold'>{t('Token Query')}</h1>
        <p className='text-muted-foreground mt-2 text-sm'>
          {t(
            'Enter an API key to review the calls it made and the quota it consumed.'
          )}
        </p>

        <form
          onSubmit={handleSubmit}
          className='bg-card border-border/70 mt-6 flex flex-col gap-3 rounded-2xl border p-4 shadow-sm sm:flex-row'
        >
          <Input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={t('sk-...')}
            className='flex-1'
            autoComplete='off'
          />
          <Button type='submit' disabled={loading || !token.trim()}>
            {loading ? t('Querying...') : t('Query')}
          </Button>
        </form>

        {error && (
          <p className='text-destructive mt-4 text-sm'>{error}</p>
        )}

        {logs && (
          <>
            <div className='mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3'>
              {[
                [t('Total calls'), totalCalls.toLocaleString()],
                [t('Total tokens'), totalTokens.toLocaleString()],
                [t('Total quota'), totalQuota.toLocaleString()],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className='bg-card border-border/70 rounded-xl border p-4'
                >
                  <p className='text-muted-foreground text-xs'>{label}</p>
                  <p className='mt-1 text-xl font-semibold'>{value}</p>
                </div>
              ))}
            </div>

            {logs.length === 0 ? (
              <p className='text-muted-foreground mt-6 text-sm'>
                {t('This token has no call records yet.')}
              </p>
            ) : (
              <div className='bg-card border-border/70 mt-4 overflow-x-auto rounded-2xl border shadow-sm'>
                <table className='w-full text-sm'>
                  <thead className='bg-muted/50 text-muted-foreground'>
                    <tr>
                      {[
                        t('Time'),
                        t('Model'),
                        t('Prompt tokens'),
                        t('Completion tokens'),
                        t('Quota'),
                        t('Duration'),
                      ].map((h) => (
                        <th key={h} className='px-4 py-3 text-left font-medium'>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logs.slice(0, 50).map((log, index) => (
                      <tr
                        key={log.id ?? index}
                        className='border-border/60 border-t'
                      >
                        <td className='px-4 py-2.5 whitespace-nowrap'>
                          {formatTime(log.created_at)}
                        </td>
                        <td className='px-4 py-2.5'>{log.model_name || '-'}</td>
                        <td className='px-4 py-2.5'>
                          {log.prompt_tokens ?? 0}
                        </td>
                        <td className='px-4 py-2.5'>
                          {log.completion_tokens ?? 0}
                        </td>
                        <td className='px-4 py-2.5'>{log.quota ?? 0}</td>
                        <td className='px-4 py-2.5'>
                          {log.use_time ? `${log.use_time}s` : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {logs.length > 50 && (
              <p className='text-muted-foreground mt-2 text-xs'>
                {t('Showing the 50 most recent calls.')}
              </p>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  )
}
