import { FileText, Paperclip } from 'lucide-react'
import { OpenShipmentDocumentButton } from '../shared/OpenShipmentDocumentButton'
import { t } from '@/i18n/t'

interface RepresentativeDocumentRowProps {
  shipmentId: number
  documentId: number
  name: string
  source: 'incoming' | 'attached'
}

export function RepresentativeDocumentRow({
  shipmentId,
  documentId,
  name,
  source,
}: RepresentativeDocumentRowProps) {
  const incoming = source === 'incoming'

  return (
    <li
      className={`flex min-w-0 items-center gap-2 rounded px-2 py-1 ${
        incoming ? 'bg-white/70' : 'bg-amber-50/80'
      }`}
    >
      {incoming ? (
        <FileText className="h-3.5 w-3.5 shrink-0 text-navy-700" />
      ) : (
        <Paperclip className="h-3.5 w-3.5 shrink-0 text-amber-800" />
      )}
      <span className="min-w-0 flex-1 truncate text-xs text-slate-800" title={name}>
        {name}
      </span>
      <OpenShipmentDocumentButton
        shipmentId={shipmentId}
        documentId={documentId}
        filename={name}
        className="text-[11px] font-medium text-navy-700 hover:underline disabled:opacity-50"
      >
        {t('عرض')}
      </OpenShipmentDocumentButton>
      {incoming ? (
        <OpenShipmentDocumentButton
          shipmentId={shipmentId}
          documentId={documentId}
          filename={name}
          mode="download"
          className="text-[11px] font-medium text-slate-600 hover:underline disabled:opacity-50"
        >
          {t('تنزيل')}
        </OpenShipmentDocumentButton>
      ) : null}
    </li>
  )
}
