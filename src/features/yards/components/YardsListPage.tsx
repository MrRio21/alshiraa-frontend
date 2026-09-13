import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, Warehouse } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useYards, useDeleteYard } from '../hooks/useYards'
import { getYardDisplayName } from '../types/yard.type'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useCities } from '@/features/cities/hooks/useCities'
import { t } from '@/i18n/t'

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
  const { data: citiesData } = useCities({ per_page: 200, status: 'all' })
  const cities = getPaginatedItems(citiesData)
  const cityNameById = useMemo(
    () => new Map(cities.map((city) => [city.id, city.name_ar || city.name])),
    [cities]
  )

  const yards = getPaginatedItems(data)
  const total = getTotalCount(data)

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
    <div className="space-y-6 animate-slide-up">
      <div className="list-page-header">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('الساحات')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة ساحات التخزين —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="yards.store">
          <Link to="/yards/new">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('إضافة ساحة')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap gap-3">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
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
        <select
          className="input w-full min-w-0 sm:w-auto"
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">{t('كل الحالات')}</option>
          <option value="active">{t('نشط')}</option>
          <option value="inactive">{t('غير نشط')}</option>
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 3: 'lg', 4: 'lg', 5: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الرمز')}</th>
                <th className="table-header-cell">{t('الاسم بالعربية')}</th>
                <th className="table-header-cell">{t('الاسم بالإنجليزية')}</th>
                <th className="table-header-cell">{t('المدينة')}</th>
                <th className="table-header-cell text-center">{t('السعة')}</th>
                <th className="table-header-cell text-center">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : yards.length === 0 ? (
                <EmptyState
                  title={t('لا توجد ساحات')}
                  description={t('أضف ساحة تخزين جديدة للبدء')}
                  icon={Warehouse}
                  colSpan={7}
                  action={{
                    label: t('إضافة ساحة جديدة'),
                    onClick: () => navigate('/yards/new'),
                  }}
                />
              ) : (
                yards.map((yard) => (
                  <tr key={yard.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {yard.code}
                    </td>
                    <td className="table-cell font-medium">{getYardDisplayName(yard)}</td>
                    <td className="table-cell text-slate-600" dir="ltr">
                      {yard.name_en || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="table-cell text-slate-600">
                      {yard.city?.name_ar ??
                        yard.city?.name ??
                        (yard.city_id ? cityNameById.get(yard.city_id) : null) ?? (
                          <span className="text-slate-400">—</span>
                        )}
                    </td>
                    <td className="table-cell text-center text-slate-600">
                      {yard.capacity ?? <span className="text-slate-400">—</span>}
                    </td>
                    <td className="table-cell text-center">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          yard.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {yard.is_active ? t('نشط') : t('غير نشط')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="yards.show">
                          <Link to={`/yards/${yard.id}`}>
                            <button
                              type="button"
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                              title={t('عرض')}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="yards.update">
                          <Link to={`/yards/${yard.id}/edit`}>
                            <button
                              type="button"
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                              title={t('تعديل')}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="yards.destroy">
                          <button
                            type="button"
                            onClick={() => handleDelete(yard.id, yard.name_ar)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                            title={t('حذف')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && yards.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
