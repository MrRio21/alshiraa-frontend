import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { formatAmount } from '../shared/formatAmount'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Coins, HandCoins, Pencil, PiggyBank, Plus, Printer, XCircle, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'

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
import { DEPOSIT_SIDES, RECEIPT_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { GENERAL_RECEIPTS_INDEX } from '../../constants/permissions'
import { ClientDepositsPanel } from '../deposits/ClientDepositsPanel'
import { GeneralReceiptsPanel } from '../generalReceipts/GeneralReceiptsPanel'
import { useAllowedGeneralReceiptTypes } from '../generalReceipts/generalReceiptTypes'
import { useCancelClientReceipt, useClientReceipts } from '../../hooks/useClientReceipts'
import { printClientReceipt } from '../vouchers/printPdf'
import { YardFilterField, YardName } from '../yard-accounts/YardFields'
import { useSideYardFilter } from '../../hooks/useYardAccounting'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

type ReceiptsTab = 'invoices' | 'deposits' | 'general'

const TABS: Record<ReceiptsTab, { label: string; icon: LucideIcon; hint: string }> = {
  invoices: { label: 'تحصيل الفواتير', icon: HandCoins, hint: 'تحصيل فواتير العملاء من الخزينة أو البنك أو من رصيد الأمانات' },
  deposits: { label: 'أمانات العملاء', icon: PiggyBank, hint: 'مبالغ مقدمة من العملاء تُخصم من فواتيرهم القادمة' },
  general: {
    label: 'سندات القبض العامة',
    icon: Coins,
    hint: 'مبالغ واردة ليست تحصيلاً لفواتير العملاء: إيراد آخر (مثل فوائد البنك أو بيع الخردة) أو إيداع شريك. لا يُعدَّل السند، ويُلغى مع ذكر السبب.',
  },
}

/**
 * Every receipt (سندات القبض), newest first, in tabs: collecting client
 * invoices, client deposits (?tab=deposits) and general receipts (?tab=general).
 * Each tab shows by its own permission; all are made from «سند قبض جديد».
 * The yards (`side`) have their own page, without general receipts.
 */
export function ClientReceiptsListPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const { path, ...can } = RECEIPT_SIDES[side]
  const canDeposit = DEPOSIT_SIDES[side]
  const title = side === 'yards' ? t('سندات قبض الساحات') : t('سندات القبض')
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const general = useAllowedGeneralReceiptTypes()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabs: ReceiptsTab[] = [
    ...(hasPermission(can.index) ? (['invoices'] as const) : []),
    ...(hasPermission(canDeposit.index) ? (['deposits'] as const) : []),
    ...(side === 'transport' && hasPermission(GENERAL_RECEIPTS_INDEX) ? (['general'] as const) : []),
  ]
  const asked = searchParams.get('tab') as ReceiptsTab | null
  const tab: ReceiptsTab = asked && tabs.includes(asked) ? asked : (tabs[0] ?? 'invoices')
  // «سند قبض جديد» opens on the type of the tab
  const newKind = tab === 'deposits' ? (hasPermission(canDeposit.store) ? 'deposit' : null) : tab === 'general' ? (general[0] ?? null) : hasPermission(can.store) ? 'client' : null

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{title}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t(TABS[tab].hint)}</p>
        </div>
        {newKind ? (
          <Button onClick={() => navigate(newKind === 'client' ? `${path}/new` : `${path}/new?kind=${newKind}`)}>
            <Plus className="ms-1 h-4 w-4" />
            {t('سند قبض جديد')}
          </Button>
        ) : null}
      </div>

      {tabs.length > 1 ? (
        <div className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200" role="tablist" aria-label={title}>
          {tabs.map((key) => {
            const Icon = TABS[key].icon
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setSearchParams(key === 'invoices' ? {} : { tab: key }, { replace: true })}
                className={cn(
                  '-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors',
                  tab === key ? 'border-navy-700 font-semibold text-navy-800' : 'border-transparent text-slate-500 hover:text-navy-700',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {t(TABS[key].label)}
              </button>
            )
          })}
        </div>
      ) : null}

      {tab === 'deposits' ? <ClientDepositsPanel side={side} /> : tab === 'general' ? <GeneralReceiptsPanel /> : <InvoiceReceiptsPanel side={side} />}
    </TransportListPageLayout>
  )
}

/** The receipts that collect client invoices. */
function InvoiceReceiptsPanel({ side }: { side: InvoiceSide }) {
  const { path, ...can } = RECEIPT_SIDES[side]
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const yard = useSideYardFilter(side)
  const { data, isLoading: listLoading, error } = useClientReceipts({ page, per_page: 15, search: search || undefined, yard_id: yard.yardId }, side, yard.ready)
  const isLoading = listLoading || !yard.ready
  const cancel = useCancelClientReceipt(side)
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
      >
        {side === 'yards' ? (
          <YardFilterField filter={yard} onChange={() => setPage(1)} />
        ) : undefined}
      </TransportListFilters>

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
            // the payment of a cash yard invoice is cancelled, never edited
            const editable = !cancelled && receipt.issued_with_invoice !== true
            return (
              <RegisterRow key={receipt.id}>
                <RegisterCell>
                  <span className={cn('font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>{receipt.number}</span>
                  <span className="block text-xs text-slate-500">{receipt.allocations_count ?? 0} {t('فاتورة')}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className="text-xs text-slate-600">{formatDate(receipt.receipt_date)}</span>
                </RegisterCell>
                <RegisterCell>
                  {receipt.client ? localizedName(receipt.client) : '—'}
                  <YardName yard={receipt.yard} />
                </RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', receipt.source === 'deposits' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700')}>
                    {receipt.source === 'deposits' ? t('من الأمانات') : receipt.cash_account ? localizedName(receipt.cash_account) : '—'}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="font-mono font-semibold">{formatAmount(receipt.amount)}</span>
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
                      onClick={() => void printClientReceipt(receipt.id, side)}
                      aria-label={`${t('طباعة')} ${receipt.number}`}
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                    {editable && hasPermission(can.update) ? (
                      <Link
                        to={`${path}/${receipt.id}/edit`}
                        className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                        aria-label={`${t('تعديل')} ${receipt.number}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    ) : null}
                    {!cancelled && hasPermission(can.cancel) ? (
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
