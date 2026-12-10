import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Receipt } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  EmptyValue,
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { useAccountingShipments } from '../hooks/useShipmentServices'
import { PRICES_VIEW } from '../constants/permissions'
import { ShipmentLifecycleBadge } from './ShipmentLifecycleBadge'
import { t } from '@/i18n/t'

/** Accounting: find a shipment and open the services billed on it. */
export function AccountingShipmentsPage() {
  const navigate = useNavigate()
  const canSeePrices = useAuthStore((state) => state.hasPermission(PRICES_VIEW))
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useAccountingShipments({ page, per_page: 15, search: search || undefined })
  const shipments = getPaginatedItems(data)
  const cols = canSeePrices ? 6 : 5

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('اختر الشحنة')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {t('اختر الشحنة لإضافة الخدمات عليها بسعر عقد العميل')} — {getTotalCount(data)} {t('شحنة')}
        </p>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم المعاملة أو البوليصة أو العميل...')}
        panelId="accounting-shipments-filters"
      />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الشحنات')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'number', label: t('رقم المعاملة') },
          { key: 'client', label: t('العميل') },
          { key: 'status', label: t('الحالة') },
          { key: 'count', label: t('عدد الخدمات') },
          ...(canSeePrices ? [{ key: 'total', label: t('إجمالي الخدمات') }] : []),
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && shipments.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : shipments.length === 0 ? (
          <EmptyState title={t('لا توجد شحنات')} description={t('جرّب بحثاً آخر')} icon={Receipt} colSpan={cols} />
        ) : (
          shipments.map((shipment) => (
            <RegisterRow key={shipment.id}>
              <RegisterCell>
                <span className="font-mono font-semibold text-slate-800">{shipment.transaction_number}</span>
              </RegisterCell>
              <RegisterCell>{shipment.client ? localizedName(shipment.client) : <EmptyValue />}</RegisterCell>
              <RegisterCell>
                <ShipmentLifecycleBadge status={shipment.lifecycle_status} />
              </RegisterCell>
              <RegisterCell>{shipment.services_count}</RegisterCell>
              {canSeePrices ? (
                <RegisterCell>
                  <span dir="ltr" className="font-mono font-semibold text-slate-800">
                    {formatMoney(shipment.services_total ?? '0')}
                  </span>
                </RegisterCell>
              ) : null}
              <RegisterCell actions>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-navy-700 hover:bg-navy-50"
                  aria-label={`${t('الخدمات')} ${shipment.transaction_number}`}
                  onClick={() => navigate(`/accounting/shipments/${shipment.id}`)}
                >
                  {t('الخدمات')}
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
