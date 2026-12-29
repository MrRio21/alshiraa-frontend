import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { YARD_INVOICES_STORE } from '../../constants/permissions'
import { useYardInvoices, useYardInvoicesFilter } from '../../hooks/useYardInvoices'
import { InvoiceTabs, type InvoicesTab } from '../invoices/InvoiceTabs'
import { IssuedInvoicesTab, type IssuedInvoicesFilters } from '../invoices/IssuedInvoicesTab'
import { YardFilterField } from '../yard-accounts/YardFields'
import { ReadyYardExitsTab } from './ReadyYardExitsTab'

/** Yard invoices: the issued ones, and the exits ready to invoice (?tab=ready). Only the user's yards. */
export function YardInvoicesListPage() {
  const navigate = useNavigate()
  const canIssue = useAuthStore((state) => state.hasPermission(YARD_INVOICES_STORE))
  const [params, setParams] = useSearchParams()
  const tab: InvoicesTab = canIssue && params.get('tab') === 'ready' ? 'ready' : 'issued'

  return (
    <TransportListPageLayout contentClassName="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فواتير الساحات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('فاتورة لكل ساحة عند خروج الحاويات؛ التعديل بإشعار فقط')}</p>
        </div>
        {canIssue ? (
          <Button onClick={() => navigate('/accounting/yard-invoices/new')}>
            <Plus className="ms-1 h-4 w-4" />
            {t('فاتورة جديدة')}
          </Button>
        ) : null}
      </div>

      {canIssue ? (
        <InvoiceTabs label={t('فواتير الساحات')} value={tab} onChange={(next) => setParams(next === 'issued' ? {} : { tab: next }, { replace: true })} />
      ) : null}

      {tab === 'ready' ? <ReadyYardExitsTab /> : <IssuedYardInvoices />}
    </TransportListPageLayout>
  )
}

function IssuedYardInvoices() {
  // ?search= from the unregistered clients.
  const [params] = useSearchParams()
  const [filters, setFilters] = useState<IssuedInvoicesFilters>({ page: 1, search: params.get('search') || undefined })
  const yard = useYardInvoicesFilter()
  const query = useYardInvoices({ ...filters, yard_id: yard.yardId, per_page: 15 }, yard.ready)

  return (
    <IssuedInvoicesTab
      side="yards"
      filters={filters}
      onFiltersChange={setFilters}
      query={{ ...query, isLoading: query.isLoading || !yard.ready }}
      extraFilter={<YardFilterField filter={yard} onChange={() => setFilters({ ...filters, page: 1 })} />}
    />
  )
}
