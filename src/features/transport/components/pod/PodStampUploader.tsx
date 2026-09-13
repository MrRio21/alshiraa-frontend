import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Can } from '@/components/shared/Can'
import { POD_FILE_LIMITS_LABEL, TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDeletePodStamp, useUploadPodStamp } from '../../hooks/useTransportPod'
import { validatePodImageFile } from '../../utils/podFileValidation'
import type { TransportPodEvidenceFile } from '../../types/transportPod.type'
import { PodAttachmentPreview } from './PodAttachmentPreview'
import { t } from '@/i18n/t'

interface PodStampUploaderProps {
  tripId: number
  orderId?: number
  shipmentContainerId?: number | null
  stamp: TransportPodEvidenceFile | null | undefined
  disabled?: boolean
}

export function PodStampUploader({
  tripId,
  orderId,
  shipmentContainerId,
  stamp,
  disabled = false,
}: PodStampUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const { mutate: upload, isPending: isUploading } = useUploadPodStamp()
  const { mutate: remove, isPending: isRemoving } = useDeletePodStamp()
  const isBusy = isUploading || isRemoving

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const validation = validatePodImageFile(file)
    if (!validation.valid) {
      setLocalError(validation.message ?? t('ملف غير صالح'))
      return
    }

    setLocalError(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const nextPreview = URL.createObjectURL(file)
    setPreviewUrl(nextPreview)

    upload(
      { tripId, orderId, shipmentContainerId, file },
      {
        onSettled: () => {
          URL.revokeObjectURL(nextPreview)
          setPreviewUrl(null)
        },
      }
    )
  }

  const handleRemove = () => {
    if (!window.confirm(t('هل تريد حذف ختم المستلم؟'))) return
    remove({ tripId, orderId, shipmentContainerId })
  }

  const pendingPreview = useMemo(() => previewUrl, [previewUrl])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Label>{t('ختم المستلم')}</Label>
        <span className="text-xs text-slate-500">{POD_FILE_LIMITS_LABEL}</span>
      </div>

      {stamp?.url ? (
        <PodAttachmentPreview evidence={stamp} label={t('ختم المستلم')} />
      ) : pendingPreview ? (
        <div className="rounded-md border border-dashed border-slate-300 p-3">
          <img src={pendingPreview} alt={t('معاينة الختم')} className="max-h-32 rounded" />
        </div>
      ) : (
        <p className="text-sm text-slate-500">{t('لم يتم رفع ختم بعد.')}</p>
      )}

      <Can permission={TRANSPORT_POD_PERMISSIONS.update}>
        {!disabled && (
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
              disabled={isBusy || disabled}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy || disabled}
              onClick={() => inputRef.current?.click()}
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Upload className="h-4 w-4 ms-2" />
              )}
              {stamp?.url ? t('استبدال الختم') : t('رفع الختم')}
            </Button>

            {stamp?.url && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isBusy || disabled}
                onClick={handleRemove}
              >
                {isRemoving ? (
                  <Loader2 className="h-4 w-4 animate-spin ms-2" />
                ) : (
                  <Trash2 className="h-4 w-4 ms-2" />
                )}
                
                {t('حذف الختم')}
              </Button>
            )}
          </div>
        )}
      </Can>

      {localError && <p className="text-sm text-red-500">{localError}</p>}
    </div>
  )
}
