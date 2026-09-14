import type { Shipment } from '../../types/shipment.type'
import {
  resolveShippingBlDocuments,
  shippingBlCanOpen,
  shippingBlFileName,
} from '../../utils/shippingBlDocuments'
import { RepresentativeDocumentRow } from './RepresentativeDocumentRow'
import { t } from '@/i18n/t'

interface RepresentativeShippingBlCardProps {
  shipment: Shipment
}

export function RepresentativeShippingBlCard({ shipment }: RepresentativeShippingBlCardProps) {
  const documents = resolveShippingBlDocuments(shipment)

  return (
    <section className="card space-y-1.5 border-slate-200 bg-slate-50/80 p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <h2 className="text-sm font-semibold text-slate-800">{t('بوليصة الشحن')}</h2>
        <span className="inline-flex rounded-full bg-slate-200/80 px-2 py-0 text-[10px] font-medium text-slate-700">
          {t('من الاستقبال')}
        </span>
      </div>
      <p className="text-[11px] text-slate-500">
        {t('ملف البوليصة المرفق من الإدخال — للعرض فقط، وليست من مرفقات المندوب.')}
      </p>

      {documents.length === 0 ? (
        <p className="text-xs text-slate-500">{t('لا يوجد ملف بوليصة شحن مرفق لهذه الشحنة.')}</p>
      ) : (
        <ul className="space-y-1">
          {documents.map((doc, index) => {
            const name = shippingBlFileName(doc, index)
            if (!shippingBlCanOpen(doc)) {
              return (
                <li key={doc.id} className="truncate px-2 py-1 text-xs text-slate-500">
                  {name}
                </li>
              )
            }
            return (
              <RepresentativeDocumentRow
                key={doc.id}
                shipmentId={shipment.id}
                documentId={doc.id}
                name={name}
                source="incoming"
              />
            )
          })}
        </ul>
      )}
    </section>
  )
}
