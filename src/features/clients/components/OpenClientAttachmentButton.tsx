import { useState, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { authorizedDownloadError } from '@/features/finance/utils/authorizedDownload'
import { openClientAttachmentFile } from '../utils/clientAttachments'
import { t } from '@/i18n/t'

interface OpenClientAttachmentButtonProps {
  clientId: number
  shipmentId?: number
  attachmentId: number
  filename?: string | null
  mode?: 'view' | 'download'
  className?: string
  children?: ReactNode
}

export function OpenClientAttachmentButton({
  clientId,
  shipmentId,
  attachmentId,
  filename,
  mode = 'view',
  className,
  children,
}: OpenClientAttachmentButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <button
        type="button"
        className={
          className ??
          'text-[11px] font-medium text-navy-700 hover:underline disabled:opacity-50'
        }
        disabled={loading}
        title={mode === 'download' ? t('تنزيل') : t('عرض')}
        onClick={async () => {
          setLoading(true)
          setError(null)
          try {
            await openClientAttachmentFile({
              clientId,
              shipmentId,
              attachmentId,
              filename,
              mode,
            })
          } catch (err) {
            setError(authorizedDownloadError(err, t('تعذر فتح الملف')))
          } finally {
            setLoading(false)
          }
        }}
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : (children ?? (mode === 'download' ? t('تنزيل') : t('عرض')))}
      </button>
      {error ? <span className="text-[10px] text-red-600">{error}</span> : null}
    </span>
  )
}
