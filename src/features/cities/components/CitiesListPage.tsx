import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, MapPin } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useCities, useDeleteCity } from '../hooks/useCities'
import { useCountries } from '@/features/countries/hooks/useCountries'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ActiveStatusFilter, type ActiveStatusFilterValue } from '@/components/shared/ActiveStatusFilter'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { t } from '@/i18n/t'

export function CitiesListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [countryId, setCountryId] = useState<number | null>(null)
  const [status, setStatus] = useState<ActiveStatusFilterValue>('all')
  const { data, isLoading, error } = useCities({
    page,
    per_page: 10,
    search: search || undefined,
    country_id: countryId ?? undefined,
    status,
  })
  const { data: countriesData } = useCountries({ per_page: 100, status: 'active' })
  const countries = getPaginatedItems(countriesData)
  const { mutate: deleteCity } = useDeleteCity()
  const cities = getPaginatedItems(data)
  const total = getTotalCount(data)

  const countryName = (id: number) =>
    countries.find((c) => c.id === id)?.name_ar ?? `#${id}`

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
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">{t('المدن')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة المدن —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="cities.store">
          <Link to="/cities/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('إضافة مدينة')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card flex flex-col gap-3 px-4 py-3 sm:flex-row">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input w-full pe-9"
            placeholder={t('البحث بالاسم أو الرمز...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="max-w-none w-full min-w-0 sm:max-w-xs flex-1">
          <CountrySelect
            value={countryId}
            onChange={(id) => {
              setCountryId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel={t('كل الدول')}
          />
        </div>
        <ActiveStatusFilter
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
        />
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 3: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الكود')}</th>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('الدولة')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : cities.length === 0 ? (
                <EmptyState
                  title={t('لا توجد مدن')}
                  description={t('أضف مدينة جديدة للبدء')}
                  icon={MapPin}
                  colSpan={5}
                  action={{
                    label: t('إضافة مدينة'),
                    onClick: () => navigate('/cities/create'),
                  }}
                />
              ) : (
                cities.map((city) => (
                  <tr key={city.id} className="table-row">
                    <td className="table-cell font-mono text-sm">{city.code ?? '—'}</td>
                    <td className="table-cell">
                      <div className="font-medium">{city.name || city.name_ar}</div>
                      {city.name_en && (
                        <div className="text-xs text-slate-400" dir="ltr">
                          {city.name_en}
                        </div>
                      )}
                    </td>
                    <td className="table-cell">
                      {city.country?.name_ar ?? countryName(city.country_id)}
                    </td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={city.is_active ? 'success' : 'danger'}
                        label={city.is_active ? t('نشط') : t('غير نشط')}
                      />
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="cities.update">
                          <Link to={`/cities/${city.id}/edit`}>
                            <button
                              type="button"
                              className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"
                              title={t('تعديل')}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="cities.destroy">
                          <button
                            type="button"
                            className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                            title={t('حذف')}
                            onClick={() => {
                              if (confirm(`حذف المدينة "${city.name_ar}"؟`)) {
                                deleteCity(city.id)
                              }
                            }}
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

      {!isLoading && cities.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
