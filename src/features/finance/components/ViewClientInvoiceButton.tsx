import { useState } from 'react'
import { FileText, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import type { ClientInvoice } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

interface Props {
  invoice: ClientInvoice
  className?: string
}

export function ViewClientInvoiceButton({ invoice, className }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <Can permission={CLIENT_INVOICE_PERMISSIONS.print}>
      <div className="inline-flex flex-col items-start gap-1">
        <Button
          type="button"
          variant="outline"
          className={className ?? 'btn-sm'}
          disabled={loading}
          onClick={async () => {
            setLoading(true)
            setError(null)
            try {
              const blob = await clientInvoiceService.print(invoice.id)
              openBlobInNewTab(blob)
            } catch (err) {
              setError(authorizedDownloadError(err, t('تعذر عرض الفاتورة')))
            } finally {
              setLoading(false)
            }
          }}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
          
          {t('عرض الفاتورة')}
        </Button>
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    </Can>
  )
}
