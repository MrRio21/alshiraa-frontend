import { useState } from 'react'
import { Download, Eye, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { openShipmentDocumentFile } from '@/features/shipments/utils/openShipmentDocument'
import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import { t } from '@/i18n/t'

interface ShipmentDocumentActionsProps {
  shipmentId: number
  document: ShipmentDocument
  tone?: 'light' | 'plain'
}

/** View / download buttons for one shipment file (needs documents.show). */
export function ShipmentDocumentActions({ shipmentId, document, tone = 'plain' }: ShipmentDocumentActionsProps) {
  const canOpen = useAuthStore((state) => state.hasPermission('documents.show'))
  const [busy, setBusy] = useState(false)

  if (!canOpen) return null

  const open = async (mode: 'view' | 'download') => {
    setBusy(true)
    try {
      await openShipmentDocumentFile({
        shipmentId,
        documentId: document.id,
        filename: document.original_name,
        mode,
      })
    } catch (error) {
      toast.error(getErrorMessage(error, t('تعذر فتح الملف')))
    } finally {
      setBusy(false)
    }
  }

  const buttonClass = cn(
    'rounded-md p-1 transition-colors',
    tone === 'light' ? 'text-navy-600 hover:bg-white' : 'text-slate-500 hover:bg-slate-100 hover:text-navy-700'
  )

  return (
    <span className="flex shrink-0 items-center gap-0.5">
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
      ) : (
        <>
          <button
            type="button"
            onClick={() => void open('view')}
            className={buttonClass}
            title={t('عرض')}
            aria-label={t('عرض')}
            data-testid={`document-view-${document.id}`}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void open('download')}
            className={buttonClass}
            title={t('تحميل')}
            aria-label={t('تحميل')}
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </span>
  )
}
