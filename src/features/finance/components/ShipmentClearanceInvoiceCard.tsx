import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { CLIENT_INVOICE_PERMISSIONS, getClientInvoiceStatusLabel, getClientInvoiceStatusVariant } from '../constants/clientInvoice.constants'
import { useShipmentClientInvoices } from '../hooks/useClientInvoices'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { IssueClientInvoiceDialog } from './IssueClientInvoiceDialog'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'

interface Props {
  shipmentId: number
  shipmentLabel: string
  clientLabel?: string
}

export function ShipmentClearanceInvoiceCard({ shipmentId, shipmentLabel, clientLabel }: Props) {
  const [open, setOpen] = useState(false)
  const { invoices } = useShipmentClientInvoices(shipmentId)
  const clearanceInvoice = invoices.find((invoice) => invoice.source === 'clearance') ?? null

  return (
    <div className="card space-y-3 p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">فاتورة التخليص</h2>
        </div>
        {clearanceInvoice ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              variant={getClientInvoiceStatusVariant(clearanceInvoice.status)}
              label={getClientInvoiceStatusLabel(clearanceInvoice.status)}
            />
            <Can permission={CLIENT_INVOICE_PERMISSIONS.show}>
              <Link to={`/finance/invoices/${clearanceInvoice.id}`} className="btn-secondary btn-sm">
                تفاصيل الفاتورة
              </Link>
            </Can>
            <ViewClientInvoiceButton invoice={clearanceInvoice} />
          </div>
        ) : (
          <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
            <button type="button" className="btn-primary btn-sm" onClick={() => setOpen(true)}>
              إصدار فاتورة التخليص
            </button>
          </Can>
        )}
      </div>
      {clearanceInvoice ? (
        <p className="text-sm text-slate-600">
          <span className="font-mono" dir="ltr">
            {clearanceInvoice.invoice_number}
          </span>
          {' — '}
          {formatInvoiceMoney(clearanceInvoice.total, clearanceInvoice.currency_code)}
        </p>
      ) : (
        <p className="text-sm text-slate-500">
          يصدر النظام بنود الفاتورة من رسوم التخليص والمصاريف المستردة عند التأكيد.
        </p>
      )}
      <IssueClientInvoiceDialog
        kind="clearance"
        shipmentId={shipmentId}
        contextLabel={shipmentLabel}
        clientLabel={clientLabel}
        open={open}
        onOpenChange={setOpen}
      />
    </div>
  )
}
