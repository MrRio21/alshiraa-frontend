import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, PackageOpen, UserRound } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { YARD_INVOICES_INDEX } from '@/features/accounting/constants/permissions'
import { INVOICE_SIDES } from '@/features/accounting/constants/invoiceSides'
import { TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { useYardFilter } from '@/features/yards/hooks/useCurrentYard'
import { t } from '@/i18n/t'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useYardWalkIns } from '../hooks/useYardWalkIns'
import { formatYardDateTime } from '../utils/yardStay'

const COLS = 6
const linkClass = 'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50'

/** Everyone who brought cargo without being a registered client, one row per ID number. */
export function YardWalkInsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const yard = useYardFilter()
  const { data, isPending, error } = useYardWalkIns(
    { page, per_page: 15, search: search.trim() || undefined, yard_id: yard.yardId ?? undefined },
    !yard.isLoading,
  )
  const persons = getPaginatedItems(data)

  return (
    <TransportListPageLayout contentClassName="space-y-3">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('العملاء غير المسجلين')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">{t('كل من أدخل شحنة بدون تسجيل كعميل؛ الدفع نقدي فقط')}</p>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث بالاسم أو الهاتف أو رقم الهوية...')}
        panelId="yard-walk-ins-filters"
      />

      {error ? <p className="text-sm text-red-500">{getErrorMessage(error)}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 5: 'lg' })}
        columns={[
          { key: 'name', label: t('الاسم') },
          { key: 'phone', label: t('رقم الهاتف') },
          { key: 'id', label: t('رقم الهوية / الإقامة') },
          { key: 'entries', label: t('الشحنات') },
          { key: 'last', label: t('آخر دخول') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={persons.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isPending ? (
          <RegisterSkeleton cols={COLS} />
        ) : persons.length === 0 ? (
          <EmptyState
            title={search ? t('لا توجد نتائج مطابقة') : t('لا يوجد عملاء غير مسجلين')}
            description={t('يظهر هنا من تختار له «عميل نقدي غير مسجل» عند تسجيل الدخول')}
            icon={UserRound}
            colSpan={COLS}
          />
        ) : (
          persons.map((person) => {
            const query = encodeURIComponent(person.id_number)
            return (
              <RegisterRow key={person.id_number}>
                <RegisterCell><span className="font-medium text-slate-800">{person.name}</span></RegisterCell>
                <RegisterCell><bdi dir="ltr" className="tabular-nums">{person.phone}</bdi></RegisterCell>
                <RegisterCell><bdi dir="ltr" className="tabular-nums">{person.id_number}</bdi></RegisterCell>
                <RegisterCell>
                  <span className="tabular-nums">{person.entries}</span>
                  {person.inside > 0 && <span className="block text-[11px] text-slate-500">{t('داخل الساحة')}: {person.inside}</span>}
                </RegisterCell>
                <RegisterCell><span className="text-xs text-slate-500">{formatYardDateTime(person.last_entered_at)}</span></RegisterCell>
                <RegisterCell actions>
                  <div className="flex flex-wrap items-center gap-1 lg:flex-nowrap">
                    <Link to={`/yard-entries?tab=all&search=${query}`} className={linkClass} aria-label={`${t('الشحنات')} ${person.name}`}>
                      <PackageOpen className="h-3.5 w-3.5" />
                      {t('الشحنات')}
                    </Link>
                    <Can permission={YARD_INVOICES_INDEX}>
                      <Link to={`${INVOICE_SIDES.yards.path}?search=${query}`} className={linkClass} aria-label={`${t('الفواتير')} ${person.name}`}>
                        <FileText className="h-3.5 w-3.5" />
                        {t('الفواتير')}
                      </Link>
                    </Can>
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
