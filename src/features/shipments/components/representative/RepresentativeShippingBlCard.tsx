import { Download, ExternalLink, FileText } from 'lucide-react'
import type { Shipment } from '../../types/shipment.type'
import {
  resolveShippingBlDocuments,
  shippingBlFileName,
  shippingBlFileUrl,
} from '../../utils/shippingBlDocuments'

interface RepresentativeShippingBlCardProps {
  shipment: Shipment
}

export function RepresentativeShippingBlCard({ shipment }: RepresentativeShippingBlCardProps) {
  const documents = resolveShippingBlDocuments(shipment)

  return (
    <section className="card space-y-3 border-navy-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">بوليصة الشحن</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
            Shipping B/L
          </p>
        </div>
      </div>

      {documents.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          لا يوجد ملف بوليصة شحن مرفق لهذه الشحنة.
        </p>
      ) : (
        <ul className="space-y-2">
          {documents.map((doc, index) => {
            const url = shippingBlFileUrl(doc)
            const name = shippingBlFileName(doc, index)
            return (
              <li
                key={doc.id}
                className="flex min-w-0 flex-col gap-2 rounded-lg border border-navy-100 bg-navy-50/40 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="min-w-0 break-words text-sm font-medium text-slate-800">{name}</p>
                {url ? (
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-navy-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      عرض
                    </a>
                    <a
                      href={url}
                      download
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-navy-200 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-800 hover:bg-navy-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">الملف غير متاح للعرض</p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
