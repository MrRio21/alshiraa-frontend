import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil, Trash2, ShieldCheck, Calendar } from 'lucide-react'
import { useRole, useDeleteRole } from '../hooks/useRoles'
import { isSystemRole } from '../types/role.types'
import { groupPermissionsByResource, getPermissionActionDisplay, getPermissionGroupLabel } from '@/features/permissions/utils/permissionGrouping'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

export function RoleDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const roleId = id ? parseInt(id, 10) : 0
  const { data: role, isLoading } = useRole(roleId)
  const { mutate: deleteRole, isPending: isDeleting } = useDeleteRole()

  const handleDelete = () => {
    if (!role) return
    const warning = isSystemRole(role.name)
      ? `"${role.name}" دور نظام أساسي. حذفه قد يؤثر على المستخدمين المرتبطين به وعلى صلاحيات التشغيل. هل أنت متأكد من الاستمرار؟`
      : `هل أنت متأكد من حذف الدور "${role.name}"؟ سيؤثر ذلك على المستخدمين المرتبطين بهذا الدور.`
    if (confirm(warning)) {
      deleteRole(role.id, { onSuccess: () => navigate('/roles') })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!role) {
    return <div className="p-8 text-center text-slate-500">{t('الدور غير موجود')}</div>
  }

  const groups = groupPermissionsByResource(role.permissions)

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/roles" className="hover:text-navy-700 transition-colors">
              
              {t('الأدوار والصلاحيات')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل الدور')}</span>
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-800">{role.name}</h1>
            {isSystemRole(role.name) && (
              <span className="text-xs bg-navy-700/10 text-navy-700 px-2 py-0.5 rounded font-medium">
                
                {t('دور نظام')}
              </span>
            )}
          </div>
          <p className="text-slate-500 text-sm mt-0.5">Guard: {role.guard_name}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/roles">
            <Button variant="outline">{t('العودة للقائمة')}</Button>
          </Link>
          <Can permission="roles.update">
            <Link to={`/roles/${role.id}/edit`}>
              <Button>
                <Pencil className="h-4 w-4 ms-2" />
                
                {t('تعديل')}
              </Button>
            </Link>
          </Can>
          <Can permission="roles.destroy">
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Trash2 className="h-4 w-4 ms-2" />
              )}
              
              {t('حذف')}
            </Button>
          </Can>
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4 text-navy-700">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="font-semibold text-slate-800">
            
            {t('الصلاحيات (')}{role.permissions.length})
          </h2>
        </div>

        {groups.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">{t('لا توجد صلاحيات مرتبطة بهذا الدور')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((group) => (
              <div key={group.resource} className="border border-slate-100 rounded-xl overflow-hidden">
                <div className="truncate bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700" title={group.resource}>
                  {getPermissionGroupLabel(group)}
                </div>
                <div className="p-2 space-y-0.5">
                  {group.permissions.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 px-1 text-sm py-0.5">
                      <span className="min-w-0 text-slate-600">{getPermissionActionDisplay(p)}</span>
                      <span className="min-w-0 truncate text-slate-400 text-xs" dir="ltr">
                        {p.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>{t('تم الإنشاء:')} {new Date(role.created_at).toLocaleDateString(getDateLocale())}</span>
        <span>•</span>
        <span>{t('آخر تحديث:')} {new Date(role.updated_at).toLocaleDateString(getDateLocale())}</span>
      </div>
    </div>
  )
}
