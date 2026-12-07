import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, Warehouse, MapPin } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { useYards, useDeleteYard } from '../hooks/useYards'
import { useYardsOccupancy } from '../hooks/useYardsOccupancy'
import { getYardDisplayName } from '../types/yard.type'
import { OccupancyBar } from './OccupancyBar'
import { occupancyPercent } from '../utils/slotStatusStyle'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useResourceOptions } from '@/lib/resourceOptions'
import { t } from '@/i18n/t'

const STATUS_FILTERS = [
  { value: 'all', label: 'الكل' },
  { value: 'active', label: 'نشطة' },
  { value: 'inactive', label: 'غير نشطة' },
] as const

const COLS = 7

export function YardsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<string>('all')

  const { data, isLoading, error, refetch } = useYards({
    page,
    per_page: 10,
    search: search || undefined,
    status: activeFilter,
  })
  const { mutate: deleteYard } = useDeleteYard()
  const { data: cities } = useResourceOptions('cities')
  const cityNameById = useMemo(() => new Map((cities ?? []).map((city) => [city.id, city.name])), [cities])

  const yards = getPaginatedItems(data)
  const total = getTotalCount(data)
  const { occupancy, isLoading: occupancyLoading } = useYardsOccupancy(yards)
  const occupancyById = useMemo(() => new Map(occupancy.map((o) => [o.yard.id, o])), [occupancy])

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف الساحة "${name}"؟`)) {
      deleteYard(id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
        <button type="button" className="btn-secondary mt-4" onClick={() => refetch()}>
          {t('إعادة المحاولة')}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-bold text-slate-900">{t('الساحات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('ساحات التخزين ومواقعها ونسبة إشغالها')}
            {!isLoading && (
              <span className="text-slate-400">
                {' · '}
                <span className="tabular-nums">{total}</span> {t('ساحة')}
              </span>
            )}
          </p>
        </div>
        <Can permission="yards.store">
          <Link to="/yards/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            {t('إضافة ساحة')}
          </Link>
        </Can>
      </div>

      <div className="card flex flex-wrap items-center gap-3 px-4 py-3">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث بالاسم أو الرمز...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="inline-flex rounded-lg bg-navy-50 p-1" role="radiogroup" aria-label={t('الحالة')}>
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              role="radio"
              aria-checked={activeFilter === filter.value}
              onClick={() => {
                setActiveFilter(filter.value)
                setPage(1)
              }}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                activeFilter === filter.value
                  ? 'bg-white text-navy-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              )}
            >
              {t(filter.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 2: 'lg', 4: 'lg', 5: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الساحة')}</th>
                <th className="table-header-cell">{t('المدينة')}</th>
                <th className="table-header-cell min-w-[180px]">{t('الإشغال')}</th>
                <th className="table-header-cell text-center">{t('المواقع')}</th>
                <th className="table-header-cell text-center">{t('السعة')}</th>
                <th className="table-header-cell text-center">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={COLS} />
              ) : yards.length === 0 ? (
                <EmptyState
                  title={t('لا توجد ساحات')}
                  description={search ? t('لا توجد نتائج مطابقة للبحث') : t('أضف ساحة تخزين جديدة للبدء')}
                  icon={Warehouse}
                  colSpan={COLS}
                  action={search ? undefined : { label: t('إضافة ساحة جديدة'), onClick: () => navigate('/yards/new') }}
                />
              ) : (
                yards.map((yard) => {
                  const occ = occupancyById.get(yard.id)
                  const percent = occ ? occupancyPercent(occ.occupiedCount, occ.usableCount) : 0
                  const cityName =
                    yard.city?.name_ar ?? yard.city?.name ?? (yard.city_id ? cityNameById.get(yard.city_id) : null)

                  return (
                    <tr key={yard.id} className="table-row">
                      <td className="table-cell">
                        <Link to={`/yards/${yard.id}`} className="group block min-w-0">
                          <span className="block truncate font-medium text-slate-800 group-hover:text-navy-700 group-hover:underline">
                            {getYardDisplayName(yard)}
                          </span>
                          <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono" dir="ltr">
                              {yard.code}
                            </span>
                            {yard.name_en && (
                              <span className="truncate" dir="ltr">
                                {yard.name_en}
                              </span>
                            )}
                          </span>
                        </Link>
                      </td>
                      <td className="table-cell text-slate-600">
                        {cityName ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {cityName}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        {occupancyLoading || !occ ? (
                          <span className="block h-2 w-full animate-pulse rounded-full bg-navy-100" />
                        ) : occ.totalCount === 0 ? (
                          <span className="text-xs text-slate-400">{t('لا توجد مواقع')}</span>
                        ) : (
                          <div className="flex items-center gap-3">
                            <OccupancyBar counts={occ.counts} total={occ.totalCount} className="flex-1" />
                            <span className="w-10 shrink-0 text-end text-xs font-semibold text-navy-700 tabular-nums">
                              {percent}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="table-cell text-center text-slate-600 tabular-nums">
                        {occ && !occupancyLoading ? (
                          <span title={`${occ.occupiedCount} ${t('مشغول')} · ${occ.emptyCount} ${t('متاح')}`}>
                            {occ.occupiedCount}/{occ.totalCount}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="table-cell text-center text-slate-600 tabular-nums">
                        {yard.capacity ?? <span className="text-slate-400">—</span>}
                      </td>
                      <td className="table-cell text-center">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-medium',
                            yard.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          )}
                        >
                          {yard.is_active ? t('نشط') : t('غير نشط')}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Can permission="yards.show">
                            <Link
                              to={`/yards/${yard.id}`}
                              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                              title={t('عرض')}
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Can>
                          <Can permission="yards.update">
                            <Link
                              to={`/yards/${yard.id}/edit`}
                              className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"
                              title={t('تعديل')}
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Can>
                          <Can permission="yards.destroy">
                            <button
                              type="button"
                              onClick={() => handleDelete(yard.id, yard.name_ar)}
                              className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                              title={t('حذف')}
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

      {!isLoading && yards.length > 0 && <Pagination meta={data?.meta} onPageChange={setPage} />}
    </div>
  )
}
