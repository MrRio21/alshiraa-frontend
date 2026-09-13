import { useState } from 'react'
import { Plus, Download, Search, Truck } from 'lucide-react'
import { useDrivers } from '../hooks/useDrivers'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

function driverStatusVariant(status: string): 'success' | 'info' | 'neutral' {
  if (status === 'active') return 'success'
  if (status === 'on_trip') return 'info'
  return 'neutral'
}

function driverStatusLabel(status: string): string {
  if (status === 'active') return t('متاح')
  if (status === 'on_trip') return t('في رحلة')
  return t('غير متاح')
}

export function DriversPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useDrivers(page)

  const drivers = getPaginatedItems(data)
  const total = getTotalCount(data)

  const filteredDrivers = search
    ? drivers.filter(
        (d) =>
          d.name.includes(search) ||
          d.phone.includes(search) ||
          d.license_number.includes(search)
      )
    : drivers

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        
        {t('حدث خطأ في تحميل البيانات')}
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('إدارة السائقين')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('عدد النتائج:')} {total}  {t('سجل')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-secondary btn-sm">
            <Download className="w-4 h-4" />
            
            {t('تصدير')}
          </button>
          <button type="button" className="btn-primary">
            <Plus className="w-4 h-4" />
            
            {t('إضافة جديد')}
          </button>
        </div>
      </div>

      <div className="card px-4 py-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('بحث...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('الهاتف')}</th>
                <th className="table-header-cell">{t('رقم الرخصة')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-12" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={4} />
              ) : filteredDrivers.length === 0 ? (
                <EmptyState title={t('لا يوجد سائقون')} icon={Truck} colSpan={5} />
              ) : (
                filteredDrivers.map((driver) => (
                  <tr key={driver.id} className="table-row">
                    <td className="table-cell">{driver.name}</td>
                    <td className="table-cell">{driver.phone}</td>
                    <td className="table-cell mono text-xs">{driver.license_number}</td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={driverStatusVariant(driver.status)}
                        label={driverStatusLabel(driver.status)}
                      />
                    </td>
                    <td className="table-cell w-12" />
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && filteredDrivers.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
