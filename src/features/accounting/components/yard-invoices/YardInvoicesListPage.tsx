import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/select-field'
import { TransportFilterField } from '@/features/transport/components/shared/TransportListFilters'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { YARD_INVOICES_STORE } from '../../constants/permissions'
import { useYardInvoiceOptions, useYardInvoices } from '../../hooks/useYardInvoices'
import { InvoiceTabs, type InvoicesTab } from '../invoices/InvoiceTabs'
import { IssuedInvoicesTab, type IssuedInvoicesFilters } from '../invoices/IssuedInvoicesTab'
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
  const [filters, setFilters] = useState<IssuedInvoicesFilters>({ page: 1 })

  return (
    <IssuedInvoicesTab
      side="yards"
      filters={filters}
      onFiltersChange={setFilters}
      query={useYardInvoices({ ...filters, per_page: 15 })}
      extraFilter={<YardFilter value={filters.yard_id} onChange={(yardId) => setFilters({ ...filters, yard_id: yardId, page: 1 })} />}
    />
  )
}

/** The user's own yards; nothing to choose with a single one. */
export function YardFilter({ value, onChange }: { value: number | undefined; onChange: (yardId: number | undefined) => void }) {
  const { data } = useYardInvoiceOptions()
  const yards = data?.yards ?? []
  if (yards.length < 2) return null

  return (
    <TransportFilterField label={t('الساحة')}>
      <SelectField
        size="sm"
        aria-label={t('الساحة')}
        className="lg:w-44"
        placeholder={t('الكل')}
        options={yards.map((yard) => ({ value: yard.id, label: localizedName(yard) }))}
        value={value ?? null}
        onChange={(next) => onChange(next ?? undefined)}
      />
    </TransportFilterField>
  )
}
