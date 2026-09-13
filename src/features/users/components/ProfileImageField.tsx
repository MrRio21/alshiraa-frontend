import { useEffect, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { PROFILE_IMAGE_ACCEPT, validateProfileImageFile } from '@/features/users/utils/profileImage'
import { t } from '@/i18n/t'

interface ProfileImageFieldProps {
  name?: string | null
  currentUrl?: string | null
  file: File | null
  removeCurrent: boolean
  onFileChange: (file: File | null) => void
  onRemoveCurrent: () => void
  error?: string
  disabled?: boolean
}

export function ProfileImageField({
  name,
  currentUrl,
  file,
  removeCurrent,
  onFileChange,
  onRemoveCurrent,
  error,
  disabled,
}: ProfileImageFieldProps) {
  const [localError, setLocalError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const displayUrl = previewUrl ?? (removeCurrent ? null : currentUrl ?? null)
  const canRemove = Boolean(file || (currentUrl && !removeCurrent))

  return (
    <div className="space-y-3">
      <Label>{t('صورة الملف الشخصي')}</Label>
      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar name={name} imageUrl={displayUrl} size="lg" />
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex">
            <input
              type="file"
              accept={PROFILE_IMAGE_ACCEPT}
              className="sr-only"
              disabled={disabled}
              onChange={(e) => {
                const next = e.target.files?.[0] ?? null
                e.target.value = ''
                if (!next) return
                const validation = validateProfileImageFile(next)
                if (validation) {
                  setLocalError(validation)
                  onFileChange(null)
                  return
                }
                setLocalError(null)
                onFileChange(next)
              }}
            />
            <span className="btn-ghost inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-sm">
              <ImagePlus className="h-4 w-4" />
              {currentUrl || file ? t('استبدال الصورة') : t('اختيار صورة')}
            </span>
          </label>
          {canRemove && (
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={() => {
                setLocalError(null)
                if (file) {
                  onFileChange(null)
                  return
                }
                onRemoveCurrent()
              }}
            >
              <Trash2 className="ms-1 h-4 w-4" />
              
              {t('إزالة الصورة')}
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-slate-400">{t('jpg / jpeg / png / webp — حد أقصى 2 ميغابايت. اختياري.')}</p>
      {(localError || error) && (
        <p className="text-sm text-red-500">{localError || error}</p>
      )}
    </div>
  )
}
