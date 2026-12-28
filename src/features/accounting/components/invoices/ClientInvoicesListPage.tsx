import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { CLIENT_INVOICES_STORE } from '../../constants/permissions'
import { useClientInvoices } from '../../hooks/useClientInvoices'
import { InvoiceTabs, type InvoicesTab } from './InvoiceTabs'
import { IssuedInvoicesTab, type IssuedInvoicesFilters } from './IssuedInvoicesTab'
import { ReadyToInvoiceTab } from './ReadyToInvoiceTab'

/** Client invoices: the issued ones, and the shipments ready to invoice (?tab=ready). */
export function ClientInvoicesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canIssue = hasPermission(CLIENT_INVOICES_STORE)
  const [params, setParams] = useSearchParams()
  const tab: InvoicesTab = canIssue && params.get('tab') === 'ready' ? 'ready' : 'issued'

  return (
    <TransportListPageLayout contentClassName="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فواتير العملاء')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('فاتورة لكل شحنة؛ التعديل بإشعار تخفيض أو إضافة فقط')}</p>
        </div>
        {canIssue ? (
          <Button onClick={() => navigate('/accounting/client-invoices/new')}>
            <Plus className="ms-1 h-4 w-4" />
            {t('فاتورة جديدة')}
          </Button>
        ) : null}
      </div>

      {canIssue ? <InvoiceTabs label={t('فواتير العملاء')} value={tab} onChange={(next) => setParams(next === 'issued' ? {} : { tab: next }, { replace: true })} /> : null}

      {tab === 'ready' ? <ReadyToInvoiceTab /> : <IssuedTransportInvoices />}
    </TransportListPageLayout>
  )
}

function IssuedTransportInvoices() {
  const [filters, setFilters] = useState<IssuedInvoicesFilters>({ page: 1 })

  return <IssuedInvoicesTab side="transport" filters={filters} onFiltersChange={setFilters} query={useClientInvoices({ ...filters, per_page: 15 })} />
}
