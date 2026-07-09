import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Warehouse } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useTerminals } from '@/features/master-data/hooks/useTerminals'
import { useDeleteTerminal } from '@/features/master-data/hooks/useTerminals'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EnglishNameCell } from '@/components/shared/EnglishNameCell'
import {
  getPortFacilityType,
  getPortFacilityIcon,
  getPortFacilityLabel,
} from '@/features/ports/utils/portFacilityType'

export function TerminalsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useTerminals({
    page,
    per_page: 10,
    search: search || undefined,
  })
  const { mutate: deleteTerminal } = useDeleteTerminal()

  const terminals = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف "${name}"؟`)) {
      deleteTerminal(id)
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
          <h1 className="text-xl font-bold text-slate-800">المحطات (البوابات)</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            إدارة محطات التفريغ والتخزين — {total} سجل
          </p>
        </div>
        <Link to="/terminals/create">
          <button type="button" className="btn-primary">
            <Plus className="w-4 h-4" />
            محطة جديدة
          </button>
        </Link>
      </div>

      <div className="card px-4 py-3">
        <div className="relative max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="البحث بالكود أو الاسم..."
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
                <th className="table-header-cell">النوع</th>
                <th className="table-header-cell">الكود</th>
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">الاسم بالإنجليزي</th>
                <th className="table-header-cell">الميناء التابع</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell w-24">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : terminals.length === 0 ? (
                <EmptyState
                  title="لا توجد محطات"
                  description="أضف محطة جديدة مرتبطة بميناء"
                  icon={Warehouse}
                  colSpan={7}
                  action={{
                    label: 'إضافة محطة',
                    onClick: () => navigate('/terminals/create'),
                  }}
                />
              ) : (
                terminals.map((terminal) => {
                  const portRef = terminal.port
                  const facilityType = portRef
                    ? getPortFacilityType(portRef)
                    : 'sea'
                  const FacilityIcon = getPortFacilityIcon(facilityType)
                  return (
                    <tr key={terminal.id} className="table-row">
                      <td className="table-cell align-middle">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                              facilityType === 'air' ? 'bg-sky-50' : 'bg-blue-50'
                            }`}
                          >
                            <FacilityIcon
                              className={`h-4 w-4 ${
                                facilityType === 'air' ? 'text-sky-600' : 'text-blue-600'
                              }`}
                            />
                          </div>
                          <span className="text-xs text-slate-500">
                            {getPortFacilityLabel(facilityType)}
                          </span>
                        </div>
                      </td>
                      <td className="table-cell align-middle mono text-sm font-medium">
                        {terminal.code || '—'}
                      </td>
                      <td className="table-cell align-middle font-medium">{terminal.name_ar}</td>
                      <td className="table-cell align-middle">
                        <EnglishNameCell value={terminal.name_en} />
                      </td>
                      <td className="table-cell align-middle text-sm">
                        {terminal.port ? (
                          <div>
                            <span className="font-medium">{terminal.port.name_ar}</span>
                            {terminal.port.code && (
                              <span className="text-xs text-slate-400 mr-2 mono">
                                ({terminal.port.code})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="table-cell align-middle">
                        <StatusBadge
                          variant={terminal.status === 1 ? 'success' : 'danger'}
                          label={terminal.status === 1 ? 'نشط' : 'غير نشط'}
                        />
                      </td>
                      <td className="table-cell align-middle">
                        <div className="flex items-center gap-1">
                          <Link to={`/terminals/${terminal.id}/edit`}>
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
                            onClick={() => handleDelete(terminal.id, terminal.name_ar)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title="حذف"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      {!isLoading && terminals.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
