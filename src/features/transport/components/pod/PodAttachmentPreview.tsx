import { FileImage, ImageOff } from 'lucide-react'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import type { TransportPodAttachment } from '../../types/transportPod.type'

interface PodAttachmentPreviewProps {
  attachment: TransportPodAttachment
  label: string
  compact?: boolean
}

export function PodAttachmentPreview({ attachment, label, compact = false }: PodAttachmentPreviewProps) {
  const hasUrl = Boolean(attachment.url)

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
              src={attachment.url!}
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
          <p className="text-slate-500 break-all" dir="ltr">
            {attachment.document_type || '—'}
          </p>
          {attachment.created_at && (
            <p className="text-xs text-slate-400">
              {formatTransportDateTime(attachment.created_at)}
            </p>
          )}
          {!hasUrl && (
            <p className="text-xs text-amber-700">المعاينة غير متاحة — يعرض النظام البيانات الوصفية فقط.</p>
          )}
        </div>

        {hasUrl && (
          <a
            href={attachment.url!}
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
