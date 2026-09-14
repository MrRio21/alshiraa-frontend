import { useState, type ReactNode } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { authorizedDownloadError } from '@/features/finance/utils/authorizedDownload'
import { openShipmentDocumentFile } from '../../utils/openShipmentDocument'
import { t } from '@/i18n/t'

interface OpenShipmentDocumentButtonProps {
  shipmentId: number
  documentId: number
  filename?: string | null
  mode?: 'view' | 'download'
  className?: string
  title?: string
  children?: ReactNode
}

export function OpenShipmentDocumentButton({
  shipmentId,
  documentId,
  filename,
  mode = 'view',
  className,
  title,
  children,
}: OpenShipmentDocumentButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        className={className ?? 'shrink-0 text-navy-700 hover:underline'}
        disabled={loading}
        title={title ?? (mode === 'download' ? t('تنزيل') : t('عرض'))}
        onClick={async () => {
          setLoading(true)
          setError(null)
          try {
            await openShipmentDocumentFile({
              shipmentId,
              documentId,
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
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (children ?? <Download className="h-4 w-4" />)}
      </button>
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </span>
  )
}
