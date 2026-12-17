import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { HandCoins, Pencil, PiggyBank, Plus, Printer, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { t } from '@/i18n/t'
import { CLIENT_DEPOSITS_INDEX, CLIENT_DEPOSITS_STORE, CLIENT_RECEIPTS_CANCEL, CLIENT_RECEIPTS_INDEX, CLIENT_RECEIPTS_STORE, CLIENT_RECEIPTS_UPDATE } from '../../constants/permissions'
import { ClientDepositsPanel } from '../deposits/ClientDepositsPanel'
import { useCancelClientReceipt, useClientReceipts } from '../../hooks/useClientReceipts'
import { printClientReceipt } from '../vouchers/printPdf'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

type ReceiptsTab = 'invoices' | 'deposits'

/**
 * Client receipts (سندات القبض), newest first, in two tabs: collecting client
 * invoices, and client deposits (?tab=deposits) — the old deposits page.
 */
export function ClientReceiptsListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [searchParams, setSearchParams] = useSearchParams()
  const tabs: ReceiptsTab[] = [
    ...(hasPermission(CLIENT_RECEIPTS_INDEX) ? (['invoices'] as const) : []),
    ...(hasPermission(CLIENT_DEPOSITS_INDEX) ? (['deposits'] as const) : []),
  ]
  const asked = searchParams.get('tab') as ReceiptsTab | null
  const tab: ReceiptsTab = asked && tabs.includes(asked) ? asked : (tabs[0] ?? 'invoices')
  const canAdd = tab === 'deposits' ? hasPermission(CLIENT_DEPOSITS_STORE) : hasPermission(CLIENT_RECEIPTS_STORE)

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('سندات القبض')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {tab === 'deposits' ? t('مبالغ مقدمة من العملاء تُخصم من فواتيرهم القادمة') : t('تحصيل فواتير العملاء من الخزينة أو البنك أو من رصيد الأمانات')}
          </p>
        </div>
        {canAdd ? (
          <Button onClick={() => navigate(tab === 'deposits' ? '/accounting/client-receipts/new?kind=deposit' : '/accounting/client-receipts/new')}>
            <Plus className="ms-1 h-4 w-4" />
            {tab === 'deposits' ? t('سند قبض أمانة') : t('سند قبض جديد')}
          </Button>
        ) : null}
      </div>

      {tabs.length > 1 ? (
        <div className="flex gap-1 border-b border-slate-200" role="tablist" aria-label={t('سندات القبض')}>
          {tabs.map((key) => {
            const Icon = key === 'deposits' ? PiggyBank : HandCoins
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setSearchParams(key === 'invoices' ? {} : { tab: key }, { replace: true })}
                className={cn(
                  '-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors',
                  tab === key ? 'border-navy-700 font-semibold text-navy-800' : 'border-transparent text-slate-500 hover:text-navy-700',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {key === 'deposits' ? t('أمانات العملاء') : t('تحصيل الفواتير')}
              </button>
            )
          })}
        </div>
      ) : null}

      {tab === 'deposits' ? <ClientDepositsPanel /> : <InvoiceReceiptsPanel />}
    </TransportListPageLayout>
  )
}

/** The receipts that collect client invoices. */
function InvoiceReceiptsPanel() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useClientReceipts({ page, per_page: 15, search: search || undefined })
  const cancel = useCancelClientReceipt()
  const receipts = getPaginatedItems(data)
  const cols = 7

  return (
    <div className="space-y-4">
      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم السند أو اسم العميل...')}
        panelId="client-receipts-filters"
      />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل سندات القبض')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'number', label: t('الرقم') },
          { key: 'date', label: t('التاريخ') },
          { key: 'client', label: t('العميل') },
          { key: 'source', label: t('استُلم في') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && receipts.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : receipts.length === 0 ? (
          <EmptyState title={t('لا توجد سندات قبض')} description={t('سجّل تحصيل فاتورة عميل')} icon={HandCoins} colSpan={cols} />
        ) : (
          receipts.map((receipt) => {
            const cancelled = receipt.status === 'cancelled'
            return (
              <RegisterRow key={receipt.id}>
                <RegisterCell>
                  <span className={cn('font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>{receipt.number}</span>
                  <span className="block text-xs text-slate-500">{receipt.allocations_count ?? 0} {t('فاتورة')}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className="text-xs text-slate-600">{receipt.receipt_date}</span>
                </RegisterCell>
                <RegisterCell>{receipt.client ? localizedName(receipt.client) : '—'}</RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', receipt.source === 'deposits' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700')}>
                    {receipt.source === 'deposits' ? t('من الأمانات') : receipt.cash_account ? localizedName(receipt.cash_account) : '—'}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="font-mono font-semibold">{formatMoney(receipt.amount)}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', cancelled ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700')}>
                    {cancelled ? t('ملغى') : t('نشط')}
                  </span>
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-800')}
                      onClick={() => void printClientReceipt(receipt.id)}
                      aria-label={`${t('طباعة')} ${receipt.number}`}
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                    {!cancelled && hasPermission(CLIENT_RECEIPTS_UPDATE) ? (
                      <Link
                        to={`/accounting/client-receipts/${receipt.id}/edit`}
                        className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                        aria-label={`${t('تعديل')} ${receipt.number}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    ) : null}
                    {!cancelled && hasPermission(CLIENT_RECEIPTS_CANCEL) ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                        onClick={() => {
                          if (confirm(`${t('إلغاء السند')} ${receipt.number}؟ ${t('ستعود هذه المبالغ مستحقة على فواتيره.')}`)) cancel.mutate(receipt.id)
                        }}
                        aria-label={`${t('إلغاء')} ${receipt.number}`}
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>
    </div>
  )
}
