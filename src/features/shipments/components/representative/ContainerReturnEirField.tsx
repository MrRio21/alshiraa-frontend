import { useRef } from 'react'
import { ImagePlus, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useContainerReturnEir } from '../../hooks/useContainerReturnEir'
import { CONTAINER_RETURN_EIR_ACCEPT } from '../../utils/representativeQueue'
import { t } from '@/i18n/t'

interface ContainerReturnEirFieldProps {
  shipmentId: number
  canAttach: boolean
  compact?: boolean
  hideLabel?: boolean
}

export function ContainerReturnEirField({
  shipmentId,
  canAttach,
  compact = false,
  hideLabel = false,
}: ContainerReturnEirFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const eir = useContainerReturnEir(shipmentId, { preview: !compact })

  const pickFile = () => fileRef.current?.click()

  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      className="hidden"
      accept={CONTAINER_RETURN_EIR_ACCEPT}
      onChange={(event) => {
        void eir.attachImage(event.target.files?.[0])
        event.currentTarget.value = ''
      }}
    />
  )

  if (compact) {
    return (
      <div className="flex flex-col items-start gap-0.5">
        {fileInput}
        <span
          className={`inline-flex items-center rounded-full px-2 py-0 text-[11px] font-medium ${
            eir.hasImage ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {eir.hasImage ? t('مرفقة') : t('غير مرفقة')}
        </span>
        <div className="flex flex-wrap items-center gap-x-1.5">
          {canAttach && (
            <button
              type="button"
              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-navy-700 hover:underline"
              disabled={eir.attaching}
              onClick={pickFile}
            >
              {eir.attaching ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ImagePlus className="h-3 w-3" />
              )}
              {eir.hasImage ? t('استبدال') : t('إرفاق')}
            </button>
          )}
          {eir.hasImage && (
            <button
              type="button"
              className="text-[10px] font-medium text-navy-700 hover:underline"
              onClick={eir.viewImage}
            >
              {t('عرض')}
            </button>
          )}
        </div>
        {eir.actionError && <p className="text-[10px] text-red-600">{eir.actionError}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {!hideLabel && (
        <div>
          <Label>{t('صورة رجوع الحاوية (EIR)')}</Label>
          <p className="mt-0.5 text-xs text-slate-500">{t('أرفق صورة فقط — JPG أو PNG أو WEBP أو GIF.')}</p>
        </div>
      )}
      {hideLabel && (
        <p className="text-[11px] text-slate-500">{t('أرفق صورة فقط — JPG أو PNG أو WEBP أو GIF.')}</p>
      )}
      {fileInput}
      {eir.imageUrl ? (
        <button type="button" className="block" onClick={eir.viewImage}>
          <img
            src={eir.imageUrl}
            alt={t('صورة رجوع الحاوية')}
            className="max-h-20 rounded-md border border-slate-200 object-contain"
          />
        </button>
      ) : (
        <p className="text-sm text-slate-500">{t('لم تُرفق صورة بعد.')}</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {canAttach && (
          <Button
            type="button"
            className="btn-primary btn-sm"
            disabled={eir.attaching}
            onClick={pickFile}
          >
            {eir.attaching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            {eir.hasImage ? t('استبدال الصورة') : t('إرفاق صورة')}
          </Button>
        )}
        {eir.hasImage && (
          <Button type="button" variant="outline" className="btn-sm" onClick={eir.viewImage}>
            
            {t('عرض الصورة')}
          </Button>
        )}
      </div>
      {eir.actionError && <p className="text-sm text-red-600">{eir.actionError}</p>}
    </div>
  )
}
