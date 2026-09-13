import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Paperclip } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import {
  useAttachmentNames,
  useDeleteAttachmentName,
} from '../hooks/useAttachmentNames'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { EnglishNameCell } from '@/components/shared/EnglishNameCell'
import { hideCols } from '@/components/shared/listTableVisibility'
import { t } from '@/i18n/t'

export function AttachmentNamesListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useAttachmentNames({
    page,
    per_page: 10,
    search: search || undefined,
  })
  const { mutate: deleteName } = useDeleteAttachmentName()

  const names = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف "${name}"؟`)) {
      deleteName(id)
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
    <div className="space-y-6 animate-slide-up">
      <div className="list-page-header">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('أسماء المرفقات')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            
            {t('فهرس أنواع المرفقات للشحنات —')} {total}  {t('سجل')}
          </p>
        </div>
        <Link to="/attachment-names/create">
          <button type="button" className="btn-primary">
            <Plus className="w-4 h-4" />
            
            {t('إضافة جديد')}
          </button>
        </Link>
      </div>

      <div className="card px-4 py-3">
        <div className="list-filter-search max-w-md">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث بالاسم...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 2: 'lg' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الاسم بالعربية')}</th>
                <th className="table-header-cell">{t('الاسم بالإنجليزي')}</th>
                <th className="table-header-cell">{t('مطلوب؟')}</th>
                <th className="table-header-cell w-24">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={4} />
              ) : names.length === 0 ? (
                <EmptyState
                  title={t('لا توجد أنواع مرفقات')}
                  description={t('أضف نوع مرفق جديد للاستخدام في الشحنات')}
                  icon={Paperclip}
                  colSpan={4}
                  action={{
                    label: t('إضافة نوع'),
                    onClick: () => navigate('/attachment-names/create'),
                  }}
                />
              ) : (
                names.map((item) => (
                  <tr key={item.id} className="table-row">
                    <td className="table-cell font-medium">{item.name_ar}</td>
                    <td className="table-cell">
                      <EnglishNameCell value={item.name_en} />
                    </td>
                    <td className="table-cell">
                      {item.is_required ? (
                        <span className="badge badge-warning">{t('مطلوب')}</span>
                      ) : (
                        <span className="badge badge-secondary">{t('اختياري')}</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Link to={`/attachment-names/${item.id}/edit`}>
                          <button
                            type="button"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title={t('تعديل')}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.name_ar)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title={t('حذف')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && names.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
