import { useRef, useState, type ReactNode } from 'react'
import { Building2, FileBadge, ImagePlus, Loader2, MapPin, Phone, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { useAuthStore } from '@/store/authStore'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { SETTINGS_UPDATE } from '../../constants/permissions'
import { useSettingFile, useSettingFilePreview, useSettings, useUpdateSettings } from '../../hooks/useSettings'
import type { AppSetting, SettingValues } from '../../types/settings.type'

interface Field {
  key: string
  label: string
  hint?: string
  required?: boolean
  dir?: 'ltr' | 'rtl'
  inputMode?: 'numeric' | 'email' | 'tel' | 'url'
  maxLength?: number
  wide?: boolean
}

const SECTIONS: { title: string; icon: ReactNode; fields: Field[] }[] = [
  {
    title: 'الهوية',
    icon: <Building2 className="h-5 w-5" />,
    fields: [
      { key: 'name_ar', label: 'اسم الشركة بالعربي', required: true },
      { key: 'name_en', label: 'اسم الشركة بالإنجليزي', dir: 'ltr' },
      { key: 'cities_ar', label: 'المدن / الفروع بالعربي', hint: 'بيظهر تحت الاسم في الترويسة، مثلاً: جدة ـ الرياض ـ الدمام' },
      { key: 'cities_en', label: 'المدن / الفروع بالإنجليزي', hint: 'Jeddah - Riyadh - Dammam', dir: 'ltr' },
    ],
  },
  {
    title: 'السجلات الرسمية',
    icon: <FileBadge className="h-5 w-5" />,
    fields: [
      { key: 'commercial_registration', label: 'السجل التجاري', hint: '10 أرقام', dir: 'ltr', inputMode: 'numeric', maxLength: 10 },
      { key: 'unified_number', label: 'الرقم الموحد', hint: '10 أرقام يبدأ بـ 7', dir: 'ltr', inputMode: 'numeric', maxLength: 10 },
      { key: 'vat_number', label: 'الرقم الضريبي', hint: '15 رقم يبدأ وينتهي بـ 3', dir: 'ltr', inputMode: 'numeric', maxLength: 15 },
      { key: 'transport_license', label: 'رخصة النقل', hint: 'رقم ترخيص هيئة النقل العام', dir: 'ltr' },
      { key: 'customs_license', label: 'رخصة التخليص', hint: 'تظهر في الترويسة', dir: 'ltr' },
    ],
  },
  {
    title: 'التواصل',
    icon: <Phone className="h-5 w-5" />,
    fields: [
      { key: 'phone', label: 'التليفون', dir: 'ltr', inputMode: 'tel' },
      { key: 'mobile', label: 'الموبايل', dir: 'ltr', inputMode: 'tel' },
      { key: 'email', label: 'الإيميل', dir: 'ltr', inputMode: 'email' },
      { key: 'website', label: 'الموقع الإلكتروني', hint: 'مثال: https://example.com', dir: 'ltr', inputMode: 'url' },
    ],
  },
  {
    title: 'العنوان الوطني',
    icon: <MapPin className="h-5 w-5" />,
    fields: [
      { key: 'address_ar', label: 'العنوان بالعربي', wide: true },
      { key: 'address_en', label: 'العنوان بالإنجليزي', dir: 'ltr', wide: true },
      { key: 'city', label: 'المدينة' },
      { key: 'district', label: 'الحي' },
      { key: 'postal_code', label: 'الرمز البريدي', hint: '5 أرقام', dir: 'ltr', inputMode: 'numeric', maxLength: 5 },
      { key: 'building_number', label: 'رقم المبنى', hint: '4 أرقام', dir: 'ltr', inputMode: 'numeric', maxLength: 4 },
      { key: 'additional_number', label: 'الرقم الإضافي', hint: '4 أرقام', dir: 'ltr', inputMode: 'numeric', maxLength: 4 },
    ],
  },
]

/** بيانات الشركة: the letterhead of every document and the invoice footer read it. */
export function CompanySettingsPage() {
  const canEdit = useAuthStore((state) => state.hasPermission(SETTINGS_UPDATE))
  const { data: settings, isLoading, error, dataUpdatedAt } = useSettings('company')
  const { mutate: save, isPending } = useUpdateSettings('company')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  const byKey = new Map((settings ?? []).map((setting) => [setting.key, setting]))
  const saved = (key: string) => String(byKey.get(key)?.value ?? '')
  const valueOf = (key: string) => drafts[key] ?? saved(key)
  const changed = Object.keys(drafts).filter((key) => drafts[key].trim() !== saved(key))

  const handleSave = () => {
    if (valueOf('name_ar').trim() === '') {
      setErrors({ name_ar: t('اسم الشركة بالعربي مطلوب') })
      return
    }
    const values: SettingValues = {}
    for (const key of changed) values[key] = drafts[key].trim() === '' ? null : drafts[key].trim()
    setErrors({})
    save(values, {
      onSuccess: () => setDrafts({}),
      onError: (failure: unknown) => {
        const fieldErrors = getValidationErrors(failure) ?? {}
        setErrors(Object.fromEntries(Object.entries(fieldErrors).map(([field, messages]) => [field.replace('settings.', ''), [messages].flat()[0] ?? ''])))
      },
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-slide-up" data-testid="settings-company">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('بيانات الشركة')}</h1>
        <p className="mt-1 text-sm text-slate-500">{t('تظهر في ترويسة كل المستندات وفي فوتر الفاتورة')}</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
        </div>
      ) : error || !settings ? (
        <p className="text-sm text-red-500">{t('تعذر تحميل الإعدادات')}</p>
      ) : (
        <>
          <FormSectionCard icon={<ImagePlus className="h-5 w-5" />} title={t('اللوجو والترويسة')}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ImageSetting fileKey="logo" label={t('لوجو الشركة')} hint={t('PNG أو JPG حتى 2 ميجا')} setting={byKey.get('logo')} version={dataUpdatedAt} canEdit={canEdit} />
              <ImageSetting
                fileKey="letterhead"
                label={t('ترويسة جاهزة (اختياري)')}
                hint={t('عند رفعها، تُستخدم بدلًا من الترويسة المُعدّة من البيانات. يُفضّل عرض A4')}
                setting={byKey.get('letterhead')}
                version={dataUpdatedAt}
                canEdit={canEdit}
              />
            </div>
          </FormSectionCard>

          {SECTIONS.map((section) => (
            <FormSectionCard key={section.title} icon={section.icon} title={t(section.title)}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {section.fields.map((field) => (
                  <div key={field.key} className={field.wide ? 'space-y-2 md:col-span-2' : 'space-y-2'}>
                    <Label htmlFor={`company-${field.key}`}>
                      {t(field.label)} {field.required ? <span className="text-red-500">*</span> : null}
                    </Label>
                    <input
                      id={`company-${field.key}`}
                      className="input w-full"
                      dir={field.dir}
                      inputMode={field.inputMode === 'url' ? 'url' : field.inputMode}
                      maxLength={field.maxLength}
                      value={valueOf(field.key)}
                      readOnly={!canEdit}
                      disabled={isPending}
                      onChange={(event) => setDrafts((current) => ({ ...current, [field.key]: event.target.value }))}
                    />
                    {errors[field.key] ? (
                      <p className="text-xs text-red-500">{errors[field.key]}</p>
                    ) : field.hint ? (
                      <p className="text-xs text-slate-500">{t(field.hint)}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </FormSectionCard>
          ))}

          {canEdit ? (
            <div className="flex justify-end">
              <Button type="button" onClick={handleSave} disabled={isPending || changed.length === 0} className="min-w-[150px]">
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {t('حفظ البيانات')}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

/** Logo or letterhead: preview, upload, remove. Saved at once (no save button). */
function ImageSetting({ fileKey, label, hint, setting, version, canEdit }: {
  fileKey: string
  label: string
  hint: string
  setting: AppSetting | undefined
  version: number
  canEdit: boolean
}) {
  const exists = setting?.value === true
  const { url, isLoading } = useSettingFilePreview('company', fileKey, exists, version)
  const { mutate, isPending } = useSettingFile('company', fileKey)
  const input = useRef<HTMLInputElement>(null)

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex h-32 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50">
        {isLoading || isPending ? (
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        ) : url ? (
          <img src={url} alt={label} className="max-h-28 max-w-full object-contain" />
        ) : (
          <span className="text-xs text-slate-400">{t('لا توجد صورة')}</span>
        )}
      </div>
      <p className="text-xs text-slate-500">{hint}</p>
      {canEdit ? (
        <div className="flex gap-2">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            aria-label={label}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) mutate(file)
              event.target.value = ''
            }}
          />
          <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => input.current?.click()}>
            <ImagePlus className="ms-1 h-4 w-4" />
            {exists ? t('تغيير') : t('رفع صورة')}
          </Button>
          {exists ? (
            <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => mutate(null)} className="text-red-600 hover:text-red-700">
              <Trash2 className="ms-1 h-4 w-4" />
              {t('حذف')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
