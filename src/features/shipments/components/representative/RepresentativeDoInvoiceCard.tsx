import { useRef } from 'react'
import { Loader2, Paperclip } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRepresentativeDoInvoice } from '../../hooks/useRepresentativeDoInvoice'
import type { Shipment } from '../../types/shipment.type'
import type { RepresentativeStepState } from '../../utils/representativeQueue'
import { RepresentativeStepHeader } from './RepresentativeStepHeader'
import { t } from '@/i18n/t'

interface RepresentativeDoInvoiceCardProps {
  shipment: Shipment
  canAttach: boolean
  stepState: RepresentativeStepState
}

export function RepresentativeDoInvoiceCard({
  shipment,
  canAttach,
  stepState,
}: RepresentativeDoInvoiceCardProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const invoice = useRepresentativeDoInvoice(shipment)

  return (
    <section id="do-invoice" className="card space-y-3 p-4">
      <RepresentativeStepHeader
        step={1}
        title={t('فاتورة إذن التسليم')}
        state={stepState}
        description={t('أرفق الفاتورة أولاً حتى تتمكن من ربط إذن التسليم. حالة السداد يغيّرها مسؤول المتابعة بعد ظهور الفاتورة عنده.')}
      />

      {!invoice.hasInvoice && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          
          {t('الفاتورة مطلوبة قبل ربط إذن التسليم.')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            invoice.paid ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {invoice.paid ? t('مسدد') : t('غير مسدد')}
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            invoice.hasInvoice ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
          }`}
        >
          {invoice.hasInvoice ? t('تم إرفاق الفاتورة') : t('لم تُرفق بعد')}
        </span>
      </div>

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

      <div className="flex flex-wrap gap-1.5">
        {canAttach && (
          <Button
            type="button"
            className="btn-primary btn-sm"
            disabled={invoice.attaching}
            onClick={() => fileRef.current?.click()}
          >
            {invoice.attaching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Paperclip className="h-4 w-4" />
            )}
            {invoice.hasInvoice ? t('استبدال فاتورة إذن التسليم') : t('إرفاق فاتورة إذن التسليم')}
          </Button>
        )}
        {invoice.hasInvoice && (
          <Button type="button" variant="outline" className="btn-sm" onClick={invoice.viewInvoice}>
            
            {t('عرض الفاتورة')}
          </Button>
        )}
      </div>

      {invoice.actionError && <p className="text-sm text-red-600">{invoice.actionError}</p>}
    </section>
  )
}
