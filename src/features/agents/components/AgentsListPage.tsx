import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  UserCheck,
  Percent,
  Phone,
  Mail,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useAgents } from '../hooks/useAgents'
import { useDeleteAgent } from '../hooks/useDeleteAgent'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'

export function AgentsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useAgents({
    page,
    per_page: 10,
    search: search || undefined,
  })
  const { mutate: deleteAgent } = useDeleteAgent()

  const agents = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف الوكيل "${name}"؟`)) {
      deleteAgent(id)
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
          <h1 className="text-xl font-bold text-slate-800">إدارة الوكلاء</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            إدارة وكلاء العملاء والعمولات — {total} سجل
          </p>
        </div>
        <Link to="/agents/create">
          <button type="button" className="btn-primary">
            <Plus className="w-4 h-4" />
            وكيل جديد
          </button>
        </Link>
      </div>

      <div className="card px-4 py-3">
        <div className="relative max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="البحث في الوكلاء..."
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
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">التواصل</th>
                <th className="table-header-cell">العمولة</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell w-28">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : agents.length === 0 ? (
                <EmptyState
                  title="لا يوجد وكلاء"
                  description="أضف وكيلاً جديداً لبدء إدارة العمولات"
                  icon={UserCheck}
                  colSpan={5}
                  action={{
                    label: 'إضافة وكيل جديد',
                    onClick: () => navigate('/agents/create'),
                  }}
                />
              ) : (
                agents.map((agent) => (
                  <tr key={agent.id} className="table-row">
                    <td className="table-cell align-top">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-navy-50 flex items-center justify-center flex-shrink-0">
                          <UserCheck className="h-4 w-4 text-navy-700" />
                        </div>
                        <div>
                          <p className="font-medium">{agent.name_ar}</p>
                          <p className="text-xs text-slate-500" dir="ltr">
                            {agent.name_en}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell align-top">
                      <div className="space-y-1.5 text-sm">
                        {agent.phone ? (
                          <div className="flex items-center gap-2" dir="ltr">
                            <Phone className="h-3 w-3 text-slate-400 flex-shrink-0" />
                            {agent.phone}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {agent.email && (
                          <div className="flex items-center gap-2" dir="ltr">
                            <Mail className="h-3 w-3 text-slate-400 flex-shrink-0" />
                            {agent.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="table-cell align-top">
                      {agent.commission_rate != null ? (
                        <div className="flex items-center gap-2">
                          <Percent className="h-4 w-4 text-green-600" />
                          <span className="font-medium text-green-600">
                            {agent.commission_rate}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="table-cell align-top">
                      <StatusBadge
                        variant={agent.status === 1 ? 'success' : 'danger'}
                        label={agent.status === 1 ? 'نشط' : 'غير نشط'}
                      />
                    </td>
                    <td className="table-cell align-top">
                      <div className="flex items-center gap-1">
                        <Link to={`/agents/${agent.id}`}>
                          <button
                            type="button"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                            title="عرض"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </Link>
                        <Link to={`/agents/${agent.id}/edit`}>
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
                          onClick={() => handleDelete(agent.id, agent.name_ar)}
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

      {!isLoading && agents.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
