import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ImagePlus, Loader2, Trash2, Building2 } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import {
  useCompanyLogoPreview,
  useCompanySettings,
  useUpdateCompanySettings,
} from '../hooks/useCompanySettings'
import type { CompanySettings } from '../types/companySettings.type'
import { COMPANY_LOGO_ACCEPT, validateCompanyLogoFile } from '../utils/companyLogo'
import { t } from '@/i18n/t'

const UPDATE_PERMISSION = 'company-settings.update'

export function CompanySettingsPage() {
  const canUpdate = useAuthStore((state) => state.hasPermission(UPDATE_PERMISSION))
  const { data, dataUpdatedAt, isLoading, isError, refetch } = useCompanySettings()
  const { mutate: saveSettings, isPending } = useUpdateCompanySettings()
  const {
    previewUrl: savedLogoPreviewUrl,
    isLoading: isSavedLogoLoading,
    isError: isSavedLogoError,
  } = useCompanyLogoPreview(data)

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 animate-slide-up">
        <h1 className="text-xl font-bold text-slate-800">{t('بيانات الشركة')}</h1>
        <div className="card p-6">
          <p className="text-sm text-slate-500">{t('تعذر تحميل بيانات الشركة.')}</p>
          <Button type="button" variant="outline" className="mt-3" onClick={() => refetch()}>
            
            {t('إعادة المحاولة')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <CompanySettingsForm
      key={dataUpdatedAt}
      data={data}
      canUpdate={canUpdate}
      isPending={isPending}
      savedLogoPreviewUrl={savedLogoPreviewUrl}
      isSavedLogoLoading={isSavedLogoLoading}
      isSavedLogoError={isSavedLogoError}
      onSave={saveSettings}
    />
  )
}

interface CompanySettingsFormProps {
  data: CompanySettings
  canUpdate: boolean
  isPending: boolean
  savedLogoPreviewUrl: string | null
  isSavedLogoLoading: boolean
  isSavedLogoError: boolean
  onSave: ReturnType<typeof useUpdateCompanySettings>['mutate']
}

function CompanySettingsForm({
  data,
  canUpdate,
  isPending,
  savedLogoPreviewUrl,
  isSavedLogoLoading,
  isSavedLogoError,
  onSave,
}: CompanySettingsFormProps) {
  const [companyName, setCompanyName] = useState(data.company_name ?? '')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [removeLogo, setRemoveLogo] = useState(false)
  const [logoError, setLogoError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const localPreviewUrlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (localPreviewUrlRef.current) URL.revokeObjectURL(localPreviewUrlRef.current)
    }
  }, [])

  const replaceLocalPreview = (file: File | null) => {
    if (localPreviewUrlRef.current) {
      URL.revokeObjectURL(localPreviewUrlRef.current)
      localPreviewUrlRef.current = null
    }
    if (file) {
      localPreviewUrlRef.current = URL.createObjectURL(file)
    }
    setLocalPreviewUrl(localPreviewUrlRef.current)
  }

  const hasPersistedLogo = Boolean(data.has_logo) && !removeLogo
  const previewUrl = localPreviewUrl ?? (removeLogo ? null : savedLogoPreviewUrl)

  const openFilePicker = () => {
    setLogoError(null)
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    if (!file) return
    const validation = validateCompanyLogoFile(file)
    if (validation) {
      setLogoError(validation)
      return
    }
    setLogoError(null)
    setRemoveLogo(false)
    setLogoFile(file)
    replaceLocalPreview(file)
  }

  const handleRemoveLogo = () => {
    setLogoError(null)
    setLogoFile(null)
    replaceLocalPreview(null)
    if (data.has_logo) {
      setRemoveLogo(true)
    }
  }

  const handleSave = () => {
    setNameError(null)
    setLogoError(null)
    onSave(
      {
        company_name: companyName.trim(),
        ...(logoFile ? { logo: logoFile } : {}),
        ...(removeLogo && !logoFile ? { remove_logo: true } : {}),
      },
      {
        onError: (error) => {
          const fieldErrors = getValidationErrors(error)
          if (fieldErrors?.company_name?.[0]) setNameError(fieldErrors.company_name[0])
          if (fieldErrors?.logo?.[0]) setLogoError(fieldErrors.logo[0])
        },
      }
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-slide-up">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('بيانات الشركة')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          
          {t('البيانات المستخدمة في المستندات الرسمية مثل إثبات التسليم')}
        </p>
      </div>

      <section className="card space-y-3 p-5">
        <div className="flex items-center gap-2 text-navy-700">
          <Building2 className="h-4 w-4" />
          <h2 className="text-sm font-semibold">{t('معلومات الشركة')}</h2>
        </div>
        <div className="space-y-2">
          <Label htmlFor="company_name">{t('اسم الشركة')}</Label>
          {canUpdate ? (
            <Input
              id="company_name"
              value={companyName}
              onChange={(e) => {
                setCompanyName(e.target.value)
                if (nameError) setNameError(null)
              }}
              disabled={isPending}
            />
          ) : (
            <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              {companyName || '—'}
            </p>
          )}
          {nameError && <p className="text-sm text-red-500">{nameError}</p>}
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-semibold text-slate-800">{t('شعار الشركة')}</h2>
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex h-24 w-40 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={t('شعار الشركة')}
                className="max-h-full max-w-full object-contain"
              />
            ) : isSavedLogoLoading && hasPersistedLogo ? (
              <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
            ) : (
              <div className="px-3 text-center">
                <ImagePlus className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-1 text-[11px] text-slate-400">
                  {hasPersistedLogo && isSavedLogoError ? t('يوجد شعار محفوظ') : t('لا يوجد شعار')}
                </p>
              </div>
            )}
          </div>

          {canUpdate && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                ref={fileInputRef}
                type="file"
                accept={COMPANY_LOGO_ACCEPT}
                className="sr-only"
                disabled={isPending}
                onChange={handleFileChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={openFilePicker}
              >
                <ImagePlus className="h-4 w-4" />
                {hasPersistedLogo || logoFile ? t('تغيير الشعار') : t('رفع شعار')}
              </Button>
              {(hasPersistedLogo || logoFile) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  className="text-red-600 hover:text-red-700"
                  onClick={handleRemoveLogo}
                >
                  <Trash2 className="h-4 w-4" />
                  
                  {t('إزالة الشعار')}
                </Button>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-slate-400">{t('PNG / JPG / JPEG / WEBP — حد أقصى 2 ميغابايت')}</p>
        {logoError && <p className="text-sm text-red-500">{logoError}</p>}
      </section>

      {canUpdate && (
        <div className="flex justify-end">
          <Button type="button" disabled={isPending} className="min-w-[140px]" onClick={handleSave}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            
            {t('حفظ التغييرات')}
          </Button>
        </div>
      )}
    </div>
  )
}
