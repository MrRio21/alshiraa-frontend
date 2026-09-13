import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Power, Building2 } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useChangeDepartmentStatus, useDepartments } from '../hooks/useDepartments'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import type { Department } from '../types/department.type'
import { t } from '@/i18n/t'

const STATUS_FILTERS = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'active', label: 'النشطة' },
  { value: 'inactive', label: 'غير النشطة' },
] as const

export function DepartmentsListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')

  const { data, isLoading, error } = useDepartments({
    page,
    per_page: 10,
    search: search || undefined,
    status,
  })
  const { mutate: changeStatus, isPending: isChangingStatus } = useChangeDepartmentStatus()
  const departments = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleToggleStatus = (department: Department) => {
    const next = !department.is_active
    const verb = next ? t('تفعيل') : t('إيقاف')
    if (confirm(`هل تريد ${verb} القسم "${department.name_ar}"؟`)) {
      changeStatus({ id: department.id, data: { is_active: next } })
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
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('إدارة الأقسام')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة الأقسام التنظيمية —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="departments.store">
          <Link to="/departments/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('إضافة قسم جديد')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث بالكود أو الاسم...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input w-full min-w-0 sm:max-w-[180px]"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          {STATUS_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {t(f.label)}
            </option>
          ))}
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 2: 'lg', 3: 'lg' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الاسم بالعربية')}</th>
                <th className="table-header-cell">{t('الاسم بالإنجليزية')}</th>
                <th className="table-header-cell">{t('الكود')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : departments.length === 0 ? (
                <EmptyState
                  title={t('لا توجد أقسام')}
                  description={t('أضف قسماً جديداً للبدء')}
                  icon={Building2}
                  colSpan={5}
                  action={
                    hasPermission('departments.store')
                      ? { label: t('إضافة قسم جديد'), onClick: () => navigate('/departments/create') }
                      : undefined
                  }
                />
              ) : (
                departments.map((department) => (
                  <tr key={department.id} className="table-row">
                    <td className="table-cell font-medium">{department.name_ar}</td>
                    <td className="table-cell text-slate-600" dir="ltr">
                      {department.name_en}
                    </td>
                    <td className="table-cell font-mono text-sm">{department.code}</td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={department.is_active ? 'success' : 'danger'}
                        label={department.is_active ? t('نشط') : t('غير نشط')}
                      />
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can allOf={['departments.show', 'departments.update']}>
                          <Link to={`/departments/${department.id}/edit`}>
                            <button
                              type="button"
                              className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"
                              title={t('تعديل')}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="departments.change-status">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(department)}
                            disabled={isChangingStatus}
                            className="rounded-md p-1.5 text-amber-600 hover:bg-amber-50 disabled:opacity-50"
                            title={department.is_active ? t('إيقاف القسم') : t('تفعيل القسم')}
                          >
                            <Power className="h-4 w-4" />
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

      {!isLoading && departments.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
