import { Link } from 'react-router-dom'
import { YARD_INVOICES_INDEX, YARD_INVOICES_STORE } from '@/features/accounting/constants/permissions'
import { newYardInvoicePath } from '@/features/accounting/constants/invoiceSides'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import type { YardExit } from '../types/yardExit.type'

/** Invoiced (or owed again), ready to invoice, or waiting for its client: only a registered client is invoiced. */
export function ExitInvoiceState({ exit }: { exit: YardExit }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const linkClass = 'block text-xs font-medium hover:underline'

  if (exit.is_invoiced && exit.invoice_unpaid) {
    return hasPermission(YARD_INVOICES_INDEX) ? (
      <Link to={`/accounting/yard-invoices/${exit.client_invoice_id}`} className={`${linkClass} text-amber-700`}>
        {t('فاتورة بانتظار التحصيل')}
      </Link>
    ) : (
      <span className="block text-xs font-medium text-amber-700">{t('فاتورة بانتظار التحصيل')}</span>
    )
  }
  if (exit.is_invoiced) return <span className="block text-xs font-medium text-emerald-700">{t('صدرت الفاتورة')}</span>
  if (!exit.yard_entry || !(Number(exit.total_amount) > 0)) return null
  if (exit.yard_entry.client_id) {
    return hasPermission(YARD_INVOICES_STORE) ? (
      <Link to={newYardInvoicePath(exit.yard_entry.client_id, exit.yard_entry.yard_id, exit.yard_entry.customer_id_number)} className={`${linkClass} text-navy-700`}>
        {t('إصدار الفاتورة')}
      </Link>
    ) : null
  }
  return hasPermission('yard-entries.update') ? (
    <Link to={`/yard-entries/${exit.yard_entry_id}/edit`} className={`${linkClass} text-amber-700`}>
      {t('اختيار العميل للفوترة')}
    </Link>
  ) : null
}
