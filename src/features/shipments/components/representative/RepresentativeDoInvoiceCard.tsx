import { useRef } from 'react'
import { Loader2, Paperclip } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRepresentativeDoInvoice } from '../../hooks/useRepresentativeDoInvoice'
import type { Shipment } from '../../types/shipment.type'
import type { RepresentativeStepState } from '../../utils/representativeQueue'
import { RepresentativeDocumentRow } from './RepresentativeDocumentRow'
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
    <section id="do-invoice" className="card space-y-2 p-3">
      <RepresentativeStepHeader
        step={1}
        title={t('فاتورة إذن التسليم')}
        state={stepState}
        description={t('أرفق الفاتورة هنا. حالة السداد يغيّرها مسؤول المتابعة بعد ظهورها عنده.')}
      />

      {invoice.invoiceDocuments.length > 0 ? (
        <div className="space-y-1 rounded-md border border-amber-200/80 bg-amber-50/40 p-2">
          <p className="text-[10px] font-medium text-amber-900">{t('مرفقات المندوب')}</p>
          <ul className="space-y-1">
            {invoice.invoiceDocuments.map((doc) => (
              <RepresentativeDocumentRow
                key={doc.id}
                shipmentId={shipment.id}
                documentId={doc.id}
                name={doc.original_name?.trim() || t('فاتورة إذن التسليم')}
                source="attached"
              />
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          {t('أرفق فاتورة إذن التسليم قبل ربط الإذن. يمكن إرفاق فاتورة واحدة أو اثنتين فقط.')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0 text-[11px] font-medium ${
            invoice.paid ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {invoice.paid ? t('مسدد') : t('غير مسدد')}
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2 py-0 text-[11px] font-medium ${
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
        {canAttach && invoice.canAttachMore ? (
          <Button
            type="button"
            className="btn-primary btn-sm h-8"
            disabled={invoice.attaching}
            onClick={() => fileRef.current?.click()}
          >
            {invoice.attaching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Paperclip className="h-3.5 w-3.5" />
            )}
            {invoice.hasInvoice ? t('إرفاق فاتورة أخرى') : t('إرفاق فاتورة إذن التسليم')}
          </Button>
        ) : canAttach ? (
          <p className="text-xs text-slate-500">{t('تم إرفاق الحد الأقصى: فاتورتان.')}</p>
        ) : null}
        {invoice.hasInvoice && invoice.invoiceDocuments.length === 0 && (
          <Button type="button" variant="outline" className="btn-sm h-8" onClick={invoice.viewInvoice}>
            {t('عرض الفاتورة')}
          </Button>
        )}
      </div>

      {invoice.actionError && <p className="text-xs text-red-600">{invoice.actionError}</p>}
    </section>
  )
}
