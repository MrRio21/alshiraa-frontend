import { useRef } from 'react'
import { Loader2, Paperclip } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRepresentativeDoInvoice } from '../../hooks/useRepresentativeDoInvoice'
import type { Shipment } from '../../types/shipment.type'

interface RepresentativeDoInvoiceCardProps {
  shipment: Shipment
  canAttach: boolean
}

export function RepresentativeDoInvoiceCard({ shipment, canAttach }: RepresentativeDoInvoiceCardProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const invoice = useRepresentativeDoInvoice(shipment)

  return (
    <section id="do-invoice" className="card space-y-3 p-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-800">فاتورة إذن التسليم</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          الإرفاق اختياري. حالة السداد يغيّرها مسؤول المتابعة بعد ظهور الفاتورة عنده.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            invoice.paid ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {invoice.paid ? 'مسدد' : 'غير مسدد'}
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            invoice.hasInvoice ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'
          }`}
        >
          {invoice.hasInvoice ? 'تم إرفاق الفاتورة' : 'لم تُرفق — اختياري'}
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
            إرفاق فاتورة إذن التسليم
          </Button>
        )}
        {invoice.hasInvoice && (
          <Button type="button" variant="outline" className="btn-sm" onClick={invoice.viewInvoice}>
            عرض الفاتورة
          </Button>
        )}
      </div>

      {invoice.actionError && <p className="text-sm text-red-600">{invoice.actionError}</p>}
    </section>
  )
}
