import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  CLIENT_INVOICE_PERMISSIONS,
  getClientInvoiceStatusLabel,
  getClientInvoiceStatusVariant,
} from '../constants/clientInvoice.constants'
import { useYardExitClientInvoices } from '../hooks/useClientInvoices'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { IssueClientInvoiceDialog } from './IssueClientInvoiceDialog'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import { t } from '@/i18n/t'


interface Props {
  yardExitId: number
  contextLabel: string
  clientLabel?: string
}

export function YardExitInvoiceActions({ yardExitId, contextLabel, clientLabel }: Props) {
  const [open, setOpen] = useState(false)
  const { existingInvoice } = useYardExitClientInvoices(yardExitId)

  if (existingInvoice) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          variant={getClientInvoiceStatusVariant(existingInvoice.status)}
          label={getClientInvoiceStatusLabel(existingInvoice.status)}
        />
        <span className="text-sm text-slate-600">
          {existingInvoice.invoice_number} — {formatInvoiceMoney(existingInvoice.total, existingInvoice.currency_code)}
        </span>
        <Can permission={CLIENT_INVOICE_PERMISSIONS.show}>
          <Link to={`/finance/invoices/${existingInvoice.id}`} className="btn-secondary btn-sm">
            
            {t('تفاصيل الفاتورة')}
          </Link>
        </Can>
        <ViewClientInvoiceButton invoice={existingInvoice} />
      </div>
    )
  }

  return (
    <>
      <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
        <button type="button" className="btn-primary btn-sm" onClick={() => setOpen(true)}>
          
          {t('إصدار فاتورة الساحة')}
        </button>
      </Can>
      <IssueClientInvoiceDialog
        kind="yard"
        yardExitId={yardExitId}
        contextLabel={contextLabel}
        clientLabel={clientLabel}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}
