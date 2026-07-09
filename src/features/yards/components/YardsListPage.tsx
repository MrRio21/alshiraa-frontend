import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, Warehouse } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useYards } from '../hooks/useYards'
import { useDeleteYard } from '../hooks/useDeleteYard'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'

export function YardsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const { data, isLoading, error } = useYards({
    page,
    per_page: 10,
    search: search || undefined,
  })
  const { mutate: deleteYard } = useDeleteYard()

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
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">الساحات</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة ساحات التخزين — {total} سجل</p>
        </div>
        <Link to="/yards/new">
          <button type="button" className="btn-primary">
            <Plus className="w-4 h-4" />
            إضافة ساحة
          </button>
        </Link>
      </div>

      <div className="card px-4 py-3">
        <div className="relative max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="البحث بالاسم أو الموقع..."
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
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell w-16">#</th>
                <th className="table-header-cell">الاسم بالعربية</th>
                <th className="table-header-cell">الاسم بالإنجليزية</th>
                <th className="table-header-cell">الموقع</th>
                <th className="table-header-cell text-center">السعة</th>
                <th className="table-header-cell w-28">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={6} />
              ) : yards.length === 0 ? (
                <EmptyState
                  title="لا توجد ساحات"
                  description="أضف ساحة تخزين جديدة للبدء"
                  icon={Warehouse}
                  colSpan={6}
                  action={{
                    label: 'إضافة ساحة جديدة',
                    onClick: () => navigate('/yards/new'),
                  }}
                />
              ) : (
                yards.map((yard) => (
                  <tr key={yard.id} className="table-row">
                    <td className="table-cell font-mono text-sm text-slate-500">{yard.id}</td>
                    <td className="table-cell font-medium">{yard.name_ar}</td>
                    <td className="table-cell">
                      {yard.name_en ? (
                        <span dir="ltr" className="text-slate-600">
                          {yard.name_en}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="table-cell text-slate-600">
                      {yard.location || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="table-cell text-center">
                      <span className="font-medium text-navy-700">{yard.capacity}</span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Link to={`/yards/${yard.id}`}>
                          <button
                            type="button"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                            title="عرض"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </Link>
                        <Link to={`/yards/${yard.id}/edit`}>
                          <button
                            type="button"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title="تعديل"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(yard.id, yard.name_ar)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="حذف"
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

      {!isLoading && yards.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
