import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Eye, Trash2, ClipboardList } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useYardEntries, useDeleteYardEntry } from '../hooks/useYardEntries'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { getEntrySlot } from '../types/yardEntry.type'
import {
  ENTRY_TYPE_LABELS,
  ENTRY_STATUS_LABELS,
  ENTRY_STATUS_COLORS,
  ENTRY_TYPES,
  ENTRY_STATUSES,
  type YardEntryStatus,
  type YardEntryType,
} from '../types/yardEntry.type'

const selectClassName = 'border rounded-md px-3 py-2 text-sm bg-background h-9'

export function YardEntriesListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('')

  const { data, isLoading, error } = useYardEntries({
    page,
    per_page: 10,
    search: search || undefined,
    status: statusFilter !== '' ? (statusFilter as YardEntryStatus) : undefined,
    entry_type: typeFilter !== '' ? (typeFilter as YardEntryType) : undefined,
  })
  const { mutate: deleteEntry } = useDeleteYardEntry()

  const entries = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (id: number, ref: string) => {
    if (confirm(`هل أنت متأكد من حذف السجل "${ref}"؟`)) {
      deleteEntry({ id })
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
          <h1 className="text-xl font-bold text-slate-800">سجلات الدخول</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة عمليات الدخول والخروج — {total} سجل</p>
        </div>
        <div className="flex items-center gap-2">
          <Can permission="yard-entries.store">
            <Link to="/yards/inbound">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
              >
                دخول دفعة
              </button>
            </Link>
          </Can>
          <Can permission="yard-exits.store">
            <Link to="/yards/outbound">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
              >
                تسجيل خروج
              </button>
            </Link>
          </Can>
          <Can permission="yard-entries.store">
            <Link to="/yard-entries/new">
              <button type="button" className="btn-primary">
                <Plus className="w-4 h-4" />
                تسجيل دخول جديد
              </button>
            </Link>
          </Can>
        </div>
      </div>

      <div className="card px-4 py-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="input pr-9 h-9 text-sm"
              placeholder="البحث برقم السجل..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <select
            className={selectClassName}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">كل الحالات</option>
            {ENTRY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ENTRY_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
          <select
            className={selectClassName}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">كل الأنواع</option>
            {ENTRY_TYPES.map((type) => (
              <option key={type} value={type}>
                {ENTRY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell w-16">#</th>
                <th className="table-header-cell">رقم السجل</th>
                <th className="table-header-cell">النوع</th>
                <th className="table-header-cell">الموقع</th>
                <th className="table-header-cell">العميل</th>
                <th className="table-header-cell">تاريخ الدخول</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell w-24">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : entries.length === 0 ? (
                <EmptyState
                  title="لا توجد سجلات دخول"
                  description="سجّل أول عملية دخول للبدء"
                  icon={ClipboardList}
                  colSpan={8}
                  action={{
                    label: 'تسجيل دخول جديد',
                    onClick: () => navigate('/yard-entries/new'),
                  }}
                />
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="table-row">
                    <td className="table-cell font-mono text-sm text-slate-500">{entry.id}</td>
                    <td className="table-cell font-mono font-medium" dir="ltr">
                      {entry.entry_number}
                    </td>
                    <td className="table-cell text-slate-600">
                      {ENTRY_TYPE_LABELS[entry.entry_type as YardEntryType]}
                    </td>
                    <td className="table-cell font-mono text-sm text-slate-600" dir="ltr">
                      {getEntrySlot(entry)?.slot_code ?? `#${entry.yard_slot_id}`}
                    </td>
                    <td className="table-cell text-slate-600">
                      {entry.client?.name_ar ?? entry.client?.name ?? `#${entry.client_id}`}
                    </td>
                    <td className="table-cell text-sm text-slate-600" dir="ltr">
                      {new Date(entry.entered_at).toLocaleDateString('ar-SA')}
                    </td>
                    <td className="table-cell">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${ENTRY_STATUS_COLORS[entry.status as YardEntryStatus]}`}
                      >
                        {ENTRY_STATUS_LABELS[entry.status as YardEntryStatus]}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="yard-entries.show">
                          <Link to={`/yard-entries/${entry.id}`}>
                            <button
                              type="button"
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                              title="عرض"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="yard-entries.destroy">
                          <button
                            type="button"
                            onClick={() => handleDelete(entry.id, entry.entry_number)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title="حذف"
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

      {!isLoading && entries.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
