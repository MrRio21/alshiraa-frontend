import { useState } from 'react'
import { Container, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useDeleteYardContainerType, useYardContainerTypes } from '../hooks/useYardContainerTypes'
import type { YardContainerType } from '../types/yardContainerType.type'
import { YardContainerTypeModal } from './YardContainerTypeModal'
import { t } from '@/i18n/t'

/** The container types offered when a container is checked in. */
export function YardContainerTypesPage() {
  const [search, setSearch] = useState('')
  /** null: closed; 'new': adding. */
  const [editing, setEditing] = useState<YardContainerType | 'new' | null>(null)
  const { data, isLoading, error } = useYardContainerTypes({ per_page: 200, status: 'all', search: search || undefined })
  const { mutate: remove } = useDeleteYardContainerType()
  const canAdd = useAuthStore((state) => state.hasPermission('yard-container-types.store'))
  const types = getPaginatedItems(data)

  if (error) {
    return (
      <div className="p-8 text-center text-slate-600">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-800">{t('أنواع الحاويات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('الأنواع المسجلة هنا تظهر في قائمة «نوع الحاوية» عند تسجيل الدخول.')}</p>
        </div>
        <Can permission="yard-container-types.store">
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" />
            {t('إضافة نوع حاوية')}
          </button>
        </Can>
      </div>

      <div className="card max-w-sm px-4 py-3">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('بحث بالاسم...')} aria-label={t('بحث بالاسم...')} />
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('نوع الحاوية')}</th>
                <th className="table-header-cell">{t('الاسم بالإنجليزية')}</th>
                <th className="table-header-cell">{t('عدد السجلات')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-navy-700" />
                  </td>
                </tr>
              ) : types.length === 0 ? (
                <EmptyState
                  title={t('لا توجد أنواع حاويات')}
                  description={search ? t('لا توجد نتائج لهذا البحث') : t('أضف أول نوع ليظهر عند تسجيل الدخول')}
                  icon={Container}
                  colSpan={5}
                  action={
                    !search && canAdd
                      ? { label: t('إضافة نوع حاوية'), onClick: () => setEditing('new') }
                      : undefined
                  }
                />
              ) : (
                types.map((type) => (
                  <tr key={type.id} className="table-row">
                    <td className="table-cell">
                      <span className="font-medium text-slate-800">{type.name_ar}</span>
                      {type.description && <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{type.description}</p>}
                    </td>
                    <td className="table-cell text-slate-600">
                      <bdi dir="ltr">{type.name_en ?? '—'}</bdi>
                    </td>
                    <td className="table-cell text-slate-600">{type.entries_count ?? 0}</td>
                    <td className="table-cell">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          type.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {type.is_active ? t('نشط') : t('غير نشط')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="yard-container-types.update">
                          <button
                            type="button"
                            onClick={() => setEditing(type)}
                            className="rounded-md p-1.5 text-navy-700 hover:bg-slate-100"
                            title={t('تعديل')}
                            aria-label={`${t('تعديل')} ${type.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </Can>
                        <Can permission="yard-container-types.destroy">
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(t('هل تريد حذف نوع الحاوية «{{name}}»؟', { name: type.name }))) remove(type.id)
                            }}
                            className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                            title={t('حذف')}
                            aria-label={`${t('حذف')} ${type.name}`}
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

      {editing && <YardContainerTypeModal type={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
