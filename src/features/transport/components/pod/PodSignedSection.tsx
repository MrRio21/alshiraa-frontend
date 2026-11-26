import { useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import {
  useDeletePodSigned,
  useDownloadPodSigned,
  useUploadPodSigned,
} from '../../hooks/useTransportPod'
import type { TransportPod } from '../../types/transportPod.type'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { hasSignedPod, isPodLocked } from '../../utils/transportPod.helpers'
import { validatePodSignedFile } from '../../utils/podFileValidation'
import { t } from '@/i18n/t'

interface PodSignedSectionProps {
  pod: TransportPod
  tripId: number
  orderId: number
  shipmentContainerId?: number | null
  /** Finalized summary: view only when file exists */
  viewOnlyWhenPresent?: boolean
}

/** Signed-copy strip. Required: delivery cannot be confirmed without it. */
export function PodSignedSection({
  pod,
  tripId,
  orderId,
  shipmentContainerId,
  viewOnlyWhenPresent = false,
}: PodSignedSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const { mutate: upload, isPending: isUploading } = useUploadPodSigned()
  const { mutate: remove, isPending: isDeleting } = useDeletePodSigned()
  const { mutate: download, isPending: isDownloading } = useDownloadPodSigned()
  const locked = isPodLocked(pod)
  const signed = hasSignedPod(pod)
  const containerId = shipmentContainerId ?? pod.shipment_container_id ?? undefined
  const scope = {
    tripId,
    orderId,
    podId: pod.id,
    shipmentContainerId: containerId,
  }

  const pickFile = () => {
    setLocalError(null)
    inputRef.current?.click()
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    const result = validatePodSignedFile(file)
    if (!result.valid) {
      setLocalError(result.message ?? t('ملف غير صالح'))
      return
    }
    upload({ ...scope, file })
  }

  if (viewOnlyWhenPresent && !signed) {
    return null
  }

  return (
    <div className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{t('النسخة الموقعة من المستلم')}</h3>
        {signed ? (
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200">
            {t('مرفوعة')}
          </span>
        ) : (
          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">
            {t('مطلوب')}
          </span>
        )}
      </div>
      {!signed && !viewOnlyWhenPresent ? (
        <p className="mt-1 text-xs text-slate-500">
          {t('اطبع نموذج POD ليوقّعه المستلم، ثم ارفع صورة أو ملف PDF منه. لا يمكن تأكيد التسليم بدونها.')}
        </p>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          onFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      {signed && pod.signed_pod ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p
              className="truncate text-sm font-medium text-slate-800"
              dir="ltr"
              title={pod.signed_pod.original_filename ?? undefined}
            >
              {pod.signed_pod.original_filename || t('نسخة موقعة')}
            </p>
            {pod.signed_pod.uploaded_at ? (
              <p className="text-[11px] text-slate-500">
                
                {t('تم الرفع:')} {formatTransportDateTime(pod.signed_pod.uploaded_at)}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isDownloading}
                onClick={() => download(scope)}
              >
                {isDownloading ? <Loader2 className="ms-2 h-3.5 w-3.5 animate-spin" /> : null}
                
                {t('عرض / تنزيل')}
              </Button>
            </Can>
            {!viewOnlyWhenPresent && (
              <Can permission={TRANSPORT_POD_PERMISSIONS.update}>
                {!locked && (
                  <>
                    <button
                      type="button"
                      className="px-2 text-xs font-medium text-slate-500 hover:text-navy-700 disabled:opacity-50"
                      disabled={isUploading}
                      onClick={pickFile}
                    >
                      
                      {t('استبدال')}
                    </button>
                    <button
                      type="button"
                      className="px-2 text-xs font-medium text-slate-500 hover:text-red-700 disabled:opacity-50"
                      disabled={isDeleting}
                      onClick={() => remove(scope)}
                    >
                      
                      {t('حذف')}
                    </button>
                  </>
                )}
              </Can>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500">{t('لم يتم رفع نسخة موقعة')}</p>
          <Can permission={TRANSPORT_POD_PERMISSIONS.update}>
            {!locked && (
              <Button type="button" size="sm" disabled={isUploading} onClick={pickFile}>
                {isUploading ? <Loader2 className="ms-2 h-3.5 w-3.5 animate-spin" /> : null}
                {t('رفع النسخة الموقعة')}
              </Button>
            )}
          </Can>
        </div>
      )}

      {localError && <p className="mt-1.5 text-xs text-red-600">{localError}</p>}
    </div>
  )
}
