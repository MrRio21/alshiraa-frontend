import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, Handshake } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useBrokers, useDeleteBroker } from '../hooks/useBrokers'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ActiveStatusFilter, type ActiveStatusFilterValue } from '@/components/shared/ActiveStatusFilter'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'

export function BrokersListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ActiveStatusFilterValue>('all')
  const { data, isLoading, error } = useBrokers({
    page,
    per_page: 10,
    search: search || undefined,
    status,
  })
  const { mutate: deleteBroker } = useDeleteBroker()
  const brokers = getPaginatedItems(data)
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
          <h1 className="text-xl font-bold text-slate-800">{t('الوسطاء')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('إدارة الوسطاء —')} {total} {t('سجل')}
          </p>
        </div>
        <Can permission="brokers.store">
          <Link to="/brokers/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              {t('إضافة وسيط')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap gap-3 items-center">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث في الوسطاء...')}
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
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 4: 'lg' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('الهاتف')}</th>
                <th className="table-header-cell">{t('النسبة %')}</th>
                <th className="table-header-cell">{t('العنوان')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={6} />
              ) : brokers.length === 0 ? (
                <EmptyState
                  title={t('لا يوجد وسطاء')}
                  description={t('أضف وسيطاً للبدء')}
                  icon={Handshake}
                  colSpan={6}
                  action={{
                    label: t('إضافة وسيط'),
                    onClick: () => navigate('/brokers/create'),
                  }}
                />
              ) : (
                brokers.map((broker) => {
                  const active = isEntityActive(broker)
                  return (
                    <tr key={broker.id} className="table-row">
                      <td className="table-cell">
                        <div className="font-medium">{localizedName(broker)}</div>
                        {broker.name_en && (
                          <div className="text-xs text-slate-400" dir="ltr">
                            {broker.name_en}
                          </div>
                        )}
                      </td>
                      <td className="table-cell" dir="ltr">
                        {broker.phone ?? '—'}
                      </td>
                      <td className="table-cell" dir="ltr">
                        {broker.percentage == null || broker.percentage === ''
                          ? '—'
                          : `${Number(broker.percentage)}%`}
                      </td>
                      <td className="table-cell">
                        {broker.address?.trim() ? broker.address : '—'}
                      </td>
                      <td className="table-cell">
                        <StatusBadge
                          variant={active ? 'success' : 'danger'}
                          label={active ? t('نشط') : t('غير نشط')}
                        />
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Can permission="brokers.show">
                            <Link to={`/brokers/${broker.id}`}>
                              <button
                                type="button"
                                className="p-1.5 text-slate-600 hover:bg-slate-50 rounded-md"
                                title={t('عرض')}
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                          <Can permission="brokers.update">
                            <Link to={`/brokers/${broker.id}/edit`}>
                              <button
                                type="button"
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                                title={t('تعديل')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                          <Can permission="brokers.destroy">
                            <button
                              type="button"
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                              title={t('حذف')}
                              onClick={() => {
                                if (confirm(t('حذف الوسيط "{{name}}"؟', { name: broker.name_ar }))) {
                                  deleteBroker(broker.id)
                                }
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

      {!isLoading && brokers.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
