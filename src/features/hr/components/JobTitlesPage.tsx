import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { BadgeCheck, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
  StatusPill,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { applyServerValidationErrors } from '@/features/transport/utils/applyServerValidationErrors'
import { useCreateJobTitle, useDeleteJobTitle, useJobTitles, useUpdateJobTitle } from '../hooks/useHr'
import type { JobTitle } from '../types/hr.types'
import { t } from '@/i18n/t'

interface JobTitleForm {
  code: string
  name_ar: string
  name_en: string
}

const EMPTY: JobTitleForm = { code: '', name_ar: '', name_en: '' }
const DRIVER_CODE = 'DRIVER'

export function JobTitlesPage() {
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<JobTitle | null>(null)
  const { data, isLoading, error } = useJobTitles({ page, per_page: 15 })
  const { mutate: createTitle, isPending: isCreating } = useCreateJobTitle()
  const { mutate: updateTitle, isPending: isUpdating } = useUpdateJobTitle()
  const { mutate: deleteTitle } = useDeleteJobTitle()
  const titles = getPaginatedItems(data)
  const total = getTotalCount(data)

  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<JobTitleForm>({
    defaultValues: EMPTY,
  })

  function startEdit(title: JobTitle) {
    setEditing(title)
    reset({ code: title.code, name_ar: title.name_ar, name_en: title.name_en ?? '' })
  }

  function cancelEdit() {
    setEditing(null)
    reset(EMPTY)
  }

  const onSubmit = (values: JobTitleForm) => {
    const payload = { code: values.code, name_ar: values.name_ar, name_en: values.name_en || null }
    const onError = (err: unknown) => {
      const v = getValidationErrors(err)
      if (v) applyServerValidationErrors(v, setError)
    }
    if (editing) {
      updateTitle({ id: editing.id, data: payload }, { onSuccess: cancelEdit, onError })
    } else {
      createTitle(payload, { onSuccess: () => reset(EMPTY), onError })
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('الصفات الوظيفية')}</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {t('المسميات الوظيفية للموظفين —')} {total} {t('سجل')}
        </p>
      </div>

      <Can permission={editing ? 'job-titles.update' : 'job-titles.store'}>
        <FormSectionCard
          icon={<BadgeCheck className="h-5 w-5" />}
          title={editing ? `${t('تعديل')}: ${editing.name_ar}` : t('إضافة صفة وظيفية')}
        >
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-2">
              <Label>
                {t('الكود')} <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register('code', { required: t('مطلوب') })}
                dir="ltr"
                disabled={editing?.code === DRIVER_CODE}
              />
              {errors.code && <p className="text-sm text-red-500">{errors.code.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>
                {t('الاسم بالعربية')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar', { required: t('مطلوب') })} />
              {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('الاسم بالإنجليزية')}</Label>
              <Input {...register('name_en')} dir="ltr" />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={isCreating || isUpdating} className="flex-1">
                {isCreating || isUpdating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editing ? null : (
                  <Plus className="h-4 w-4" />
                )}
                {editing ? t('حفظ') : t('إضافة')}
              </Button>
              {editing && (
                <Button type="button" variant="outline" onClick={cancelEdit} aria-label={t('إلغاء')}>
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </form>
        </FormSectionCard>
      </Can>

      <RegisterTable
        columns={[
          { key: 'name', label: t('الصفة الوظيفية') },
          { key: 'code', label: t('الكود') },
          { key: 'count', label: t('عدد الموظفين') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && titles.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
        {isLoading ? (
          <RegisterSkeleton cols={5} />
        ) : titles.length === 0 ? (
          <EmptyState title={t('لا توجد صفات وظيفية')} icon={BadgeCheck} colSpan={5} />
        ) : (
          titles.map((title) => (
            <RegisterRow key={title.id}>
              <RegisterCell>
                <div className="font-medium text-slate-800">{title.name_ar}</div>
                {title.name_en && (
                  <div className="text-xs text-slate-500">
                    <span dir="ltr">{title.name_en}</span>
                  </div>
                )}
              </RegisterCell>
              <RegisterCell dir="ltr">
                <span className="font-mono text-xs">{title.code}</span>
              </RegisterCell>
              <RegisterCell>{title.employees_count ?? 0}</RegisterCell>
              <RegisterCell>
                <StatusPill isActive={title.is_active} />
              </RegisterCell>
              <RegisterCell actions>
                <div className="flex items-center justify-center gap-1">
                  <Can permission="job-titles.update">
                    <button
                      type="button"
                      onClick={() => startEdit(title)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-brand-steel hover:bg-navy-50 hover:text-navy-700"
                      title={t('تعديل')}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </Can>
                  {title.code !== DRIVER_CODE && (
                    <Can permission="job-titles.destroy">
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`${t('هل أنت متأكد من حذف')} "${title.name_ar}"؟`)) deleteTitle(title.id)
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-brand-steel hover:bg-red-50 hover:text-red-600"
                        title={t('حذف')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </Can>
                  )}
                </div>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
