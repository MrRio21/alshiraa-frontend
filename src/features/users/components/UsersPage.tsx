import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Pencil, Eye, UserCog, ShieldCheck, Power } from 'lucide-react'
import { UserDeleteControl } from './UserDeleteControl'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useUsers, useChangeUserStatus, useDeleteUser } from '../hooks/useUsers'
import { UserRoleBadges } from './UserRoleBadges'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { getDepartmentDisplayName } from '@/features/departments/utils/departmentLabels'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import type { User } from '../types/user.types'

const STATUS_FILTERS = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'active', label: 'نشط' },
  { value: 'inactive', label: 'غير نشط' },
] as const

export function UsersPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const currentUserId = useAuthStore((s) => s.user?.id)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const initialStatus = searchParams.get('status') ?? 'all'
  const [status, setStatus] = useState<string>(
    STATUS_FILTERS.some((f) => f.value === initialStatus) ? initialStatus : 'all'
  )

  const { data, isLoading, error } = useUsers({
    user_type: 'employee',
    page,
    per_page: 10,
    search: search || undefined,
    status,
  })
  const { mutate: changeStatus, isPending: isChangingStatus } = useChangeUserStatus()
  const { mutate: deleteUser } = useDeleteUser()

  const users = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleToggleStatus = (user: User) => {
    const nextStatus = user.status === 1 ? 0 : 1
    const verb = nextStatus === 1 ? 'تفعيل' : 'إيقاف'
    if (confirm(`هل تريد ${verb} حساب "${user.name}"؟`)) {
      changeStatus({ id: user.id, data: { status: nextStatus } })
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
      <div className="list-page-header">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">المستخدمون</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة حسابات الموظفين — {total} مستخدم</p>
        </div>
        <Can permission="auth.register">
          <Link to="/users/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              إضافة مستخدم
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="list-filter-search">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="البحث بالاسم أو البريد الإلكتروني..."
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
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 1: 'lg', 3: 'lg', 4: 'lg', 6: 'xl', 7: 'xl' })}`} dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell w-16">#</th>
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">البريد الإلكتروني</th>
                <th className="table-header-cell">القسم</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell">الأدوار</th>
                <th className="table-header-cell">تاريخ الإنشاء</th>
                <th className="table-header-cell w-40">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : users.length === 0 ? (
                <EmptyState
                  title="لا يوجد مستخدمون"
                  description="أضف مستخدماً جديداً للبدء"
                  icon={UserCog}
                  colSpan={8}
                  action={
                    hasPermission('auth.register')
                      ? { label: 'إضافة مستخدم', onClick: () => navigate('/users/create') }
                      : undefined
                  }
                />
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="table-row">
                    <td className="table-cell font-mono text-sm text-slate-500">{user.id}</td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <UserAvatar
                          name={user.name}
                          imageUrl={user.profile_image_url}
                          size="sm"
                        />
                        <span className="font-medium">{user.name}</span>
                      </div>
                    </td>
                    <td className="table-cell text-slate-600" dir="ltr">
                      {user.email}
                    </td>
                    <td className="table-cell">{getDepartmentDisplayName(user.department)}</td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={user.status === 1 ? 'success' : 'danger'}
                        label={user.status_label || (user.status === 1 ? 'نشط' : 'غير نشط')}
                      />
                    </td>
                    <td className="table-cell">
                      <UserRoleBadges roles={user.roles} />
                    </td>
                    <td className="table-cell text-sm text-slate-500">
                      {new Date(user.created_at).toLocaleDateString('ar-SA')}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="users.show">
                          <Link to={`/users/${user.id}`}>
                            <button
                              type="button"
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                              title="عرض"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="users.update">
                          <Link to={`/users/${user.id}/edit`}>
                            <button
                              type="button"
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                              title="تعديل"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="users.change-status">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user)}
                            disabled={isChangingStatus}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md transition-colors disabled:opacity-50"
                            title={user.status === 1 ? 'إيقاف الحساب' : 'تفعيل الحساب'}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </Can>
                        <Can permission="user-roles.show">
                          <Link to={`/users/${user.id}?tab=roles`}>
                            <button
                              type="button"
                              className="p-1.5 text-navy-700 hover:bg-navy-50 rounded-md transition-colors"
                              title="الأدوار والصلاحيات"
                            >
                              <ShieldCheck className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="users.destroy">
                          <UserDeleteControl
                            currentUserId={currentUserId}
                            targetUserId={user.id}
                            targetRoles={user.roles}
                            targetName={user.name}
                            variant="icon"
                            onConfirmDelete={() => deleteUser(user.id)}
                          />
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

      {!isLoading && users.length > 0 && <Pagination meta={data?.meta} onPageChange={setPage} />}
    </div>
  )
}
