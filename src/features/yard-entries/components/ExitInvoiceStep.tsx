import { Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { YardInvoiceLinesForm } from '@/features/accounting/components/yard-invoices/YardInvoiceLinesForm'
import { INVOICE_SIDES } from '@/features/accounting/constants/invoiceSides'
import { YARD_INVOICES_INDEX } from '@/features/accounting/constants/permissions'
import { useBillableYardExits, useYardInvoiceOptions } from '@/features/accounting/hooks/useYardInvoices'
import { servesYard } from '@/features/accounting/types/account.type'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import type { YardEntry } from '../types/yardEntry.type'
import type { YardExit } from '../types/yardExit.type'

/** The invoice of one recorded exit, issued where the exit was recorded; the exit may be confirmed with it. */
export function ExitInvoiceStep({ entry, exit }: { entry: YardEntry; exit: YardExit }) {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: options, isLoading: optionsLoading } = useYardInvoiceOptions()
  const { data: billable, isLoading, error } = useBillableYardExits(
    entry.client_id ?? null,
    entry.yard_id,
    entry.is_walk_in ? entry.external_customer_id_number : null,
  )
  const exits = billable?.exits.filter((row) => row.id === exit.id) ?? []

  if (isLoading || optionsLoading) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
  if (error || !billable || exits.length === 0) {
    return <p className="card p-6 text-center text-slate-600">{t('تعذر تحميل بيانات الفاتورة')}</p>
  }

  return (
    <YardInvoiceLinesForm
      billable={{ ...billable, exits }}
      cashAccounts={(options?.cash_accounts ?? []).filter((account) => servesYard(account, entry.yard_id))}
      canConfirmExit={exit.state !== 'released' && hasPermission('yard-exits.release')}
      onIssued={(invoice, confirmed) => {
        // Issued only: the page stays, and shows the exit ready to be confirmed.
        if (!confirmed) return
        if (hasPermission('yard-entries.show')) {
          toast(t('خرجت الحاوية. يمكنك طباعة بطاقة الخروج.'), {
            duration: 15_000,
            action: { label: t('بطاقة الخروج'), onClick: () => navigate(`/yard-entries/${entry.id}`) },
          })
        }
        navigate(hasPermission(YARD_INVOICES_INDEX) ? `${INVOICE_SIDES.yards.path}/${invoice.id}` : '/yards/outbound')
      }}
    />
  )
}
