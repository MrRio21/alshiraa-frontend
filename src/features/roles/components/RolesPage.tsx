import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, ShieldCheck } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useRoles, useDeleteRole } from '../hooks/useRoles'
import { isSystemRole } from '../types/role.types'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import { MANAGEMENT_ACCESS_CONTROL_VIEW } from '@/features/management/constants/permissions'
import type { Role } from '../types/role.types'
import { t } from '@/i18n/t'

export function RolesPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const { data, isLoading, error } = useRoles({ page, per_page: 10, search: search || undefined })
  const { mutate: deleteRole } = useDeleteRole()

  const roles = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (role: Role) => {
    const warning = isSystemRole(role.name)
      ? `"${role.name}" دور نظام أساسي. حذفه قد يؤثر على المستخدمين المرتبطين به وعلى صلاحيات التشغيل. هل أنت متأكد من الاستمرار؟`
      : `هل أنت متأكد من حذف الدور "${role.name}"؟ سيؤثر ذلك على المستخدمين المرتبطين بهذا الدور.`
    if (confirm(warning)) {
      deleteRole(role.id)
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
          <h1 className="text-xl font-bold text-slate-800">{t('الأدوار والصلاحيات')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة الأدوار وصلاحيات الوصول —')} {total}  {t('دور')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Can permission={MANAGEMENT_ACCESS_CONTROL_VIEW}>
            <Link to="/management/access-control?tab=compare">
              <button type="button" className="btn-secondary">
                
                {t('مقارنة الأدوار')}
              </button>
            </Link>
          </Can>
          <Can permission="roles.store">
            <Link to="/roles/create">
              <button type="button" className="btn-primary">
                <Plus className="w-4 h-4" />
                
                {t('إضافة دور')}
              </button>
            </Link>
          </Can>
        </div>
      </div>

      <div className="card px-4 py-3">
        <div className="list-filter-search max-w-md">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث باسم الدور...')}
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
          <table className={`w-full table-sticky-actions ${hideCols({ 1: 'lg', 4: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell w-16">#</th>
                <th className="table-header-cell">{t('اسم الدور')}</th>
                <th className="table-header-cell">{t('عدد الصلاحيات')}</th>
                <th className="table-header-cell">{t('ملخص الصلاحيات')}</th>
                <th className="table-header-cell w-36">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : roles.length === 0 ? (
                <EmptyState
                  title={t('لا توجد أدوار')}
                  description={t('أضف دوراً جديداً للبدء')}
                  icon={ShieldCheck}
                  colSpan={5}
                  action={
                    hasPermission('roles.store')
                      ? { label: t('إضافة دور'), onClick: () => navigate('/roles/create') }
                      : undefined
                  }
                />
              ) : (
                roles.map((role) => (
                  <tr key={role.id} className="table-row">
                    <td className="table-cell font-mono text-sm text-slate-500">{role.id}</td>
                    <td className="table-cell font-medium">
                      <div className="flex items-center gap-2">
                        {role.name}
                        {isSystemRole(role.name) && (
                          <span className="text-[10px] bg-navy-700/10 text-navy-700 px-1.5 py-0.5 rounded font-medium">
                            
                            {t('دور نظام')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="table-cell text-sm text-slate-600">
                      {role.permissions.length}
                    </td>
                    <td className="table-cell">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {role.permissions.slice(0, 3).map((p) => (
                          <span
                            key={p.id}
                            className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded"
                            dir="ltr"
                          >
                            {p.name}
                          </span>
                        ))}
                        {role.permissions.length > 3 && (
                          <span className="text-xs text-slate-400">
                            +{role.permissions.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="roles.show">
                          <Link to={`/roles/${role.id}`}>
                            <button
                              type="button"
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                              title={t('عرض')}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="roles.update">
                          <Link to={`/roles/${role.id}/edit`}>
                            <button
                              type="button"
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                              title={t('تعديل')}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="roles.destroy">
                          <button
                            type="button"
                            onClick={() => handleDelete(role)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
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

      {!isLoading && roles.length > 0 && <Pagination meta={data?.meta} onPageChange={setPage} />}
    </div>
  )
}
