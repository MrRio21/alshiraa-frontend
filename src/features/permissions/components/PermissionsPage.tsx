import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Search, Trash2, ShieldQuestion, Loader2, AlertTriangle } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { usePermissions, useCreatePermission, useDeletePermission } from '../hooks/usePermissions'
import { getPermissionAction, getPermissionActionLabel } from '../utils/permissionGrouping'
import { createPermissionSchema, type CreatePermissionFormData } from '../schemas/permission.schema'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Can } from '@/components/shared/Can'
import type { Permission } from '../types/permission.types'
import { t } from '@/i18n/t'

export function PermissionsPage() {
  const [search, setSearch] = useState('')
  const [resource, setResource] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  const { data: groups, isLoading, error } = usePermissions({ guard_name: 'web' })
  const { mutate: createPermission, isPending: isCreating } = useCreatePermission()
  const { mutate: deletePermission } = useDeletePermission()

  const resources = useMemo(() => (groups ?? []).map((g) => g.resource), [groups])

  const filteredGroups = useMemo(() => {
    let list = groups ?? []
    if (resource) {
      list = list.filter((g) => g.resource === resource)
    }
    if (search.trim()) {
      const term = search.trim().toLowerCase()
      list = list
        .map((g) => ({
          resource: g.resource,
          permissions: g.permissions.filter((p) => p.name.toLowerCase().includes(term)),
        }))
        .filter((g) => g.permissions.length > 0)
    }
    return list
  }, [groups, search, resource])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePermissionFormData>({
    resolver: zodResolver(createPermissionSchema),
    defaultValues: { name: '', guard_name: 'web' },
  })

  const closeCreateDialog = () => {
    setCreateOpen(false)
    reset({ name: '', guard_name: 'web' })
  }

  const onCreateSubmit = (data: CreatePermissionFormData) => {
    createPermission(data, { onSuccess: closeCreateDialog })
  }

  const handleDelete = (permission: Permission) => {
    const warning = `تحذير: حذف صلاحية "${permission.name}" قد يؤثر على الأدوار والمستخدمين الذين يعتمدون عليها حالياً.\n\nهل أنت متأكد من الاستمرار؟`
    if (confirm(warning)) {
      deletePermission(permission.id)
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
          <h1 className="text-xl font-bold text-slate-800">{t('الصلاحيات')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            
            {t('عرض وإدارة صلاحيات النظام مجمعة حسب الموديول')}
          </p>
        </div>
        <Can permission="permissions.store">
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 ms-1" />
            
            {t('إضافة صلاحية مخصصة')}
          </Button>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث في الصلاحيات...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input w-full min-w-0 sm:max-w-[200px]"
          value={resource}
          onChange={(e) => setResource(e.target.value)}
        >
          <option value="">{t('جميع الموديولات')}</option>
          {resources.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="card p-12 flex flex-col items-center justify-center text-center text-slate-400">
          <ShieldQuestion className="w-10 h-10 mb-3" />
          <p>{t('لا توجد صلاحيات مطابقة')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGroups.map((group) => (
            <div key={group.resource} className="card overflow-hidden">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="font-semibold text-slate-800">{group.resource}</span>
                <span className="text-xs text-slate-400">{group.permissions.length}  {t('صلاحية')}</span>
              </div>
              <div className="p-3 space-y-1">
                {group.permissions.map((permission) => (
                  <div
                    key={permission.id}
                    className="flex items-center justify-between gap-2 text-sm px-2 py-1.5 rounded-md hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="text-slate-700">
                        {getPermissionActionLabel(getPermissionAction(permission))}
                      </p>
                      <p className="text-xs text-slate-400 truncate" dir="ltr">
                        {permission.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        {permission.guard_name}
                      </span>
                      <Can permission="permissions.destroy">
                        <button
                          type="button"
                          onClick={() => handleDelete(permission)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title={t('حذف')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </Can>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={(open) => (open ? setCreateOpen(true) : closeCreateDialog())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('إضافة صلاحية مخصصة')}</DialogTitle>
            <DialogDescription>
              
              {t('الصلاحيات الأساسية يتم تعريفها وبذرها من الخادم. أضف صلاحية مخصصة فقط عند الحاجة الفعلية.')}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <p>{t('يفضل عدم إنشاء صلاحيات أساسية يدوياً — استخدم هذا الخيار فقط لصلاحيات مخصصة استثنائية.')}</p>
          </div>

          <form onSubmit={handleSubmit(onCreateSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>
                
                {t('اسم الصلاحية')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name')} placeholder="resource.action" dir="ltr" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Guard Name</Label>
              <Input {...register('guard_name')} placeholder="web" dir="ltr" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeCreateDialog}>
                
                {t('إلغاء')}
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
                
                {t('إضافة')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
