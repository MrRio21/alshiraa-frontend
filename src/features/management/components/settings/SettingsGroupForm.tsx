import { useState } from 'react'
import { Calculator, Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { useAuthStore } from '@/store/authStore'
import { SETTINGS_UPDATE } from '../../constants/permissions'
import { useSettings, useUpdateSettings } from '../../hooks/useSettings'
import type { AppSetting, SettingGroup, SettingValues } from '../../types/settings.type'
import { SETTING_GROUP_LABELS, SETTING_LABELS } from './settingLabels'
import { t } from '@/i18n/t'

const isNumeric = (setting: AppSetting) => setting.type === 'decimal' || setting.type === 'integer'

/** One settings group (one sidebar page): shown with settings.show, editable with settings.update. */
export function SettingsGroupForm({ group }: { group: SettingGroup }) {
  const canEdit = useAuthStore((state) => state.hasPermission(SETTINGS_UPDATE))
  const { data: settings, isLoading, error } = useSettings(group)
  const { mutate: save, isPending } = useUpdateSettings(group)
  // Only the fields the user touched; the rest show the saved value.
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const heading = SETTING_GROUP_LABELS[group]

  const valueOf = (setting: AppSetting) => drafts[setting.key] ?? String(setting.value ?? '')
  const changed = (settings ?? []).filter(
    (setting) => setting.key in drafts && drafts[setting.key] !== String(setting.value ?? '')
  )

  const handleSave = () => {
    const values: SettingValues = {}
    for (const setting of changed) {
      const raw = drafts[setting.key].trim()
      if (isNumeric(setting)) {
        const max = SETTING_LABELS[`${group}.${setting.key}`]?.max
        if (raw === '' || Number.isNaN(Number(raw)) || (max != null && Number(raw) > max)) {
          setFormError(t('أدخل رقماً من 0 إلى 100'))
          return
        }
        values[setting.key] = Number(raw)
      } else if (setting.type === 'boolean') {
        values[setting.key] = raw === 'true'
      } else {
        values[setting.key] = raw
      }
    }
    setFormError(null)
    save(values, { onSuccess: () => setDrafts({}) })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-slide-up" data-testid={`settings-${group}`}>
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t(heading.title)}</h1>
        <p className="mt-1 text-sm text-slate-500">{t(heading.description)}</p>
      </div>

      <FormSectionCard icon={<Calculator className="h-5 w-5" />} title={t(heading.section)}>
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          </div>
        ) : error || !settings ? (
          <p className="text-sm text-red-500">{t('تعذر تحميل الإعدادات')}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {settings.map((setting) => {
              const meta = SETTING_LABELS[`${group}.${setting.key}`]
              const inputId = `setting-${group}-${setting.key}`
              if (setting.type === 'boolean') {
                return (
                  <div key={setting.key} className="space-y-2 md:col-span-2">
                    <label htmlFor={inputId} className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={valueOf(setting) === 'true'}
                        disabled={!canEdit || isPending}
                        onChange={(event) =>
                          setDrafts((current) => ({ ...current, [setting.key]: String(event.target.checked) }))
                        }
                      />
                      {t(meta?.label ?? setting.key)}
                    </label>
                    {meta?.hint ? <p className="text-xs text-slate-500">{t(meta.hint)}</p> : null}
                  </div>
                )
              }
              return (
                <div key={setting.key} className="space-y-2">
                  <Label htmlFor={inputId}>{t(meta?.label ?? setting.key)}</Label>
                  {isNumeric(setting) ? (
                    <NumberInput
                      id={inputId}
                      value={valueOf(setting)}
                      allowDecimal={setting.type === 'decimal'}
                      unit={meta?.unit}
                      readOnly={!canEdit}
                      disabled={isPending}
                      className={!canEdit ? 'bg-slate-50 text-slate-600' : undefined}
                      onValueChange={(value) => setDrafts((current) => ({ ...current, [setting.key]: value }))}
                    />
                  ) : meta?.options ? (
                    <select
                      id={inputId}
                      className="input w-full"
                      value={valueOf(setting)}
                      disabled={!canEdit || isPending}
                      onChange={(event) => setDrafts((current) => ({ ...current, [setting.key]: event.target.value }))}
                    >
                      {meta.options.map((option) => (
                        <option key={option.value} value={option.value}>{t(option.label)}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={inputId}
                      className="input w-full"
                      value={valueOf(setting)}
                      readOnly={!canEdit}
                      disabled={isPending}
                      onChange={(event) =>
                        setDrafts((current) => ({ ...current, [setting.key]: event.target.value }))
                      }
                    />
                  )}
                  {meta?.hint ? <p className="text-xs text-slate-500">{t(meta.hint)}</p> : null}
                </div>
              )
            })}
          </div>
        )}
        {formError ? <p className="mt-4 text-sm text-red-500">{formError}</p> : null}
      </FormSectionCard>

      {canEdit && settings ? (
        <div className="flex justify-end">
          <Button type="button" onClick={handleSave} disabled={isPending || changed.length === 0} className="min-w-[150px]">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t('حفظ التعديلات')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
