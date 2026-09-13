import { FileImage, ImageOff } from 'lucide-react'
import type { TransportPodEvidenceFile } from '../../types/transportPod.type'
import { t } from '@/i18n/t'

interface PodAttachmentPreviewProps {
  evidence: TransportPodEvidenceFile
  label: string
  compact?: boolean
}

export function PodAttachmentPreview({
  evidence,
  label,
  compact = false,
}: PodAttachmentPreviewProps) {
  const hasUrl = Boolean(evidence.url)

  return (
    <div className={`rounded-md border border-slate-200 bg-white ${compact ? 'p-2' : 'p-3'}`}>
      <div className="flex items-start gap-3">
        <div
          className={`shrink-0 overflow-hidden rounded border border-slate-100 bg-slate-50 flex items-center justify-center ${
            compact ? 'h-16 w-16' : 'h-24 w-24'
          }`}
        >
          {hasUrl ? (
            <img
              src={evidence.url!}
              alt={label}
              className="h-full w-full object-cover"
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
          ) : (
            <ImageOff className="h-6 w-6 text-slate-400" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1 text-sm">
          <p className="font-medium text-slate-800">{label}</p>
          {hasUrl ? (
            <p className="text-xs text-slate-500">{t('مرفق محفوظ')}</p>
          ) : (
            <p className="text-xs text-amber-700">{t('المعاينة غير متاحة.')}</p>
          )}
        </div>

        {hasUrl && (
          <a
            href={evidence.url!}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-navy-700 hover:text-navy-900"
            aria-label={`فتح ${label}`}
          >
            <FileImage className="h-4 w-4" />
          </a>
        )}
      </div>
    </div>
  )
}
