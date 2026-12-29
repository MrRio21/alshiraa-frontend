import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, FilePlus2, PackageCheck } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { newYardInvoicePath } from '../../constants/invoiceSides'
import { useReadyYardExits, useYardInvoicesFilter } from '../../hooks/useYardInvoices'
import { AmountText } from '../shared/AmountText'
import { YardFilterField } from '../yard-accounts/YardFields'

const COLS = 6

/** Exits not yet invoiced, one row per client and yard; one click opens the invoice on them. */
export function ReadyYardExitsTab() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const yard = useYardInvoicesFilter()
  const { data, isLoading: listLoading, error } = useReadyYardExits({ page, per_page: 15, search: search || undefined, yard_id: yard.yardId }, yard.ready)
  const isLoading = listLoading || !yard.ready
  const rows = getPaginatedItems(data)
  const withoutClient = data?.summary?.without_client ?? 0

  return (
    <div className="space-y-3">
      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث باسم العميل أو كوده...')}
        panelId="ready-yard-exits-filters"
      >
        <YardFilterField filter={yard} onChange={() => setPage(1)} />
      </TransportListFilters>

      {withoutClient > 0 ? (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" data-testid="exits-without-client">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {t('حاويات خرجت بدون عميل مسجل')}: <strong className="tabular-nums">{withoutClient}</strong>{' — '}
            {t('اختر عميلها من سجل الدخول لتظهر هنا.')}
          </span>
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الحاويات الجاهزة للفوترة')}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 5: 'lg' })}
        columns={[
          { key: 'client', label: t('العميل') },
          { key: 'yard', label: t('الساحة') },
          { key: 'exits', label: t('الحاويات') },
          { key: 'amount', label: t('المحسوب قبل الضريبة') },
          { key: 'last', label: t('آخر خروج') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && rows.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={COLS} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={search || yard.yardId ? t('لا توجد نتائج مطابقة') : t('لا توجد حاويات جاهزة للفوترة')}
            description={t('تظهر هنا الحاويات بعد تسجيل خروجها من الساحة')}
            icon={PackageCheck}
            colSpan={COLS}
          />
        ) : (
          rows.map((row) => (
            <RegisterRow key={`${row.client.id}-${row.yard.id}-${row.customer_id_number ?? ''}`}>
              <RegisterCell>
                <span className="block font-medium text-slate-800">{localizedName(row.client)}</span>
                <span className="text-[11px] text-slate-500">{row.customer_id_number ? t('عميل نقدي غير مسجل') : row.is_cash ? t('نقدي') : t('آجل')}</span>
              </RegisterCell>
              <RegisterCell>{localizedName(row.yard)}</RegisterCell>
              <RegisterCell><span className="tabular-nums">{row.exits}</span></RegisterCell>
              <RegisterCell><AmountText value={row.amount} /></RegisterCell>
              <RegisterCell><span className="text-xs tabular-nums text-slate-500">{formatDate(row.last_exited_at)}</span></RegisterCell>
              <RegisterCell actions>
                <Link
                  to={newYardInvoicePath(row.client.id, row.yard.id, row.customer_id_number)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50"
                  aria-label={`${t('إصدار فاتورة')} ${localizedName(row.client)} ${localizedName(row.yard)}`}
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  {t('إصدار فاتورة')}
                </Link>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>
    </div>
  )
}
