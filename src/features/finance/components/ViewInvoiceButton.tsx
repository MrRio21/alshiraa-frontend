import { useState } from 'react'
import { FileText, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { paymentRequestService } from '../api/paymentRequestService'
import {
  authorizedDownloadError,
  openBlobInNewTab,
} from '../utils/authorizedDownload'
import { hasInvoiceFile } from '../utils/paymentRequestDisplay'
import { SHIPMENT_CHARGES_SHOW_PERMISSION } from '../hooks/usePaymentRequests'
import type { PaymentRequest } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

interface ViewInvoiceButtonProps {
  request: PaymentRequest
  className?: string
  compact?: boolean
}

export function ViewInvoiceButton({ request, className, compact }: ViewInvoiceButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const available = hasInvoiceFile(request)

  if (compact && !available) return null

  return (
    <Can permission={SHIPMENT_CHARGES_SHOW_PERMISSION}>
      <div className="inline-flex flex-col items-start gap-1">
        <Button
          type="button"
          variant="outline"
          className={className ?? 'btn-sm'}
          disabled={!available || loading}
          onClick={async () => {
            if (!available) return
            setLoading(true)
            setError(null)
            try {
              const blob = await paymentRequestService.downloadInvoice(request)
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
        {!available && (
          <span className="text-xs text-amber-700">{t('لا توجد فاتورة مرفقة')}</span>
        )}
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    </Can>
  )
}
