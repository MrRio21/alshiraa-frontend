import { useRef } from 'react'
import { Loader2, Paperclip } from 'lucide-react'
import { useRepresentativeDoInvoice } from '../../hooks/useRepresentativeDoInvoice'
import type { Shipment } from '../../types/shipment.type'
import { t } from '@/i18n/t'

interface DeliveryOrderInvoiceCellProps {
  shipment: Shipment
  canAttach: boolean
}

export function DeliveryOrderInvoiceCell({ shipment, canAttach }: DeliveryOrderInvoiceCellProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const invoice = useRepresentativeDoInvoice(shipment)

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
          invoice.paid ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
        }`}
      >
        {invoice.paid ? t('مسدد') : t('غير مسدد')}
      </span>
      {canAttach && invoice.canAttachMore && (
        <>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            accept="application/pdf,image/*"
            onChange={(e) => {
              invoice.attachInvoice(e.target.files?.[0])
              e.currentTarget.value = ''
            }}
          />
          <button
            type="button"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-navy-700 hover:underline"
            disabled={invoice.attaching}
            onClick={() => fileRef.current?.click()}
          >
            {invoice.attaching ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Paperclip className="h-3 w-3" />
            )}
            {invoice.hasInvoice ? t('استبدال الفاتورة') : t('إرفاق فاتورة')}
          </button>
        </>
      )}
    </div>
  )
}
