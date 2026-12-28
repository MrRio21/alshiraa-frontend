import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Building2 } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useSuppliers, useDeleteSupplier } from '../hooks/useSuppliers'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ActiveStatusFilter, type ActiveStatusFilterValue } from '@/components/shared/ActiveStatusFilter'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { PartySideBadges } from '@/features/parties/components/PartySideBadges'
import type { PartySide } from '@/features/parties/types/party.type'
import { partyPermissions } from '@/features/parties/utils/partyIdentity'
import type { SupplierPageProps } from '../types/supplier.type'
import { t } from '@/i18n/t'

export function SuppliersListPage({ basePath = '/suppliers' }: SupplierPageProps) {
  const navigate = useNavigate()
  // Inside the yards module the list is its own suppliers; elsewhere a filter is shown.
  const activity: PartySide | undefined = basePath === '/yard-suppliers' ? 'yards' : undefined
  const side = activity ?? 'transport'
  const [activityFilter, setActivityFilter] = useState<PartySide | ''>('')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ActiveStatusFilterValue>('all')
  const debouncedSearch = useDebouncedValue(search, 400)
  const { data, isLoading, error } = useSuppliers({
    page,
    per_page: 10,
    search: debouncedSearch || undefined,
    status,
    activity: activity ?? (activityFilter || undefined),
  })
  const { mutate: deleteItem } = useDeleteSupplier()
  const items = getPaginatedItems(data)
  const total = getTotalCount(data)

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="list-page-header">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{activity ? t('موردو الساحات') : t('الموردون')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة الموردين —')} {total}  {t('سجل')}</p>
        </div>
        <Can anyOf={partyPermissions('suppliers', 'store', side)}>
          <Link to={`${basePath}/create`}>
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('إضافة مورد')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap gap-3 items-center">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث بالاسم أو الهاتف أو الهوية أو السجل...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <ActiveStatusFilter
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
        />
        {!activity && (
          <select
            className="input w-full sm:w-40"
            aria-label={t('يتعامل مع')}
            value={activityFilter}
            onChange={(e) => {
              setActivityFilter(e.target.value as PartySide | '')
              setPage(1)
            }}
          >
            <option value="">{t('النقل والساحات')}</option>
            <option value="transport">{t('النقل')}</option>
            <option value="yards">{t('الساحات')}</option>
          </select>
        )}
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 4: 'lg', 5: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الرمز')}</th>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('يتعامل مع')}</th>
                <th className="table-header-cell">{t('الدولة')}</th>
                <th className="table-header-cell">{t('الهاتف')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : items.length === 0 ? (
                <EmptyState
                  title={t('لا يوجد موردون')}
                  description={t('أضف مورداً للبدء')}
                  icon={Building2}
                  colSpan={7}
                  action={{
                    label: t('إضافة مورد'),
                    onClick: () => navigate(`${basePath}/create`),
                  }}
                />
              ) : (
                items.map((item) => {
                  const active = isEntityActive(item)
                  return (
                    <tr key={item.id} className="table-row">
                      <td className="table-cell font-mono text-sm" dir="ltr">
                        {item.code}
                      </td>
                      <td className="table-cell">
                        <Can anyOf={partyPermissions('suppliers', 'show', side)} fallback={<span className="font-medium">{item.name_ar}</span>}>
                          <Link to={`${basePath}/${item.id}`} className="font-medium text-slate-800 hover:text-navy-700 hover:underline">{item.name_ar}</Link>
                        </Can>
                        {item.name_en && (
                          <div className="text-xs text-slate-400" dir="ltr">
                            {item.name_en}
                          </div>
                        )}
                      </td>
                      <td className="table-cell"><PartySideBadges party={item} /></td>
                      <td className="table-cell">
                        {item.country?.name_ar ?? item.country?.name ?? '—'}
                      </td>
                      <td className="table-cell" dir="ltr">
                        {item.phone ?? '—'}
                      </td>
                      <td className="table-cell">
                        <StatusBadge
                          variant={active ? 'success' : 'danger'}
                          label={active ? t('نشط') : t('غير نشط')}
                        />
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Can permission="suppliers.update">
                            <Link to={`${basePath}/${item.id}/edit`}>
                              <button
                                type="button"
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                                title={t('تعديل')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                          <Can permission="suppliers.destroy">
                            <button
                              type="button"
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                              title={t('حذف')}
                              onClick={() => {
                                if (confirm(`حذف "${item.name_ar}"؟`)) deleteItem(item.id)
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </Can>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && items.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
