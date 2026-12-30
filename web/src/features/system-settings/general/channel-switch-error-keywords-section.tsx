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
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import * as z from 'zod'

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'

import { SettingsForm } from '../components/settings-form-layout'
import { SettingsPageFormActions } from '../components/settings-page-context'
import { SettingsSection } from '../components/settings-section'
import { useResetForm } from '../hooks/use-reset-form'
import { useUpdateOption } from '../hooks/use-update-option'

const channelSwitchErrorKeywordsSchema = z.object({
  ChannelSwitchErrorKeywords: z.string(),
})

type ChannelSwitchErrorKeywordsFormValues = z.infer<
  typeof channelSwitchErrorKeywordsSchema
>

type ChannelSwitchErrorKeywordsSectionProps = {
  defaultValues: ChannelSwitchErrorKeywordsFormValues
}

export function ChannelSwitchErrorKeywordsSection({
  defaultValues,
}: ChannelSwitchErrorKeywordsSectionProps) {
  const { t } = useTranslation()
  const updateOption = useUpdateOption()

  const form = useForm({
    resolver: zodResolver(channelSwitchErrorKeywordsSchema),
    defaultValues,
  })

  useResetForm(form, defaultValues)

  const onSubmit = async (data: ChannelSwitchErrorKeywordsFormValues) => {
    await updateOption.mutateAsync({
      key: 'ChannelSwitchErrorKeywords',
      value: data.ChannelSwitchErrorKeywords?.trim() ?? '',
    })
  }

  return (
    <SettingsSection title={t('Channel switch on error keywords')}>
      <Form {...form}>
        <SettingsForm onSubmit={form.handleSubmit(onSubmit)}>
          <SettingsPageFormActions
            onSave={form.handleSubmit(onSubmit)}
            isSaving={updateOption.isPending}
          />
          <FormField
            control={form.control}
            name='ChannelSwitchErrorKeywords'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('Channel switch on error keywords')}</FormLabel>
                <FormControl>
                  <Textarea
                    rows={8}
                    placeholder={t(
                      'one error code or text fragment per line, e.g. rate_limit_exceeded'
                    )}
                    {...field}
                    onChange={(event) => field.onChange(event.target.value)}
                  />
                </FormControl>
                <FormDescription>
                  {t(
                    'One keyword per line, case insensitive. When an upstream error code or message contains any of these keywords, the request switches to another channel of the same group in priority order. This switch does not use the retry budget or the auto-retry status codes. Leave empty to disable.'
                  )}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </SettingsForm>
      </Form>
    </SettingsSection>
  )
}
