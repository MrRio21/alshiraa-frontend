import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  CLIENT_INVOICE_PERMISSIONS,
  getClientInvoiceStatusLabel,
  getClientInvoiceStatusVariant,
} from '../constants/clientInvoice.constants'
import { useShipmentClientInvoices } from '../hooks/useClientInvoices'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import { t } from '@/i18n/t'

interface Props {
  shipmentId: number
  shipmentLabel: string
  clientLabel?: string
}

export function ShipmentClearanceInvoiceCard({ shipmentId }: Props) {
  const { invoices } = useShipmentClientInvoices(shipmentId)
  const clearanceInvoice = invoices.find((invoice) => invoice.source === 'clearance') ?? null

  return (
    <div className="card space-y-3 p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('فاتورة التخليص')}</h2>
        </div>
        {clearanceInvoice ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              variant={getClientInvoiceStatusVariant(clearanceInvoice.status)}
              label={getClientInvoiceStatusLabel(clearanceInvoice.status)}
            />
            <Can permission={CLIENT_INVOICE_PERMISSIONS.show}>
              <Link to={`/finance/invoices/${clearanceInvoice.id}`} className="btn-secondary btn-sm">
                
                {t('تفاصيل الفاتورة')}
              </Link>
            </Can>
            <ViewClientInvoiceButton invoice={clearanceInvoice} />
          </div>
        ) : (
          <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
            <Link
              to={`/finance/clearance-invoices/issue/${shipmentId}`}
              className="btn-primary btn-sm"
            >
              
              {t('معاينة وإصدار')}
            </Link>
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
          
          {t('افتح صفحة المعاينة لمراجعة البنود ثم تأكيد إصدار فاتورة التخليص.')}
        </p>
      )}
    </div>
  )
}
