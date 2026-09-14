import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Building2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import {
  useTransportCarriers,
  useUpdateTransportCarrier,
  useDeleteTransportCarrier,
} from '../../hooks/useTransportCarriers'
import { TransportEntityStatusBadge } from '../shared/TransportEntityStatusBadge'
import { TransportRowActions } from '../shared/TransportRowActions'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS } from '../../utils/transportEnums'
import { t } from '@/i18n/t'

export function CarriersListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')

  const { data, isLoading, error } = useTransportCarriers({
    page,
    per_page: 10,
    search: search || undefined,
    status,
  })
  const { mutate: updateCarrier } = useUpdateTransportCarrier()
  const { mutate: deleteCarrier } = useDeleteTransportCarrier()

  const carriers = getPaginatedItems(data)
  const total = getTotalCount(data)
  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const filterChips =
    status !== 'all' && statusLabel ? [{ key: 'status', label: statusLabel }] : []

  function resetFilters() {
    setStatus('all')
    setPage(1)
  }

  const handleToggleActive = (id: number, name: string, isActive: boolean) => {
    const next = !isActive
    const verb = next ? t('تفعيل') : t('إيقاف')
    if (confirm(`هل تريد ${verb} شركة النقل "${name}"؟`)) {
      updateCarrier({ id, data: { is_active: next } })
    }
  }

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف شركة النقل "${name}"؟`)) {
      deleteCarrier(id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('شركات النقل')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة شركات النقل —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="transport-carriers.store">
          <Link to="/transport/carriers/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('شركة جديدة')}
            </button>
          </Link>
        </Can>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('البحث...')}
        chips={filterChips}
        onClearChip={() => resetFilters()}
        onReset={resetFilters}
        panelId="transport-carriers-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            {TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {t(f.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 3: 'lg', 4: 'lg', 5: 'xl', 6: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الرمز')}</th>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('التواصل')}</th>
                <th className="table-header-cell">{t('المدينة')}</th>
                <th className="table-header-cell">{t('السائقون')}</th>
                <th className="table-header-cell">{t('المركبات')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-32">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : carriers.length === 0 ? (
                <EmptyState
                  title={t('لا توجد شركات نقل')}
                  description={t('أضف شركة نقل جديدة للبدء')}
                  icon={Building2}
                  colSpan={8}
                  action={
                    hasPermission('transport-carriers.store')
                      ? {
                          label: t('إضافة شركة'),
                          onClick: () => navigate('/transport/carriers/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                carriers.map((carrier) => (
                  <tr key={carrier.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {carrier.carrier_code}
                    </td>
                    <td className="table-cell">
                      <p className="font-medium">{carrier.name_ar}</p>
                      {carrier.name_en && (
                        <p className="text-xs text-slate-500" dir="ltr">
                          {carrier.name_en}
                        </p>
                      )}
                    </td>
                    <td className="table-cell text-sm">
                      {carrier.contact_person_name && <p>{carrier.contact_person_name}</p>}
                      {carrier.phone && (
                        <p dir="ltr" className="text-slate-600">
                          {carrier.phone}
                        </p>
                      )}
                    </td>
                    <td className="table-cell">
                      {carrier.city?.name_ar ?? (carrier.city_id ? `#${carrier.city_id}` : '—')}
                    </td>
                    <td className="table-cell text-center">{carrier.drivers_count ?? '—'}</td>
                    <td className="table-cell text-center">{carrier.vehicles_count ?? '—'}</td>
                    <td className="table-cell">
                      <TransportEntityStatusBadge isActive={carrier.is_active} />
                    </td>
                    <td className="table-cell">
                      <TransportRowActions
                        id={carrier.id}
                        basePath="/transport/carriers"
                        name={carrier.name_ar}
                        showPermission="transport-carriers.show"
                        updatePermission="transport-carriers.update"
                        destroyPermission="transport-carriers.destroy"
                        onToggleStatus={() =>
                          handleToggleActive(carrier.id, carrier.name_ar, carrier.is_active)
                        }
                        onDelete={() => handleDelete(carrier.id, carrier.name_ar)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && carriers.length > 0 ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null}
      </div>
    </TransportListPageLayout>
  )
}
