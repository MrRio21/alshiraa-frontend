import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, ShieldCheck, AlertTriangle } from 'lucide-react'
import { useCreateRole, useUpdateRole, useRole } from '../hooks/useRoles'
import { createRoleSchema, updateRoleSchema, type CreateRoleFormData } from '../schemas/role.schema'
import { isSystemRole } from '../types/role.types'
import { useAllPermissions } from '@/features/permissions/hooks/usePermissions'
import { groupPermissionsByResource } from '@/features/permissions/utils/permissionGrouping'
import { PermissionsGroupSelector } from '@/components/shared/PermissionsGroupSelector'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

const DEFAULTS: CreateRoleFormData = {
  name: '',
  guard_name: 'web',
  permissions: [],
}

export function RoleFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const roleId = id ? parseInt(id, 10) : 0

  const { data: role, isLoading: isLoadingRole } = useRole(isEdit ? roleId : undefined)
  const { mutate: createRole, isPending: isCreating } = useCreateRole()
  const { mutate: updateRole, isPending: isUpdating } = useUpdateRole()
  const { data: allPermissions, isLoading: isLoadingPermissions } = useAllPermissions()
  const groups = groupPermissionsByResource(allPermissions ?? [])
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<CreateRoleFormData>({
    resolver: zodResolver(isEdit ? updateRoleSchema : createRoleSchema),
    defaultValues: DEFAULTS,
  })

  useEffect(() => {
    if (role) {
      reset({
        name: role.name,
        guard_name: role.guard_name,
        permissions: role.permissions.map((p) => (typeof p === 'string' ? p : p.name)),
      })
    }
  }, [role, reset])

  const onSubmit = (data: CreateRoleFormData) => {
    if (isEdit) {
      updateRole(
        { id: roleId, data },
        { onSuccess: () => navigate(`/roles/${roleId}`) }
      )
    } else {
      createRole(data, {
        onSuccess: (created) => navigate(`/roles/${created.id}`),
      })
    }
  }

  if (isEdit && isLoadingRole) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingRole && !role) {
    return <div className="p-8 text-center text-slate-500">{t('الدور غير موجود')}</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/roles" className="hover:text-navy-700 transition-colors">
              
              {t('الأدوار والصلاحيات')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل دور') : t('إضافة دور')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${role?.name}` : t('إضافة دور جديد')}
          </h1>
        </div>
        <Link to="/roles">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      {isEdit && role && isSystemRole(role.name) && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <p>
            <strong>{role.name}</strong>  {t('دور نظام أساسي يُستخدم في تشغيل النظام. تعديل صلاحياته قد يؤثر على جميع المستخدمين المرتبطين به.')}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">{t('بيانات الدور')}</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                
                {t('اسم الدور')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name')} placeholder="operator" dir="ltr" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Guard Name</Label>
              <Input {...register('guard_name')} placeholder="web" dir="ltr" />
            </div>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">{t('الصلاحيات')}</h2>
          </div>
          <div className="p-6">
            <Controller
              name="permissions"
              control={control}
              render={({ field }) => (
                <PermissionsGroupSelector
                  groups={groups}
                  selected={field.value}
                  onChange={field.onChange}
                  isLoading={isLoadingPermissions}
                />
              )}
            />
            {errors.permissions && (
              <p className="text-sm text-red-500 mt-2">{errors.permissions.message as string}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/roles">
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء دور')}
          </Button>
        </div>
      </form>
    </div>
  )
}
